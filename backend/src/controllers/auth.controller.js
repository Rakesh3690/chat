const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Global variable to track if we're in DB-less mode
let dbLessMode = false;

// Function to check database connectivity
const checkDbConnectivity = async () => {
  try {
    await User.findOne();
    dbLessMode = false;
    return true;
  } catch (error) {
    dbLessMode = true;
    return false;
  }
};

// Call this when server starts
checkDbConnectivity();

// Register a new user
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // If in DB-less mode, return mock response
    if (dbLessMode) {
      console.log('Operating in DB-less mode - returning mock response');
      return res.status(201).json({
        message: 'User registered successfully (mock response)',
        token: 'mock-token-xyz',
        user: {
          id: 1,
          username,
          email,
          profilePicture: null,
        },
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        email,
      },
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // If in DB-less mode, return mock response
    if (dbLessMode) {
      console.log('Operating in DB-less mode - returning mock response');
      return res.status(200).json({
        message: 'Login successful (mock response)',
        token: 'mock-token-xyz',
        user: {
          id: 1,
          username: 'testuser',
          email,
          profilePicture: null,
        },
      });
    }

    // Find user by email
    const user = await User.findOne({
      where: {
        email,
      },
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Update user status to online
    await user.update({ isOnline: true, lastSeen: new Date() });

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get current user
exports.getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ user });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Logout user
exports.logout = async (req, res) => {
  try {
    // Update user status to offline
    await User.update(
      { isOnline: false, lastSeen: new Date() },
      { where: { id: req.userId } }
    );

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
