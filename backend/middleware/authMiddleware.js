const jwt = require('jsonwebtoken');
const { isFallbackMode } = require('../config/db');
const User = require('../models/User');
const { findUserById } = require('../fallbackStore');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Authorization token missing' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = isFallbackMode()
      ? await findUserById(decoded.userId)
      : await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    const sanitizedUser = { ...user };
    if (sanitizedUser.password) {
      delete sanitizedUser.password;
    }

    req.user = sanitizedUser;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

module.exports = protect;
