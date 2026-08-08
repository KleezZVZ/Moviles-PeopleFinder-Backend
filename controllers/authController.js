const bcrypt = require('bcrypt');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// --- REGISTRAR USUARIO ---
const register = async (req, res) => {
  const { email, password, name, age, bio } = req.body;

  // Si Multer procesó una imagen, obtenemos el nombre del archivo
  const imageFilename = req.file ? req.file.filename : null;
  const profile_image = imageFilename ? `http://${req.headers.host}/uploads/${imageFilename}` : null;

  try {
    const userExist = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExist.rows.length > 0) {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insertamos y devolvemos TODOS los datos importantes
    const newUser = await pool.query(
      'INSERT INTO users (email, password, name, age, bio, profile_image) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, name, age, bio, profile_image',
      [email, hashedPassword, name, age, bio, profile_image]
    );

    res.json({ message: 'Usuario creado exitosamente', user: newUser.rows[0] });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor al registrar' });
  }
};

// --- INICIAR SESIÓN (LOGIN) ---
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Usuario no encontrado' });
    }

    const user = userResult.rows[0];

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Contraseña incorrecta' });
    }

    // CORRECCIÓN: Ahora enviamos TODOS los datos al celular
    res.json({ 
      message: 'Login exitoso', 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        age: user.age,       // <--- Agregado
        bio: user.bio,       // <--- Agregado
        profile_image: user.profile_image 
      } 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor al loguear' });
  }
};

module.exports = { register, login };