const mongoose = require('mongoose');

const passwordResetOtpSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  identifier: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  channel: {
    type: String,
    enum: ['email', 'sms'],
    default: 'email',
  },
  otp: {
    type: String,
    required: true,
    trim: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600, // Automatically delete after 600 seconds (10 minutes)
  },
});

module.exports = mongoose.model('PasswordResetOtp', passwordResetOtpSchema);
