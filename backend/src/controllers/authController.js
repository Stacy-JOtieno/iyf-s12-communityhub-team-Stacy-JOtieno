const User = require('../models/User');
const jwt = require('jsonwebtoken');

const emailRegex = /^\S+@\S+\.\S+$/;

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
};

// Register new user
const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};

    // Validate required fields and types
    if (
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({
        error: 'Please provide username, email and password'
      });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // Validate email
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        error: 'Please provide a valid email address'
      });
    }

    // Validate minimum password length
    if (password.trim().length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters'
      });
    }

    // Check for existing user
    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { username: normalizedUsername }
      ]
    });

    if (existingUser) {
      return res.status(400).json({
        error: 'User with this email or username already exists'
      });
    }

    // Create user; the User model hashes the password
    const user = new User({
      username: normalizedUsername,
      email: normalizedEmail,
      password
    });

    await user.save();

    const token = generateToken(user._id);

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(
        (item) => item.message
      );

      return res.status(400).json({ errors: messages });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        error: 'Username or email already exists'
      });
    }

    next(error);
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    // Validate required fields
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({
        error: 'Please provide email and password'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Validate email format
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        error: 'Please provide a valid email address'
      });
    }

    // Validate password length
    if (password.trim().length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters'
      });
    }

    // Explicitly select password for comparison
    const user = await User.findOne({
      email: normalizedEmail
    }).select('+password');

    // Use the same error for unknown email and wrong password
    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get current user
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(
      req.user._id || req.user.id
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    return res.status(200).json({
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe
};