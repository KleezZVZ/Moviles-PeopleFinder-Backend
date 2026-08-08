const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config();

// Importar rutas
const userRoutes = require('./routes/userRoutes');
const coreRoutes = require('./routes/coreRoutes');
const chatRoutes = require('./routes/chatRoutes');

const app = express();
const server = http.createServer(app);

// --- CONFIGURACIÓN DE SOCKET.IO ---
const io = new Server(server, {
  cors: {
    origin: "*", // Permite conexión desde la App Móvil
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Permitir acceso público a la carpeta de fotos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Conexión a Base de Datos
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.connect((err) => {
  if (err) console.error('Error de conexión a BD', err.stack);
  else console.log('Conectado a PostgreSQL exitosamente 🐘');
});

// --- RUTAS API ---
app.use('/api/users', userRoutes);
app.use('/api/core', coreRoutes);
app.use('/api/chat', chatRoutes);

app.get('/', (req, res) => {
  res.send('Servidor Dating App funcionando 🚀');
});

// --- LÓGICA DE CHAT EN VIVO (WebSockets) ---
io.on('connection', (socket) => {
  console.log('Usuario conectado al socket:', socket.id);

  // 1. Unirse a una sala de chat específica
  socket.on('join_room', (matchId) => {
    socket.join(matchId);
    console.log(`Usuario ${socket.id} entró al chat ${matchId}`);
  });

  // 2. Enviar mensaje (Con soporte para Imágenes y Estado)
  socket.on('send_message', async (data) => {
    const { matchId, senderId, content, image_url, type } = data;

    // A) Guardar en Base de Datos
    try {
    
      await pool.query(
        'INSERT INTO messages (match_id, sender_id, content, image_url, type) VALUES ($1, $2, $3, $4, $5)',
        [matchId, senderId, content, image_url, type || 'text']
      );
    } catch (err) {
      console.error('Error guardando mensaje en BD:', err);
    }

    // B) Enviar a la otra persona en la sala
    io.to(matchId).emit('receive_message', data);
  });

  // 3. Marcar mensajes como VISTOS (NUEVO - Para los Ticks Azules)
  socket.on('mark_seen', async (data) => {
    const { matchId, userId } = data; // userId es la persona que está leyendo

    try {
      // Actualizamos a 'seen' todos los mensajes de ESTE chat
      // que NO fueron enviados por mí (sender_id != userId)
      // y que todavía no están vistos (status != 'seen')
      await pool.query(
        "UPDATE messages SET status = 'seen' WHERE match_id = $1 AND sender_id != $2 AND status != 'seen'",
        [matchId, userId]
      );

      // Avisamos a todos en la sala que los mensajes fueron leídos
      io.to(matchId).emit('messages_seen_update');

    } catch (err) {
      console.error('Error marcando visto:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado');
  });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});