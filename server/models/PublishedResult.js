const mongoose = require('mongoose');

const publishedResultSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  category: {
    type: String,
    enum: [
      'All Classes',
      'Grade 1',
      'Grade 2',
      'Grade 3',
      'Grade 4',
      'Grade 5',
      'Grade 6',
      'Grade 7',
      'Grade 8',
      'Other',
    ],
    default: 'All Classes',
  },
  fileName: {
    type: String,
    required: true,
    trim: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  driveFileId: {
    type: String,
    required: true,
  },
  driveViewLink: {
    type: String,
    required: true,
  },
  driveDownloadLink: {
    type: String,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  uploadedBy: {
    type: String,
    default: 'Admin',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('PublishedResult', publishedResultSchema);
