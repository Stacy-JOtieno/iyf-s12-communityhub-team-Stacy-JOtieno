const express = require('express');
const router = express.Router();

const users = require('../controllers/usersController');
const { protect } = require('../middleware/auth');

// GET /api/users
router.get('/', users.getAllUsers);

// GET /api/users/me - authenticated user's profile
router.get('/me', protect, users.getMe);

// PUT /api/users/me - update authenticated user's profile
router.put('/me', protect, users.updateMe);

// GET /api/users/:id/posts
router.get('/:id/posts', users.getUserPosts);

// GET /api/users/:id
router.get('/:id', users.getUserById);

module.exports = router;