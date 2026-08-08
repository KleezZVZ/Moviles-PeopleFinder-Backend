const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// 1. Obtener lista de Matches (Mis amigos)
const getMatches = async (req, res) => {
  const userId = req.query.userId;

  try {
 
    const query = `
      SELECT m.id as match_id, u.id as friend_id, u.name, u.profile_image, u.age, u.bio 
      FROM matches m
      JOIN users u ON (CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END) = u.id
      WHERE m.user1_id = $1 OR m.user2_id = $1
    `;
    
    const result = await pool.query(query, [userId]);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener matches' });
  }
};

// 2. Obtener historial de mensajes de un chat específico
const getMessages = async (req, res) => {
  const matchId = req.query.matchId;

  try {
    const result = await pool.query(
      'SELECT * FROM messages WHERE match_id = $1 ORDER BY created_at ASC',
      [matchId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener mensajes' });
  }
};

module.exports = { getMatches, getMessages };