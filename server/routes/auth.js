const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const PasswordResetOtp = require('../models/PasswordResetOtp');
const { sendPasswordResetOtp, maskPhoneNumber } = require('../services/smsService');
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

// Helper to safely escape regex special characters
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper to match phone numbers with flexible formatting (+91, spaces, hyphens)
function buildPhoneRegex(digits) {
  const last10 = digits.slice(-10);
  return last10.split('').join('\\D*');
}

// Helper to look up an account and associated contact phone by Admission No, Phone, or Username
async function findUserAndContact(identifier) {
  if (!identifier) return null;
  const rawInput = identifier.trim();
  const digitsOnly = rawInput.replace(/\D/g, '');
  const escapedInput = escapeRegex(rawInput);
  const cleanUsername = rawInput.toLowerCase();

  let user = null;
  let student = null;
  let teacher = null;
  let phone = null;

  // 1. Check Student collection
  const studentConditions = [
    { admission_number: { $regex: `^${escapedInput}$`, $options: 'i' } }
  ];
  if (digitsOnly.length >= 7) {
    studentConditions.push({
      'parent_details.contact_phone': { $regex: buildPhoneRegex(digitsOnly) }
    });
  }
  if (rawInput.length >= 2) {
    studentConditions.push({
      name: { $regex: `^${escapedInput}$`, $options: 'i' }
    });
  }

  student = await Student.findOne({ $or: studentConditions });
  if (student) {
    user = await User.findById(student.user_id);
    phone = student.parent_details ? student.parent_details.contact_phone : null;
    return { user, student, teacher: null, phone, role: 'student', displayName: student.name };
  }

  // 2. Check Teacher collection
  const teacherConditions = [
    { teacher_id: { $regex: `^${escapedInput}$`, $options: 'i' } },
    { email: { $regex: `^${escapedInput}$`, $options: 'i' } }
  ];
  if (digitsOnly.length >= 7) {
    teacherConditions.push({ contact_phone: { $regex: buildPhoneRegex(digitsOnly) } });
  }
  teacher = await Teacher.findOne({ $or: teacherConditions });
  if (teacher) {
    user = await User.findById(teacher.user_id);
    phone = teacher.contact_phone;
    return { user, student: null, teacher, phone, role: 'teacher', displayName: teacher.name };
  }

  // 3. Check User directly by username
  user = await User.findOne({ username: cleanUsername });
  if (user) {
    if (user.role === 'student') {
      student = await Student.findOne({ user_id: user._id });
      phone = student?.parent_details?.contact_phone;
      return { user, student, teacher: null, phone, role: 'student', displayName: student?.name || user.username };
    } else if (user.role === 'teacher') {
      teacher = await Teacher.findOne({ user_id: user._id });
      phone = teacher?.contact_phone;
      return { user, student: null, teacher, phone, role: 'teacher', displayName: teacher?.name || user.username };
    } else {
      // Admin account
      return { user, student: null, teacher: null, phone: null, role: 'admin', displayName: 'Administrator' };
    }
  }

  return null;
}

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
      let user = null;
      let teacher = null;
      let student = null;

      if (selectedRole === 'admin') {
        // Allow both 'admin' and 'teacher' roles under the Admin category
        user = await User.findOne({
          username: cleanUsername,
          role: { $in: ['admin', 'teacher'] },
        });

        // Also check if teacher entered their Teacher ID (e.g. TCH-2026-101) or Phone
        if (!user) {
          const rawInput = username.trim();
          const digitsOnly = rawInput.replace(/\D/g, '');
          const escapedInput = escapeRegex(rawInput);
          const teacherConditions = [
            { teacher_id: { $regex: `^${escapedInput}$`, $options: 'i' } }
          ];
          if (digitsOnly.length >= 7) {
            teacherConditions.push({ contact_phone: { $regex: buildPhoneRegex(digitsOnly) } });
          }
          teacher = await Teacher.findOne({ $or: teacherConditions });
          if (teacher) {
            user = await User.findById(teacher.user_id);
          }
        }
      } else {
        const rawInput = username.trim();
        const digitsOnly = rawInput.replace(/\D/g, '');
        const escapedInput = escapeRegex(rawInput);

        // 1. Direct username match in User collection
        user = await User.findOne({ username: cleanUsername, role: selectedRole });

        // 2. If not found, match in Student collection by:
        //    - Admission Number (e.g. NCS-2026-1001, 6745)
        //    - Phone Number (e.g. 7903713671, +91 94310 11111, 9431011111)
        //    - Student Name (e.g. Aarav Sharma, Nishant)
        if (!user) {
          const studentConditions = [
            { admission_number: { $regex: `^${escapedInput}$`, $options: 'i' } }
          ];

          // Match by phone number regardless of +91, spaces, or dashes
          if (digitsOnly.length >= 7) {
            studentConditions.push({
              'parent_details.contact_phone': { $regex: buildPhoneRegex(digitsOnly) }
            });
          }
          if (rawInput.length >= 2) {
            studentConditions.push({
              name: { $regex: `^${escapedInput}$`, $options: 'i' }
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

// @route   POST /api/auth/send-otp
// @desc    Generate and send 6-digit OTP to registered mobile number
router.post('/send-otp', async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your Admission Number or Registered Mobile Number.',
      });
    }

    const cleanInput = identifier.trim();

    if (!getStatus()) {
      // Offline / mock mode
      return res.json({
        success: true,
        message: 'OTP sent to registered mobile (local mode: 123456)',
        maskedPhone: '+91 ******9876',
        devMode: true,
        devOtp: '123456',
      });
    }

    const match = await findUserAndContact(cleanInput);
    if (!match || !match.user) {
      return res.status(404).json({
        success: false,
        message: 'No student or staff account found matching this identifier. Please verify your Admission No. or contact the school office.',
      });
    }

    const { user, phone, displayName } = match;

    if (!phone || phone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({
        success: false,
        message: 'No registered mobile number was found for this account. Please contact the school office to register your phone number.',
      });
    }

    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Clean up any existing OTP for this user
    await PasswordResetOtp.deleteMany({ user_id: user._id });

    // Store new OTP with 10-minute expiry
    await PasswordResetOtp.create({
      user_id: user._id,
      identifier: cleanInput.toLowerCase(),
      phone,
      otp,
    });

    // Send via SMS Service (live SMS if API key present, or dev console)
    const smsResult = await sendPasswordResetOtp(phone, otp);

    return res.json({
      success: true,
      message: `Verification code sent to registered mobile (${smsResult.maskedPhone})`,
      maskedPhone: smsResult.maskedPhone,
      studentName: displayName,
      devMode: smsResult.devMode,
      devOtp: smsResult.devOtp, // Only present in devMode for instant testing
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate and send OTP. Please try again.',
      error: error.message,
    });
  }
});

