const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const registerSwipe = async (req, res) => {
  const { fromUserId, toUserId, action } = req.body; // action puede ser 'like' o 'dislike'

  try {
    // 1. Guardar el swipe en la base de datos
    await pool.query(
      'INSERT INTO swipes (from_user_id, to_user_id, action) VALUES ($1, $2, $3)',
      [fromUserId, toUserId, action]
    );

    // 2. Si es 'like', verificar si hay MATCH
    let isMatch = false;
    if (action === 'like') {
      const checkMatch = await pool.query(
        "SELECT * FROM swipes WHERE from_user_id = $1 AND to_user_id = $2 AND action = 'like'",
        [toUserId, fromUserId] 
      );

      if (checkMatch.rows.length > 0) {
        
        await pool.query(
          'INSERT INTO matches (user1_id, user2_id) VALUES ($1, $2)',
          [fromUserId, toUserId]
        );
        isMatch = true;
      }
    }

    res.json({ success: true, match: isMatch });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar swipe' });
  }
};

module.exports = { registerSwipe };