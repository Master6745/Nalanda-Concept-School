const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const PasswordResetOtp = require('../models/PasswordResetOtp');
const { sendPasswordResetOtpEmail } = require('../services/emailOtpService');
const { getStatus } = require('../config/db');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter, otpLimiter } = require('../middleware/security');
const { getJwtSecret, isProduction } = require('../config/env');
const { escapeRegex, isNonEmptyString } = require('../utils/validation');

// Development-only in-memory dataset used solely when MongoDB is disconnected in non-production
const mockDatabase = {
  users: [
    {
      _id: 'usr_001',
      username: 'aarav.sharma',
      admission_number: 'NCS-2026-4891',
      password_hash: bcrypt.hashSync('student123', 10),
      role: 'student',
    },
    {
      _id: 'usr_admin',
      username: 'admin@nalandaschool.edu',
      password_hash: bcrypt.hashSync('admin123', 10),
      role: 'admin',
    },
  ],
  students: [
    {
      user_id: 'usr_001',
      admission_number: 'NCS-2026-4891',
      name: 'Aarav Sharma',
      profile_photo:
        'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80',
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
      address:
        'Room 204, Nalanda Residential Wing (Silao House), Rajgir Campus, Bihar – 803116',
    },
  ],
};

const generateToken = (userId, username, role) => {
  return jwt.sign({ id: userId, username, role }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
};

function buildPhoneRegex(digits) {
  const last10 = digits.slice(-10);
  return last10.split('').join('\\D*');
}

async function findUserAndContact(identifier) {
  if (!isNonEmptyString(identifier, 120)) return null;
  const rawInput = identifier.trim();
  const digitsOnly = rawInput.replace(/\D/g, '');
  const escapedInput = escapeRegex(rawInput);
  const cleanUsername = rawInput.toLowerCase();

  // 1. Check Student collection
  const studentConditions = [
    { admission_number: { $regex: `^${escapedInput}$`, $options: 'i' } },
    { 'parent_details.email': { $regex: `^${escapedInput}$`, $options: 'i' } },
  ];
  if (digitsOnly.length >= 7) {
    studentConditions.push({
      'parent_details.contact_phone': { $regex: buildPhoneRegex(digitsOnly) },
    });
  }
  if (rawInput.length >= 2) {
    studentConditions.push({
      name: { $regex: `^${escapedInput}$`, $options: 'i' },
    });
  }

  const student = await Student.findOne({ $or: studentConditions });
  if (student) {
    const user = await User.findById(student.user_id);
    const phone = student.parent_details ? student.parent_details.contact_phone : null;
    const email = student.parent_details?.email?.trim() || user?.email?.trim() || null;
    return { user, student, teacher: null, phone, email, role: 'student', displayName: student.name };
  }

  // 2. Check Teacher collection
  const teacherConditions = [
    { teacher_id: { $regex: `^${escapedInput}$`, $options: 'i' } },
    { email: { $regex: `^${escapedInput}$`, $options: 'i' } },
  ];
  if (digitsOnly.length >= 7) {
    teacherConditions.push({ contact_phone: { $regex: buildPhoneRegex(digitsOnly) } });
  }
  const teacher = await Teacher.findOne({ $or: teacherConditions });
  if (teacher) {
    const user = await User.findById(teacher.user_id);
    return {
      user,
      student: null,
      teacher,
      phone: teacher.contact_phone,
      email: teacher.email?.trim() || user?.email?.trim() || null,
      role: 'teacher',
      displayName: teacher.name,
    };
  }

  // 3. Check User directly by username or email
  const user = await User.findOne({
    $or: [{ username: cleanUsername }, { email: cleanUsername }],
  });
  if (user) {
    if (user.role === 'student') {
      const linkedStudent = await Student.findOne({ user_id: user._id });
      const phone = linkedStudent?.parent_details?.contact_phone;
      const email = linkedStudent?.parent_details?.email?.trim() || user.email?.trim() || null;
      return {
        user,
        student: linkedStudent,
        teacher: null,
        phone,
        email,
        role: 'student',
        displayName: linkedStudent?.name || user.username,
      };
    }
    if (user.role === 'teacher') {
      const linkedTeacher = await Teacher.findOne({ user_id: user._id });
      const phone = linkedTeacher?.contact_phone;
      const email = linkedTeacher?.email?.trim() || user.email?.trim() || null;
      return {
        user,
        student: null,
        teacher: linkedTeacher,
        phone,
        email,
        role: 'teacher',
        displayName: linkedTeacher?.name || user.username,
      };
    }
    return {
      user,
      student: null,
      teacher: null,
      phone: null,
      email:
        user.email?.trim() ||
        process.env.ADMIN_RESET_EMAIL?.trim() ||
        process.env.ADMISSION_NOTIFY_EMAIL?.trim() ||
        null,
      role: 'admin',
      displayName: 'Administrator',
    };
  }

  return null;
}

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password, role } = req.body || {};

    if (!isNonEmptyString(username, 120) || !isNonEmptyString(password, 200)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both username and password',
      });
    }

    const selectedRole = role === 'admin' ? 'admin' : 'student';
    const rawInput = username.trim();
    const cleanUsername = rawInput.toLowerCase();

    if (getStatus()) {
      let user = null;
      let teacher = null;
      let student = null;

      if (selectedRole === 'admin') {
        user = await User.findOne({
          username: cleanUsername,
          role: { $in: ['admin', 'teacher'] },
        });

        if (!user) {
          const digitsOnly = rawInput.replace(/\D/g, '');
          const escapedInput = escapeRegex(rawInput);
          const teacherConditions = [{ teacher_id: { $regex: `^${escapedInput}$`, $options: 'i' } }];
          if (digitsOnly.length >= 7) {
            teacherConditions.push({ contact_phone: { $regex: buildPhoneRegex(digitsOnly) } });
          }
          teacher = await Teacher.findOne({ $or: teacherConditions });
          if (teacher) {
            user = await User.findById(teacher.user_id);
          }
        }
      } else {
        const digitsOnly = rawInput.replace(/\D/g, '');
        const escapedInput = escapeRegex(rawInput);

        user = await User.findOne({ username: cleanUsername, role: 'student' });

        if (!user) {
          const studentConditions = [
            { admission_number: { $regex: `^${escapedInput}$`, $options: 'i' } },
          ];
          if (digitsOnly.length >= 7) {
            studentConditions.push({
              'parent_details.contact_phone': { $regex: buildPhoneRegex(digitsOnly) },
            });
          }
          if (rawInput.length >= 2) {
            studentConditions.push({
              name: { $regex: `^${escapedInput}$`, $options: 'i' },
            });
          }

          student = await Student.findOne({ $or: studentConditions });
          if (student) {
            user = await User.findById(student.user_id);
          }
        }
      }

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid username, ID, or password.',
        });
      }

      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid username, ID, or password.',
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

    if (isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service is temporarily unavailable. Please try again later.',
      });
    }

    // Development-only In-Memory Fallback
    const matchedUser = mockDatabase.users.find((u) => {
      const isRole = u.role === selectedRole;
      const isUser = u.username.toLowerCase() === cleanUsername;
      const isAdm = u.admission_number && u.admission_number.toLowerCase() === cleanUsername;
      return isRole && (isUser || isAdm);
    });

    if (!matchedUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username, admission number, or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, matchedUser.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username, admission number, or password.',
      });
    }

    const studentRecord = mockDatabase.students.find((s) => s.user_id === matchedUser._id);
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
      teacher: null,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login authentication',
    });
  }
});