// Alias /forgot-password to /send-otp
router.post('/forgot-password', async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Admission number or phone is required',
      });
    }
    const cleanInput = identifier.trim();
    if (!getStatus()) {
      return res.json({
        success: true,
        message: 'OTP sent (local mode)',
        maskedPhone: '+91 ******9876',
        devMode: true,
        devOtp: '123456',
      });
    }
    const match = await findUserAndContact(cleanInput);
    if (!match || !match.user) {
      return res.status(404).json({
        success: false,
        message: 'No account found matching this identifier.',
      });
    }
    const { user, phone, displayName } = match;
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({
        success: false,
        message: 'No registered mobile number found for this account.',
      });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await PasswordResetOtp.deleteMany({ user_id: user._id });
    await PasswordResetOtp.create({
      user_id: user._id,
      identifier: cleanInput.toLowerCase(),
      phone,
      otp,
    });
    const smsResult = await sendPasswordResetOtp(phone, otp);
    return res.json({
      success: true,
      message: `Verification code sent to registered mobile (${smsResult.maskedPhone})`,
      maskedPhone: smsResult.maskedPhone,
      studentName: displayName,
      devMode: smsResult.devMode,
      devOtp: smsResult.devOtp,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/verify-reset-otp
// @desc    Verify OTP and update user's password
router.post('/verify-reset-otp', async (req, res) => {
  try {
    const { identifier, otp, newPassword } = req.body;

    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Admission Number or Registered Mobile Number is required.',
      });
    }

    if (!otp || !otp.trim() || otp.trim().length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the valid 6-digit OTP.',
      });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const cleanInput = identifier.trim();

    if (!getStatus()) {
      // Local fallback mode
      if (otp.trim() === '123456') {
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

    // Retrieve active OTP record
    const otpRecord = await PasswordResetOtp.findOne({ user_id: user._id });
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired or was not requested. Please request a new OTP.',
      });
    }

    // Check maximum invalid attempts
    if (otpRecord.attempts >= 3) {
      await PasswordResetOtp.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: 'Too many incorrect attempts. For security, please request a new OTP.',
      });
    }

    // Compare OTP
    if (otpRecord.otp !== otp.trim()) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = 3 - otpRecord.attempts;
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remaining} attempt(s) remaining.`,
      });
    }

    // OTP verified! Update user password
    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();

    // Clean up OTP record
    await PasswordResetOtp.deleteOne({ _id: otpRecord._id });

    console.log(`[Auth] Password successfully reset for user: ${user.username}`);

    return res.json({
      success: true,
      message: 'Your password has been successfully reset! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password. Please try again.',
      error: error.message,
    });
  }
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
