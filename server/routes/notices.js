const express = require('express');
const router = express.Router();
const multer = require('multer');
const { google } = require('googleapis');

const Notice = require('../models/Notice');
const { getStatus } = require('../config/db');
const { isProduction } = require('../config/env');
const { protect, requireStrictAdmin } = require('../middleware/authMiddleware');
const { isNonEmptyString, isValidObjectId } = require('../utils/validation');

const ALLOWED_CATEGORIES = new Set([
  'General',
  'Academic',
  'Examination',
  'Holiday',
  'Circular',
  'Admission',
  'Event',
  'Other',
]);

// Multer: Memory storage (file stays in RAM buffer, never written to disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB max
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

const handleNoticeUploadMiddleware = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds the 15 MB limit.'
          : `Upload error: ${err.message}`;
      return res.status(400).json({ success: false, message: msg });
    }
    return res.status(400).json({ success: false, message: err.message || 'Invalid file upload.' });
  });
};

// Google Drive Auth using Service Account
function getDriveClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !privateKey) {
    return null;
  }
  const auth = new google.auth.JWT(
    email,
    null,
    privateKey.replace(/\\n/g, '\n'),
    ['https://www.googleapis.com/auth/drive.file']
  );
  return google.drive({ version: 'v3', auth });
}

// @route   POST /api/notices/upload
// @desc    Upload a notice PDF/document to Google Drive via Apps Script and save record in MongoDB
// @access  Admin only
router.post(
  '/upload',
  protect,
  requireStrictAdmin,
  handleNoticeUploadMiddleware,
  async (req, res) => {
    try {
      const { title, category } = req.body || {};

      if (!isNonEmptyString(title, 200)) {
        return res.status(400).json({
          success: false,
          message: 'Notice title is required and must be under 200 characters.',
        });
      }

      if (!req.file) {
        return res.status(400).json({ success: false, message: 'A document file is required.' });
      }

      if (!getStatus()) {
        return res.status(503).json({
          success: false,
          message: 'Database is not connected. Cannot publish notice right now.',
        });
      }

      const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
      if (!scriptUrl || scriptUrl.includes('your_script_id')) {
        return res.status(500).json({
          success: false,
          message: 'Google Drive upload script URL is not configured in server/.env.',
        });
      }

      const cleanCategory = ALLOWED_CATEGORIES.has(category) ? category : 'General';

      const payload = {
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileBase64: req.file.buffer.toString('base64'),
      };

      const scriptRes = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'follow',
      });

      const scriptData = await scriptRes.json();

      if (!scriptData.success || !scriptData.fileId) {
        throw new Error(
          scriptData.error || 'Google Apps Script failed to save file in Google Drive.'
        );
      }

      const driveFileId = String(scriptData.fileId);
      const driveViewLink = `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/view`;
      const driveFileName = scriptData.fileName || req.file.originalname;

      const notice = new Notice({
        title: title.trim(),
        category: cleanCategory,
        driveFileId,
        driveViewLink,
        driveFileName,
        isActive: true,
        publishDate: new Date(),
      });

      await notice.save();

      return res.status(201).json({
        success: true,
        message: 'Notice published successfully!',
        notice: {
          _id: notice._id,
          title: notice.title,
          category: notice.category,
          driveViewLink: notice.driveViewLink,
          driveFileName: notice.driveFileName,
          publishDate: notice.publishDate,
          isActive: notice.isActive,
        },
      });
    } catch (error) {
      console.error('Notice upload error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to upload notice to Google Drive.',
      });
    }
  }
);

// @route   GET /api/notices
// @desc    Get all active notices (public — for home page & student portal)
// @access  Public
router.get('/', async (req, res) => {
  try {
    if (!getStatus()) {
      if (isProduction()) {
        return res.status(503).json({ success: false, message: 'Database unavailable.' });
      }
      return res.json({ success: true, notices: [] });
    }

    const notices = await Notice.find({ isActive: true })
      .sort({ publishDate: -1 })
      .select('title category driveViewLink driveFileName publishDate')
      .limit(20);

    return res.json({ success: true, notices });
  } catch (error) {
    console.error('Fetch notices error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notices.' });
  }
});

// @route   GET /api/notices/all
// @desc    Get all notices including inactive (Admin panel)
// @access  Admin only
router.get('/all', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!getStatus()) {
      if (isProduction()) {
        return res.status(503).json({ success: false, message: 'Database unavailable.' });
      }
      return res.json({ success: true, notices: [] });
    }

    const notices = await Notice.find().sort({ publishDate: -1 }).limit(50);

    return res.json({ success: true, notices });
  } catch (error) {
    console.error('Fetch all notices error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notices.' });
  }
});

// @route   DELETE /api/notices/:id
// @desc    Delete a notice (removes from MongoDB and optionally from Google Drive)
// @access  Admin only
router.delete('/:id', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notice ID.' });
    }

    if (!getStatus()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found.' });
    }

    try {
      const drive = getDriveClient();
      if (drive && notice.driveFileId) {
        await drive.files.delete({ fileId: notice.driveFileId });
      }
    } catch (driveErr) {
      console.warn('Could not delete from Google Drive (may already be removed):', driveErr.message);
    }

    await Notice.findByIdAndDelete(req.params.id);

    return res.json({ success: true, message: 'Notice deleted successfully.' });
  } catch (error) {
    console.error('Delete notice error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete notice.' });
  }
});

// @route   PATCH /api/notices/:id/toggle
// @desc    Toggle notice active/inactive status
// @access  Admin only
router.patch('/:id/toggle', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notice ID.' });
    }

    if (!getStatus()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found.' });
    }

    notice.isActive = !notice.isActive;
    await notice.save();

    return res.json({
      success: true,
      message: `Notice ${notice.isActive ? 'activated' : 'deactivated'} successfully.`,
      isActive: notice.isActive,
    });
  } catch (error) {
    console.error('Toggle notice error:', error);
    return res.status(500).json({ success: false, message: 'Failed to toggle notice status.' });
  }
});

module.exports = router;