async function handleSendOtp(req, res) {
  try {
    const { identifier } = req.body || {};
    if (!isNonEmptyString(identifier, 120)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your Admission Number, Registered Email, or Mobile Number.',
      });
    }

    const cleanInput = identifier.trim();

    if (!getStatus()) {
      if (isProduction()) {
        return res.status(503).json({
          success: false,
          message: 'Password reset service is temporarily unavailable.',
        });
      }
      return res.json({
        success: true,
        channel: 'email',
        message: 'OTP sent to registered email (local mode)',
        maskedEmail: 'pa***@nalandaschool.org',
        maskedContact: 'pa***@nalandaschool.org',
      });
    }

    const match = await findUserAndContact(cleanInput);
    if (!match || !match.user) {
      return res.status(404).json({
        success: false,
        message:
          'No student or staff account found matching this identifier. Please verify your Admission No. or contact the school office.',
      });
    }

    const { user, phone, email, displayName } = match;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message:
          'No registered email address was found for this account. Please contact the school office to register your email.',
      });
    }

    // Cryptographically secure 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    await PasswordResetOtp.deleteMany({ user_id: user._id });

    await PasswordResetOtp.create({
      user_id: user._id,
      identifier: cleanInput.toLowerCase(),
      email: email.trim().toLowerCase(),
      phone: phone || undefined,
      channel: 'email',
      otp,
    });

    const emailResult = await sendPasswordResetOtpEmail(email, otp, displayName);
    if (!emailResult.delivered && isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Email OTP delivery is temporarily unavailable. Please contact the school office.',
      });
    }

    return res.json({
      success: true,
      channel: 'email',
      message: `Verification OTP sent to registered email (${emailResult.maskedEmail})`,
      maskedEmail: emailResult.maskedEmail,
      maskedContact: emailResult.maskedEmail,
      studentName: displayName,
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate and send OTP. Please try again.',
    });
  }
}

