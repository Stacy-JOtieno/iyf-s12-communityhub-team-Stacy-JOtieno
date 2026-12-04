
const express = require('express');
const router = express.Router();
const users = require('../controllers/usersController');

router.get('/', users.getAllUsers);
router.get('/:id/posts', users.getUserPosts);
router.get('/:id', users.getUserById);

module.exports = router;
