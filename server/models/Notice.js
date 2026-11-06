const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Notice title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  category: {
    type: String,
    enum: ['General', 'Academic', 'Examination', 'Holiday', 'Circular', 'Admission', 'Event', 'Other'],
    default: 'General',
  },
  driveFileId: {
    type: String,
    required: true,
  },
  driveViewLink: {
    type: String,
    required: true,
  },
  driveFileName: {
    type: String,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  publishDate: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for quick queries: active notices sorted by newest first
noticeSchema.index({ isActive: 1, publishDate: -1 });

module.exports = mongoose.model('Notice', noticeSchema);
