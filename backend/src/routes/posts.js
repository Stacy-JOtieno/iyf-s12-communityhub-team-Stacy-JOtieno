const express = require('express');
const router = express.Router();

const {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  forceDelete
} = require('../controllers/postsController');
const { protect, restrictTo } = require('../middleware/auth');
const {
  getComments,
  createComment,
  deleteComment
} = require('../controllers/commentsController');

// GET /api/posts
router.get('/posts', getAllPosts);

// GET /api/posts/:id
router.get('/posts/:id', getPostById);

// Task 22.3 — creating, updating, and deleting a post requires a JWT.
router.post('/posts', protect, createPost);
router.put('/posts/:id', protect, updatePost);
router.delete('/posts/:id/force', protect, restrictTo('admin'), forceDelete);
router.delete('/posts/:id', protect, deletePost);

// Task 21.4 — comments belong to one post.
router.get('/posts/:postId/comments', getComments);
router.post('/posts/:postId/comments', createComment);
router.delete('/posts/:postId/comments/:commentId', deleteComment);

module.exports = router;
