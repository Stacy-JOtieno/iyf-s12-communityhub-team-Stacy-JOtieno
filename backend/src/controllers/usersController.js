
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');

// GET /api/users
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');

    return res.status(200).json({
      success: true,
      data: users
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve users'
    });
  }
};

// GET /api/users/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve profile'
    });
  }
};

// PUT /api/users/me
exports.updateMe = async (req, res) => {
  try {
    const { username, email } = req.body || {};

    const updates = {};

    if (username !== undefined) {
      updates.username = username;
    }

    if (email !== undefined) {
      updates.email = email;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide a username or email to update'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      {
        returnDocument: 'after',
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    if (error.name === 'ValidationError' ||
        error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or already registered profile details'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// GET /api/users/:id/posts
exports.getUserPosts = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const posts = await Post.find({
      author: user.username
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      user: user.username,
      posts
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve user posts'
    });
  }
};

// GET /api/users/:id
exports.getUserById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve user'
    });
  }
};
