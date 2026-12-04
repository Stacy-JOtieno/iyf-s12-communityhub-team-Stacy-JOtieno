
const express = require('express');
const router = express.Router();

const {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  forceDelete
} = require('../controllers/postsController');

const { protect, restrictTo } = require('../middleware/auth');

const {
  getComments,
  createComment,
  deleteComment
} = require('../controllers/commentsController');

// GET /api/posts
router.get('/', getAllPosts);

// GET /api/posts/:id
router.get('/:id', getPostById);

// POST /api/posts
router.post('/', protect, createPost);

// PUT /api/posts/:id
router.put('/:id', protect, updatePost);

// DELETE /api/posts/:id/force
router.delete('/:id/force', protect, restrictTo('admin'), forceDelete);

// DELETE /api/posts/:id
router.delete('/:id', protect, deletePost);

// POST /api/posts/:id/like
router.post('/:id/like', protect, likePost);

// Comments
router.get('/:postId/comments', getComments);
router.post('/:postId/comments', createComment);
router.delete('/:postId/comments/:commentId', deleteComment);

module.exports = router;