// @route   POST /api/auth/send-otp & /api/auth/forgot-password
router.post('/send-otp', otpLimiter, handleSendOtp);
router.post('/forgot-password', otpLimiter, handleSendOtp);

// @route   POST /api/auth/verify-reset-otp
// @desc    Verify OTP and update user's password
router.post('/verify-reset-otp', otpLimiter, async (req, res) => {
  try {
    const { identifier, otp, newPassword } = req.body || {};

    if (!isNonEmptyString(identifier, 120)) {
      return res.status(400).json({
        success: false,
        message: 'Admission Number or Registered Mobile Number is required.',
      });
    }

    if (typeof otp !== 'string' || !/^\d{6}$/.test(otp.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the valid 6-digit OTP.',
      });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'New password must be between 6 and 128 characters long.',
      });
    }

    const cleanInput = identifier.trim();
    const cleanOtp = otp.trim();

    if (!getStatus()) {
      if (isProduction()) {
        return res.status(503).json({
          success: false,
          message: 'Password reset service is temporarily unavailable.',
        });
      }
      if (cleanOtp === '123456') {
        return res.json({
          success: true,
          message: 'Password reset successfully (local mode)!',
        });
      }
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP for local mode. Use 123456.',
      });
    }

    const match = await findUserAndContact(cleanInput);
    if (!match || !match.user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. Please try requesting a new OTP.',
      });
    }

    const { user } = match;
    const otpRecord = await PasswordResetOtp.findOne({ user_id: user._id });
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired or was not requested. Please request a new OTP.',
      });
    }

    if (otpRecord.attempts >= 3) {
      await PasswordResetOtp.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: 'Too many incorrect attempts. For security, please request a new OTP.',
      });
    }

    // Constant-time comparison for OTP
    const expectedBuf = Buffer.from(otpRecord.otp, 'utf8');
    const providedBuf = Buffer.from(cleanOtp, 'utf8');
    const otpMatches =
      expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!otpMatches) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = 3 - otpRecord.attempts;
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remaining} attempt(s) remaining.`,
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();

    await PasswordResetOtp.deleteOne({ _id: otpRecord._id });

    return res.json({
      success: true,
      message:
        'Your password has been successfully reset! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password. Please try again.',
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get currently logged in user info from token
router.get('/me', protect, async (req, res) => {
  try {
    let student = null;
    let teacher = null;

    if (getStatus()) {
      if (req.user.role === 'student') {
        student = await Student.findOne({ user_id: req.user.id });
      } else if (req.user.role === 'teacher') {
        teacher = await Teacher.findOne({ user_id: req.user.id });
      }
    } else if (req.user.role === 'student') {
      student = mockDatabase.students.find((s) => s.user_id === req.user.id) || null;
    }

    return res.json({
      success: true,
      user: req.user,
      student,
      teacher,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify session.' });
  }
});

module.exports = router;
