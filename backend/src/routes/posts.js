const express = require('express');
const router = express.Router();
const posts = require('../controllers/postsController');
const validatePost = require('../middleware/validate');

router.get('/', posts.getAllPosts);
router.get('/:id', posts.getPostById);
router.post('/', validatePost, posts.createPost);
router.put('/:id', validatePost, posts.updatePost);
router.delete('/:id', posts.deletePost);
router.patch('/:id/like', posts.likePost);

module.exports = router;
