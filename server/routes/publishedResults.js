const express = require('express');
const router = express.Router();
const multer = require('multer');

const PublishedResult = require('../models/PublishedResult');
const { getStatus } = require('../config/db');
const { isProduction } = require('../config/env');
const { protect, requireStrictAdmin } = require('../middleware/authMiddleware');
const { isNonEmptyString, isValidObjectId } = require('../utils/validation');

const ALLOWED_CATEGORIES = new Set([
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
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPEG, PNG, WebP, and Word documents are allowed.'), false);
    }
  },
});

const handleUploadMiddleware = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

// @route   GET /api/published-results
// @desc    Get all active published result sheets (Public)
router.get('/', async (req, res) => {
  try {
    if (!getStatus()) {
      return res.json({ success: true, results: [] });
    }
    const results = await PublishedResult.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return res.json({ success: true, results });
  } catch (error) {
    console.error('Fetch published results error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load published results.' });
  }
});

// @route   GET /api/published-results/admin
// @desc    Get all published results including inactive (Admin only)
router.get('/admin', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!getStatus()) {
      if (isProduction()) {
        return res.status(503).json({ success: false, message: 'Database unavailable.' });
      }
      return res.json({ success: true, results: [] });
    }
    const results = await PublishedResult.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, results });
  } catch (error) {
    console.error('Admin fetch published results error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load published results.' });
  }
});

// @route   POST /api/published-results
// @desc    Upload result document to Google Drive & save metadata (Admin only)
router.post('/', protect, requireStrictAdmin, handleUploadMiddleware, async (req, res) => {
  try {
    const { title, category } = req.body || {};

    if (!isNonEmptyString(title, 200)) {
      return res.status(400).json({ success: false, message: 'Result heading/title is required.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a PDF, image, or Word document.' });
    }
    if (!getStatus()) {
      return res.status(503).json({
        success: false,
        message: 'MongoDB must be connected to publish results.',
      });
    }

    const appsScriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!appsScriptUrl || appsScriptUrl.includes('your_script_id')) {
      return res.status(500).json({
        success: false,
        message: 'GOOGLE_APPS_SCRIPT_URL is not configured in environment variables.',
      });
    }

    const base64Data = req.file.buffer.toString('base64');
    const safeFileName = `Result_${Date.now()}_${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

    const scriptRes = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: safeFileName,
        mimeType: req.file.mimetype,
        fileBase64: base64Data,
        folderId:
          process.env.GOOGLE_DRIVE_RESULTS_FOLDER_ID ||
          process.env.GOOGLE_DRIVE_NOTICES_FOLDER_ID ||
          '',
      }),
      redirect: 'follow',
    });

    const scriptData = await scriptRes.json();
    if (!scriptData || !scriptData.success) {
      return res.status(500).json({
        success: false,
        message: scriptData?.error || 'Google Drive upload failed.',
      });
    }

    const cleanCategory = ALLOWED_CATEGORIES.has(category) ? category : 'All Classes';

    const doc = await PublishedResult.create({
      title: title.trim(),
      category: cleanCategory,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      driveFileId: scriptData.fileId,
      driveViewLink: scriptData.viewLink,
      driveDownloadLink: scriptData.downloadLink || scriptData.viewLink,
      isActive: true,
      uploadedBy: req.user?.username || 'Admin',
    });

    return res.status(201).json({
      success: true,
      message: 'Result published successfully!',
      result: doc,
    });
  } catch (error) {
    console.error('Publish result error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to publish result. Please try again.',
    });
  }
});

// @route   PATCH /api/published-results/:id/toggle
// @desc    Activate or deactivate a published result (Admin only)
router.patch('/:id/toggle', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid result ID.' });
    }
    const doc = await PublishedResult.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Result not found.' });
    }
    doc.isActive = !doc.isActive;
    await doc.save();
    return res.json({
      success: true,
      message: doc.isActive ? 'Result activated.' : 'Result deactivated.',
      result: doc,
    });
  } catch (error) {
    console.error('Toggle published result error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update result.' });
  }
});

// @route   DELETE /api/published-results/:id
// @desc    Delete a published result (Admin only)
router.delete('/:id', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid result ID.' });
    }
    const deleted = await PublishedResult.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Result not found.' });
    }
    return res.json({ success: true, message: 'Published result deleted.' });
  } catch (error) {
    console.error('Delete published result error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete result.' });
  }
});

module.exports = router;
