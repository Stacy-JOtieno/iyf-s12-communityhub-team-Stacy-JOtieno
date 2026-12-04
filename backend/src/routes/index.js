
const express = require('express');
const router = express.Router();

const postsRoutes = require('./posts');
const usersRoutes = require('./users');
const authRoutes = require('./auth');

// API health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'CommunityHub API is running',
    timestamp: new Date().toISOString()
  });
});

// Authentication routes
router.use('/auth', authRoutes);

// Posts routes
router.use('/posts', postsRoutes);

// Users routes
router.use('/users', usersRoutes);

module.exports = router;
