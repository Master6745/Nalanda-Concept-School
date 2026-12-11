const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const Admission = require('../models/Admission');
const { getStatus } = require('../config/db');
const { isProduction } = require('../config/env');
const { protect, requireStrictAdmin } = require('../middleware/authMiddleware');
const {
  isNonEmptyString,
  isValidEmail,
  isValidObjectId,
  isSafeImageInput,
  isSafeDocumentOrImageInput,
} = require('../utils/validation');
const {
  buildAdmissionsCsv,
  syncLocalCsvSpreadsheet,
  syncStatusUpdateToGoogleSheet,
  trackFromGoogleSheet,
  notifyAndRecordAdmission,
} = require('../services/admissionNotificationService');

const FINALIZED_STATUSES = new Set(['Enrolled', 'Rejected']);

const ALLOWED_GENDERS = new Set(['Male', 'Female', 'Other']);
const ALLOWED_STATUSES = new Set([
  'Submitted',
  'Document Review',
  'Interaction Scheduled',
  'Enrolled',
  'Rejected',
]);

// Development-only in-memory store when MongoDB is disconnected
const devAdmissionsStore = [];

const admissionSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many admission submissions from this IP. Please try again shortly.',
  },
});

const admissionTrackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many status lookup attempts. Please wait before trying again.',
  },
});

function normalizeDigits(str) {
  return String(str || '').replace(/\D/g, '');
}

async function generateUniqueApplicationId() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = `NCS-2026-${crypto.randomInt(1000, 10000)}`;
    if (getStatus()) {
      const exists = await Admission.exists({ application_id: candidate });
      if (!exists) return candidate;
    } else if (!devAdmissionsStore.some((a) => a.application_id === candidate)) {
      return candidate;
    }
  }
  return `NCS-2026-${crypto.randomInt(10000, 99999)}`;
}

// @route   POST /api/admissions
// @desc    Submit a new student admission application
// @access  Public (rate-limited)
router.post('/', admissionSubmitLimiter, async (req, res) => {
  try {
    const {
      student_name,
      dob,
      gender,
      applied_grade,
      blood_group,
      aadhar_number,
      previous_school,
      father_name,
      father_occupation,
      mother_name,
      mother_occupation,
      contact_phone,
      email,
      address,
      city,
      pin_code,
      photo_data,
      aadhar_copy_data,
      aadhar_copy_name,
      declaration_accepted,
    } = req.body || {};

    if (!declaration_accepted) {
      return res.status(400).json({
        success: false,
        message: 'Please accept the declaration terms before submitting.',
      });
    }

    if (
      !isNonEmptyString(student_name, 120) ||
      !isNonEmptyString(dob, 30) ||
      !ALLOWED_GENDERS.has(gender) ||
      !isNonEmptyString(applied_grade, 40)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Student full name, date of birth, gender, and grade are required.',
      });
    }

    if (
      !isNonEmptyString(father_name, 120) ||
      !isNonEmptyString(mother_name, 120) ||
      !isNonEmptyString(address, 300) ||
      !isNonEmptyString(city, 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Father's name, mother's name, residential address, and city are required.",
      });
    }

    const phoneDigits = normalizeDigits(contact_phone);
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid parent email address.',
      });
    }

    const pinDigits = normalizeDigits(pin_code);
    if (pinDigits.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit PIN code.',
      });
    }

    const cleanAadhar = normalizeDigits(aadhar_number);
    if (cleanAadhar.length !== 12) {
      return res.status(400).json({
        success: false,
        message: 'A valid 12-digit Student Aadhar Card number is required.',
      });
    }

    if (!photo_data || !isSafeImageInput(photo_data) || Buffer.byteLength(photo_data, 'utf8') > 150 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Student photograph is required (JPEG, PNG, or WebP under 150 KB).',
      });
    }
    const safePhoto = photo_data.trim();

    if (
      !aadhar_copy_data ||
      !isSafeDocumentOrImageInput(aadhar_copy_data) ||
      Buffer.byteLength(aadhar_copy_data, 'utf8') > 650 * 1024
    ) {
      return res.status(400).json({
        success: false,
        message: 'Aadhar card copy is required (JPEG, PNG, WebP, or PDF under 650 KB).',
      });
    }
    const safeAadharCopy = aadhar_copy_data.trim();
    const safeAadharCopyName = isNonEmptyString(aadhar_copy_name, 140)
      ? aadhar_copy_name.trim()
      : 'aadhar-copy';

    if (!getStatus() && isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Admissions service is temporarily unavailable. Please try again later.',
      });
    }

    const applicationId = await generateUniqueApplicationId();
    const recordPayload = {
      application_id: applicationId,
      student_name: student_name.trim(),
      dob: dob.trim(),
      gender,
      applied_grade: applied_grade.trim(),
      blood_group: isNonEmptyString(blood_group, 15) ? blood_group.trim() : 'Unknown',
      aadhar_number: cleanAadhar,
      previous_school: isNonEmptyString(previous_school, 150) ? previous_school.trim() : '',
      father_name: father_name.trim(),
      father_occupation: isNonEmptyString(father_occupation, 100) ? father_occupation.trim() : '',
      mother_name: mother_name.trim(),
      mother_occupation: isNonEmptyString(mother_occupation, 100) ? mother_occupation.trim() : '',
      contact_phone: phoneDigits.slice(-10),
      email: email.trim().toLowerCase(),
      address: address.trim(),
      city: city.trim(),
      pin_code: pinDigits,
      photo_data: safePhoto,
      aadhar_copy_data: safeAadharCopy,
      aadhar_copy_name: safeAadharCopyName,
      status: 'Submitted',
      interaction_date: 'Saturday at 10:30 AM (Subject to confirmation)',
      admin_remarks: '',
    };

    let savedRecord;
    let allApplications;
    if (getStatus()) {
      savedRecord = await Admission.create(recordPayload);
      allApplications = await Admission.find({}).sort({ createdAt: -1 }).lean();
    } else {
      savedRecord = {
        _id: `dev_adm_${Date.now()}`,
        ...recordPayload,
        createdAt: new Date().toISOString(),
      };
      devAdmissionsStore.unshift(savedRecord);
      allApplications = devAdmissionsStore;
    }

    const notifications = await notifyAndRecordAdmission({
      application: savedRecord,
      allApplications,
    });

    return res.status(201).json({
      success: true,
      message: 'Admission application submitted successfully!',
      notifications,
      application: {
        application_id: savedRecord.application_id,
        student_name: savedRecord.student_name,
        applied_grade: savedRecord.applied_grade,
        dob: savedRecord.dob,
        status: savedRecord.status,
        interaction_date: savedRecord.interaction_date,
        createdAt: savedRecord.createdAt,
      },
    });
  } catch (error) {
    console.error('Admission submit error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit admission application. Please try again.',
    });
  }
});

