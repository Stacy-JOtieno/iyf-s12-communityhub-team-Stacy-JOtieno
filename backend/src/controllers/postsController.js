
const mongoose = require('mongoose');
const Post = require('../models/Post');

// GET /api/posts
const getAllPosts = async (req, res) => {
  try {
    const {
      author,
      search,
      sort = 'newest',
      page = 1,
      limit = 10
    } = req.query;

    const query = {};

    if (author) {
      const safeAuthor = author.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.author = { $regex: safeAuthor, $options: 'i' };
    }

    if (search) {
      query.$text = { $search: search };
    }

    let sortOption = { createdAt: -1 };

    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'popular') {
      sortOption = { likes: -1 };
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (currentPage - 1) * pageLimit;

    const [posts, total] = await Promise.all([
      Post.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(pageLimit),
      Post.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      count: total,
      data: posts,
      posts,
      pagination: {
        page: currentPage,
        limit: pageLimit,
        total,
        pages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve posts',
      error: error.message
    });
  }
};

// GET /api/posts/:id
const getPostById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: post,
      posts: post
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve post'
    });
  }
};

// POST /api/posts
const createPost = async (req, res) => {
  try {
    const { title, content, author, tags } = req.body || {};

    const post = new Post({
      title,
      content,
      author: author || req.user?.username || 'Anonymous',
      tags: tags || []
    });

    await post.save();

    return res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: post,
      posts: post
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: Object.values(error.errors).map(item => item.message)
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to create post'
    });
  }
};

// PUT /api/posts/:id
const updatePost = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    const { title, content, tags } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (content !== undefined) updates.content = content;
    if (tags !== undefined) updates.tags = tags;

    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      data: post,
      posts: post
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: Object.values(error.errors).map(item => item.message)
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update post'
    });
  }
};

// DELETE /api/posts/:id
const deletePost = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    const post = await Post.findByIdAndDelete(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully',
      data: post
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete post'
    });
  }
};

// POST /api/posts/:id/like
const likePost = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    await post.like();

    return res.status(200).json({
      success: true,
      message: 'Post liked successfully',
      data: post
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to like post'
    });
  }
};

const forceDelete = deletePost;

module.exports = {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  forceDelete
};
