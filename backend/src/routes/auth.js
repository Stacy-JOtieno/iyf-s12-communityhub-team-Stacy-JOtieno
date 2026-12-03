
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Registration
router.post('/register', authController.register);

// Login
router.post('/login', authController.login);

// Get current user
router.get('/me', protect, authController.getMe);

module.exports = router;
