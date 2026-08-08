const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

// Importamos los controladores de Autenticación y de Usuario
const { register, login } = require('../controllers/authController');
const { updateProfile, deleteAccount } = require('../controllers/userController');

// --- CONFIGURACIÓN DE MULTER (Subida de imágenes) ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Carpeta donde se guardan las fotos
  },
  filename: function (req, file, cb) {
    // Generamos un nombre único usando la fecha actual
    cb(null, Date.now() + path.extname(file.originalname)); 
  }
});

const upload = multer({ storage: storage });

// --- RUTAS ---

// 1. Registro (POST) - Permite subir foto
router.post('/register', upload.single('profile_image'), register);

// 2. Login (POST)
router.post('/login', login);

// 3. Actualizar Perfil (PUT) - Permite subir foto nueva si el usuario quiere
// Esta es la ruta que te daba error 404. Asegúrate de tenerla aquí.
router.put('/update', upload.single('profile_image'), updateProfile);

// 4. Eliminar Cuenta (DELETE) - Requiere el ID del usuario
router.delete('/:id', deleteAccount);

module.exports = router;