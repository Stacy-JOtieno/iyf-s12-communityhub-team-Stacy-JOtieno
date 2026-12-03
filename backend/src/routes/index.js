const express = require('express');
const router = express.Router();

const postsRoutes = require('./posts');
const usersRoutes = require('./users');

// API health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'CommunityHub API is running',
    timestamp: new Date().toISOString()
  });
});

// Posts routes
router.use(postsRoutes);

// Users routes
router.use('/users', usersRoutes);

module.exports = router;