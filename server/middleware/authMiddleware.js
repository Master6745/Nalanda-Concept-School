const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getStatus } = require('../config/db');
const { getJwtSecret } = require('../config/env');

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (!decoded || !decoded.id || !decoded.role) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, malformed token payload',
      });
    }

    if (getStatus()) {
      const dbUser = await User.findById(decoded.id).select('_id username role').lean();
      if (!dbUser) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, account no longer exists',
        });
      }
      req.user = {
        id: dbUser._id.toString(),
        username: dbUser.username,
        role: dbUser.role,
      };
    } else {
      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role,
      };
    }

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, invalid or expired token',
    });
  }
};

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (req.user && allowedRoles.includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied. Insufficient permissions for this operation.',
  });
};

const requireStaffOrAdmin = requireRole('admin', 'teacher');
const requireStrictAdmin = requireRole('admin');
const requireTeacherOnly = requireRole('teacher');
const requireStudentOnly = requireRole('student');

module.exports = {
  protect,
  requireRole,
  requireStaffOrAdmin,
  requireStrictAdmin,
  requireTeacherOnly,
  requireStudentOnly,
};
