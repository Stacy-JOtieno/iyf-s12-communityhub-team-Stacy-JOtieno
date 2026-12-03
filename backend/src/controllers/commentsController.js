const Comment = require('../models/Comment');
const Post = require('../models/Post');

function validationError(res, error) {
  if (error.name !== 'ValidationError') {
    return false;
  }

  const messages = Object.values(error.errors).map((entry) => entry.message);
  res.status(400).json({ errors: messages });
  return true;
}

function invalidId(res, error) {
  if (error.name !== 'CastError') {
    return false;
  }

  res.status(400).json({ error: 'Invalid id' });
  return true;
}

// GET /api/posts/:postId/comments
const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    if (invalidId(res, error)) {
      return;
    }
    next(error);
  }
};

// POST /api/posts/:postId/comments
const createComment = async (req, res, next) => {
  try {
    const { content, author } = req.body || {};
    const postId = req.params.postId;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = new Comment({
      content,
      author,
      post: postId
    });

    await comment.save();

    post.comments.push(comment._id);
    await post.save();

    res.status(201).json(comment);
  } catch (error) {
    if (validationError(res, error) || invalidId(res, error)) {
      return;
    }
    next(error);
  }
};

// DELETE /api/posts/:postId/comments/:commentId
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);

    if (!comment || comment.post.toString() !== req.params.postId) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    await comment.deleteOne();
    await Post.findByIdAndUpdate(req.params.postId, {
      $pull: { comments: comment._id }
    });

    res.status(204).send();
  } catch (error) {
    if (invalidId(res, error)) {
      return;
    }
    next(error);
  }
};

module.exports = { getComments, createComment, deleteComment };
