const express = require('express');
const router = express.Router();
const multer = require('multer');
const { google } = require('googleapis');
const stream = require('stream');

const Notice = require('../models/Notice');
const { protect } = require('../middleware/authMiddleware');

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

// Google Drive Auth using Service Account
function getDriveClient() {
  const auth = new google.auth.JWT(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    null,
    process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    ['https://www.googleapis.com/auth/drive.file']
  );
  return google.drive({ version: 'v3', auth });
}

// Middleware: Strict Admin only
const requireStrictAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Administrator privileges required.' });
};

// @route   POST /api/notices/upload
// @desc    Upload a notice PDF/document to Google Drive via Apps Script and save record in MongoDB
// @access  Admin only
router.post('/upload', protect, requireStrictAdmin, upload.single('file'), async (req, res) => {
  try {
    const { title, category } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Notice title is required.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'A document file is required.' });
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      return res.status(500).json({ success: false, message: 'Google Drive upload script URL is not configured in server/.env.' });
    }

    // Convert file buffer to Base64 to stream to Google Apps Script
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

    if (!scriptData.success) {
      throw new Error(scriptData.error || 'Google Apps Script failed to save file in Google Drive.');
    }

    const driveFileId = scriptData.fileId;
    const driveViewLink = `https://drive.google.com/file/d/${driveFileId}/view`;
    const driveFileName = scriptData.fileName || req.file.originalname;

    // Save notice record in MongoDB
    const notice = new Notice({
      title: title.trim(),
      category: category || 'General',
      driveFileId: driveFileId,
      driveViewLink: driveViewLink,
      driveFileName: driveFileName,
      isActive: true,
      publishDate: new Date(),
    });

    await notice.save();

    res.status(201).json({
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

    if (error.message && error.message.includes('Only PDF')) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to upload notice to Google Drive: ' + error.message,
    });
  }
});

// @route   GET /api/notices
// @desc    Get all active notices (public — for home page)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const notices = await Notice.find({ isActive: true })
      .sort({ publishDate: -1 })
      .select('title category driveViewLink driveFileName publishDate')
      .limit(20);

    res.json({ success: true, notices });
  } catch (error) {
    console.error('Fetch notices error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notices.' });
  }
});

// @route   GET /api/notices/all
// @desc    Get all notices including inactive (Admin panel)
// @access  Admin only
router.get('/all', protect, requireStrictAdmin, async (req, res) => {
  try {
    const notices = await Notice.find()
      .sort({ publishDate: -1 })
      .limit(50);

    res.json({ success: true, notices });
  } catch (error) {
    console.error('Fetch all notices error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notices.' });
  }
});

// @route   DELETE /api/notices/:id
// @desc    Delete a notice (removes from MongoDB and optionally from Google Drive)
// @access  Admin only
router.delete('/:id', protect, requireStrictAdmin, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found.' });
    }

    // Try to delete from Google Drive as well
    try {
      const drive = getDriveClient();
      await drive.files.delete({ fileId: notice.driveFileId });
    } catch (driveErr) {
      console.warn('Could not delete from Google Drive (may already be removed):', driveErr.message);
    }

    await Notice.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Notice deleted successfully.' });
  } catch (error) {
    console.error('Delete notice error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete notice.' });
  }
});

// @route   PATCH /api/notices/:id/toggle
// @desc    Toggle notice active/inactive status
// @access  Admin only
router.patch('/:id/toggle', protect, requireStrictAdmin, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found.' });
    }

    notice.isActive = !notice.isActive;
    await notice.save();

    res.json({
      success: true,
      message: `Notice ${notice.isActive ? 'activated' : 'deactivated'} successfully.`,
      isActive: notice.isActive,
    });
  } catch (error) {
    console.error('Toggle notice error:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle notice status.' });
  }
});

module.exports = router;
