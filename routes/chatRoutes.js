const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { getMatches, getMessages } = require('../controllers/chatController');

// --- CONFIGURACIÓN DE MULTER (Subida de archivos) ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Guardar en la misma carpeta 'uploads'
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname)); 
  }
});
const upload = multer({ storage: storage });

// --- RUTAS ---
router.get('/matches', getMatches); 
router.get('/messages', getMessages); 

// Nueva ruta para subir imagen de chat
router.post('/upload', upload.single('chat_image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se subió ningún archivo' });
  }
  // Devolvemos la URL para que el frontend la envíe por el socket
  const imageUrl = `http://${req.headers.host}/uploads/${req.file.filename}`;
  res.json({ url: imageUrl });
});

module.exports = router;