const express = require('express');
const router = express.Router();
const { getFeed } = require('../controllers/userController');
const { registerSwipe } = require('../controllers/swipeController');

// Ruta para obtener perfiles: GET /api/core/feed?userId=1
router.get('/feed', getFeed);

// Ruta para dar like/dislike: POST /api/core/swipe
router.post('/swipe', registerSwipe);

module.exports = router;