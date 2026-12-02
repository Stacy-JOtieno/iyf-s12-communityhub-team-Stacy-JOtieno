const express = require('express');
const router = express.Router();

const {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost
} = require('../controllers/postsController');
const {
  getComments,
  createComment,
  deleteComment
} = require('../controllers/commentsController');

// GET /api/posts
router.get('/posts', getAllPosts);

// GET /api/posts/:id
router.get('/posts/:id', getPostById);

// POST /api/posts
router.post('/posts', createPost);

// PUT /api/posts/:id
router.put('/posts/:id', updatePost);

// DELETE /api/posts/:id
router.delete('/posts/:id', deletePost);

// Task 21.4 — comments belong to one post.
router.get('/posts/:postId/comments', getComments);
router.post('/posts/:postId/comments', createComment);
router.delete('/posts/:postId/comments/:commentId', deleteComment);

module.exports = router;