// @route   POST /api/admissions/track
// @desc    Verify Application ID + Phone/DOB and return application status
// @access  Public (rate-limited)
router.post('/track', admissionTrackLimiter, async (req, res) => {
  try {
    const { application_id, verification } = req.body || {};

    if (!isNonEmptyString(application_id, 50) || !isNonEmptyString(verification, 60)) {
      return res.status(400).json({
        success: false,
        message: 'Application ID and Registered Mobile Number or Date of Birth are required.',
      });
    }

    const cleanAppId = application_id.trim().toUpperCase();
    const rawVerify = verification.trim();
    const verifyDigits = normalizeDigits(rawVerify).slice(-10);

    if (!getStatus() && isProduction()) {
      return res.status(503).json({
        success: false,
        message: 'Status verification service is temporarily unavailable.',
      });
    }

    const record = getStatus()
      ? await Admission.findOne({ application_id: cleanAppId }).lean()
      : devAdmissionsStore.find((a) => a.application_id === cleanAppId);

    if (!record) {
      const sheetRecord = await trackFromGoogleSheet({
        application_id: cleanAppId,
        verification: rawVerify,
      });
      if (sheetRecord) {
        return res.json({
          success: true,
          source: 'sheet',
          application: sheetRecord,
        });
      }
      return res.status(404).json({
        success: false,
        message: 'No application found matching this Application ID and Mobile/DOB.',
      });
    }

    const storedPhoneDigits = normalizeDigits(record.contact_phone).slice(-10);
    const phoneMatches = verifyDigits.length >= 10 && storedPhoneDigits === verifyDigits;
    const dobMatches = record.dob === rawVerify;

    if (!phoneMatches && !dobMatches) {
      return res.status(404).json({
        success: false,
        message: 'No application found matching this Application ID and Mobile/DOB.',
      });
    }

    return res.json({
      success: true,
      application: {
        application_id: record.application_id,
        student_name: record.student_name,
        applied_grade: record.applied_grade,
        status: record.status,
        interaction_date: record.interaction_date,
        admin_remarks: record.admin_remarks,
        createdAt: record.createdAt,
      },
    });
  } catch (error) {
    console.error('Admission track error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to check application status.',
    });
  }
});

// @route   GET /api/admissions/export
// @desc    Download Excel-ready CSV spreadsheet of all admission applications (Admin only)
// @access  Admin only
router.get('/export', protect, requireStrictAdmin, async (req, res) => {
  try {
    let applications = [];
    if (getStatus()) {
      applications = await Admission.find({}).sort({ createdAt: -1 }).lean();
    } else if (isProduction()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    } else {
      applications = devAdmissionsStore;
    }

    const csv = buildAdmissionsCsv(applications);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nalanda-admissions-2026.csv"');
    return res.send(csv);
  } catch (error) {
    console.error('Export admissions CSV error:', error);
    return res.status(500).json({ success: false, message: 'Failed to export admissions spreadsheet.' });
  }
});

