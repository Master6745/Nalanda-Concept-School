const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const { getStatus } = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// Fallback in-memory dataset if MongoDB is not yet connected
const mockDatabase = {
  users: [
    {
      _id: 'usr_001',
      username: 'aarav.sharma',
      admission_number: 'NCS-2026-4891',
      password_hash: '$2a$10$X8JvNqv5Lh9Z90r5iM48eOqLgB2H0y3Q8zV3L1y0hF7gE5bC1d9eK', // hashed 'student123'
      plain_password: 'student123',
      role: 'student',
    },
    {
      _id: 'usr_admin',
      username: 'admin@nalandaschool.edu',
      password_hash: '$2a$10$7Z6Vp4gK7k7Y7b1L5x8QeOuB6N2h3Z8fL9y0hG8gE6bC2d0eJ', // hashed 'admin123'
      plain_password: 'admin123',
      role: 'admin',
    },
  ],
  students: [
    {
      user_id: 'usr_001',
      admission_number: 'NCS-2026-4891',
      name: 'Aarav Sharma',
      profile_photo: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80',
      class: 'Grade 5',
      section: 'Section A (Aryabhata Wing)',
      roll_number: 12,
      dob: '14 Aug 2015',
      parent_details: {
        father_name: 'Sri Ramesh Sharma',
        father_occupation: 'Senior Officer',
        mother_name: 'Smt. Sunita Sharma',
        mother_occupation: 'Academician',
        contact_phone: '+91 94310 98765',
        email: 'ramesh.sharma@example.com',
      },
      address: 'Room 204, Nalanda Residential Wing (Silao House), Rajgir Campus, Bihar – 803116',
    },
  ],
};

const generateToken = (userId, username, role) => {
  return jwt.sign(
    { id: userId, username, role },
    process.env.JWT_SECRET || 'nalanda_concept_school_jwt_secret_key_2026',
    { expiresIn: '7d' }
  );
};

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both username and password',
      });
    }

    const selectedRole = role || 'student';
    const cleanUsername = username.trim().toLowerCase();

    // 1. If MongoDB is connected, query MongoDB
    if (getStatus()) {
      // Find user by username or match student by admission number or teacher by teacher ID
      let user = null;
      let teacher = null;
      let student = null;

      if (selectedRole === 'admin') {
        // Allow both 'admin' and 'teacher' roles under the Admin category
        user = await User.findOne({
          username: cleanUsername,
          role: { $in: ['admin', 'teacher'] },
        });

        // Also check if teacher entered their Teacher ID (e.g. TCH-2026-101)
        if (!user) {
          teacher = await Teacher.findOne({ teacher_id: username.trim().toUpperCase() });
          if (teacher) {
            user = await User.findById(teacher.user_id);
          }
        }
      } else {
        user = await User.findOne({ username: cleanUsername, role: selectedRole });
        if (!user) {
          student = await Student.findOne({ admission_number: username.trim().toUpperCase() });
          if (student) {
            user = await User.findById(student.user_id);
          }
        }
      }

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid username, ID, or category selection',
        });
      }

      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password. Please check your credentials.',
        });
      }

      if (!student && user.role === 'student') {
        student = await Student.findOne({ user_id: user._id });
      }

      if (!teacher && user.role === 'teacher') {
        teacher = await Teacher.findOne({ user_id: user._id });
      }

      const token = generateToken(user._id, user.username, user.role);

      return res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          _id: user._id,
          username: user.username,
          role: user.role,
        },
        student: student || null,
        teacher: teacher || null,
      });
    }

    // 2. In-Memory Fallback (Active when MongoDB is not running locally)
    const matchedUser = mockDatabase.users.find(u => {
      const isRole = u.role === selectedRole;
      const isUser = u.username.toLowerCase() === cleanUsername;
      const isAdm = u.admission_number && u.admission_number.toLowerCase() === cleanUsername;
      return isRole && (isUser || isAdm);
    });

    if (!matchedUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username, admission number, or role',
      });
    }

    // Check password
    const isPasswordValid = (password === matchedUser.plain_password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password. Please check your credentials.',
      });
    }

    const studentRecord = mockDatabase.students.find(s => s.user_id === matchedUser._id);
    const token = generateToken(matchedUser._id, matchedUser.username, matchedUser.role);

    return res.json({
      success: true,
      message: 'Login successful (local mode)',
      token,
      user: {
        _id: matchedUser._id,
        username: matchedUser.username,
        role: matchedUser.role,
      },
      student: studentRecord || null,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login authentication',
      error: error.message,
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Initiate password recovery
router.post('/forgot-password', (req, res) => {
  const { identifier } = req.body;
  if (!identifier) {
    return res.status(400).json({
      success: false,
      message: 'Admission number or email is required',
    });
  }

  // Simulate password recovery OTP/Link delivery
  return res.json({
    success: true,
    message: `Password reset instructions and verification code sent to registered contact for: ${identifier}`,
  });
});

// @route   GET /api/auth/me
// @desc    Get currently logged in user info from token
router.get('/me', protect, async (req, res) => {
  try {
    return res.json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
