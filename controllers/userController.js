const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});


const getFeed = async (req, res) => {

    const currentUserId = req.query.userId;
    try {
        const query = `
          SELECT id, name, age, bio, profile_image 
          FROM users 
          WHERE id != $1 
          AND id NOT IN (
            SELECT to_user_id FROM swipes WHERE from_user_id = $1
          )
        `;
        const result = await pool.query(query, [currentUserId]);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al cargar perfiles' });
    }
};


const updateProfile = async (req, res) => {
  const { id, name, age, bio, password } = req.body;
  
  // 1. Extraer el nombre del archivo si Multer procesó una imagen
  const imageFilename = req.file ? req.file.filename : null;

  // 2. Construir la URL completa solo si hay una imagen nueva
  const newProfileImage = imageFilename ? `http://${req.headers.host}/uploads/${imageFilename}` : null;

  try {
    // Construimos la consulta dinámicamente
    let query = 'UPDATE users SET name=$1, age=$2, bio=$3';
    let values = [name, age, bio];
    let count = 4;

    // Si hay foto nueva, la actualizamos
    if (newProfileImage) {
      query += `, profile_image=$${count}`;
      values.push(newProfileImage);
      count++;
    }

    // Si hay contraseña nueva, la encriptamos y actualizamos
    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      query += `, password=$${count}`;
      values.push(hashedPassword);
      count++;
    }

    query += ` WHERE id=$${count} RETURNING id, name, email, age, bio, profile_image`;
    values.push(id);

    const result = await pool.query(query, values);
    
    // Devolvemos el usuario actualizado
    res.json({ message: 'Perfil actualizado', user: result.rows[0] });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar perfil' });
  }
};


const deleteAccount = async (req, res) => {
  const { id } = req.params;

  try {
  
    
    // 1. Borrar mensajes
    await pool.query('DELETE FROM messages WHERE sender_id = $1 OR match_id IN (SELECT id FROM matches WHERE user1_id = $1 OR user2_id = $1)', [id]);
    
    // 2. Borrar matches
    await pool.query('DELETE FROM matches WHERE user1_id = $1 OR user2_id = $1', [id]);
    
    // 3. Borrar swipes (votos)
    await pool.query('DELETE FROM swipes WHERE from_user_id = $1 OR to_user_id = $1', [id]);
    
    // 4. Finalmente, borrar al usuario
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    res.json({ message: 'Cuenta eliminada permanentemente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar cuenta' });
  }
};

module.exports = { getFeed, updateProfile, deleteAccount };