// @route   GET /api/admissions
// @desc    Get all admission applications (Admin only)
// @access  Admin only
router.get('/', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      const filter = {};
      if (req.query.status && ALLOWED_STATUSES.has(req.query.status)) {
        filter.status = req.query.status;
      }
      const applications = await Admission.find(filter).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, applications });
    }

    if (isProduction()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    return res.json({ success: true, applications: devAdmissionsStore });
  } catch (error) {
    console.error('Fetch admissions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load admission applications.' });
  }
});

// @route   PATCH /api/admissions/:id
// @desc    Update admission application status, sync to Sheet, and optionally purge finalized record from MongoDB
// @access  Admin only
router.patch('/:id', protect, requireStrictAdmin, async (req, res) => {
  try {
    const { status, interaction_date, admin_remarks, deleteFromDb } = req.body || {};

    if (!status || !ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid application status is required.',
      });
    }

    const wantsPurge = FINALIZED_STATUSES.has(status) && deleteFromDb !== false;

    if (getStatus()) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid application record ID.' });
      }

      const updateFields = { status };
      if (typeof interaction_date === 'string') {
        updateFields.interaction_date = interaction_date.trim().slice(0, 150);
      }
      if (typeof admin_remarks === 'string') {
        updateFields.admin_remarks = admin_remarks.trim().slice(0, 400);
      }

      const updated = await Admission.findByIdAndUpdate(req.params.id, updateFields, { new: true });
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Admission application not found.' });
      }

      const sheetSynced = await syncStatusUpdateToGoogleSheet(updated);
      let deletedFromDb = false;

      if (wantsPurge && (sheetSynced || deleteFromDb === true)) {
        await Admission.findByIdAndDelete(req.params.id);
        deletedFromDb = true;
      }

      const allApps = await Admission.find({}).sort({ createdAt: -1 }).lean();
      try {
        syncLocalCsvSpreadsheet(allApps);
      } catch (csvErr) {
        console.warn('[Admissions CSV] Failed to refresh local spreadsheet:', csvErr.message);
      }

      return res.json({
        success: true,
        deletedFromDb,
        sheetSynced,
        message: deletedFromDb
          ? `Application ${updated.application_id} finalized as "${status}", synced to Google Sheet, and removed from MongoDB to save space.`
          : `Application ${updated.application_id} updated to "${status}".`,
        application: updated,
      });
    }

    if (isProduction()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const idx = devAdmissionsStore.findIndex((a) => a._id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Admission application not found.' });
    }
    const updatedDev = {
      ...devAdmissionsStore[idx],
      status,
      ...(typeof interaction_date === 'string'
        ? { interaction_date: interaction_date.trim().slice(0, 150) }
        : {}),
      ...(typeof admin_remarks === 'string'
        ? { admin_remarks: admin_remarks.trim().slice(0, 400) }
        : {}),
    };
    devAdmissionsStore[idx] = updatedDev;

    const sheetSynced = await syncStatusUpdateToGoogleSheet(updatedDev);
    let deletedFromDb = false;
    if (wantsPurge && (sheetSynced || deleteFromDb === true)) {
      devAdmissionsStore.splice(idx, 1);
      deletedFromDb = true;
    }

    try {
      syncLocalCsvSpreadsheet(devAdmissionsStore);
    } catch (csvErr) {
      console.warn('[Admissions CSV] Failed to refresh local spreadsheet:', csvErr.message);
    }

    return res.json({
      success: true,
      deletedFromDb,
      sheetSynced,
      message: deletedFromDb
        ? `Application ${updatedDev.application_id} finalized as "${status}" and removed from storage.`
        : `Application ${updatedDev.application_id} updated to "${status}".`,
      application: updatedDev,
    });
  } catch (error) {
    console.error('Update admission error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update application status.' });
  }
});

// @route   DELETE /api/admissions/:id
// @desc    Delete an admission record from MongoDB to free storage space (Admin only)
// @access  Admin only
router.delete('/:id', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid application record ID.' });
      }
      const deleted = await Admission.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Admission application not found.' });
      }

      const allApps = await Admission.find({}).sort({ createdAt: -1 }).lean();
      try {
        syncLocalCsvSpreadsheet(allApps);
      } catch (csvErr) {
        console.warn('[Admissions CSV] Failed to refresh local spreadsheet:', csvErr.message);
      }

      return res.json({
        success: true,
        message: `Application ${deleted.application_id} deleted from MongoDB.`,
      });
    }

    if (isProduction()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const idx = devAdmissionsStore.findIndex((a) => a._id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Admission application not found.' });
    }
    const [removed] = devAdmissionsStore.splice(idx, 1);
    try {
      syncLocalCsvSpreadsheet(devAdmissionsStore);
    } catch (csvErr) {
      console.warn('[Admissions CSV] Failed to refresh local spreadsheet:', csvErr.message);
    }

    return res.json({
      success: true,
      message: `Application ${removed.application_id} deleted from storage.`,
    });
  } catch (error) {
    console.error('Delete admission error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete application.' });
  }
});

module.exports = router;
