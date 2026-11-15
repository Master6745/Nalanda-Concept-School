const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Result = require('../models/Result');
const Fee = require('../models/Fee');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const { getStatus } = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// Fallback student details
const defaultData = {
  results: {
    student_id: 'NCS-2026-4891',
    examination: 'Term 1 Conceptual Assessment 2026',
    subjects: [
      { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 96, grade: 'A1' },
      { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 94, grade: 'A1' },
      { name: 'English Language & Literature', max_marks: 100, obtained_marks: 89, grade: 'A2' },
      { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 91, grade: 'A1' },
      { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 92, grade: 'A1' },
      { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 98, grade: 'A1' },
    ],
    total_marks: 600,
    obtained_marks: 560,
    percentage: 93.33,
    overall_grade: 'A1 (Distinction)',
  },
  fees: {
    student_id: 'NCS-2026-4891',
    total_fee: 36000,
    paid_amount: 27000,
    pending_amount: 9000,
    due_date: '15 Nov 2026',
    status: 'Partially Paid',
  },
  payments: [
    {
      student_id: 'NCS-2026-4891',
      transaction_id: 'TXN-2026-89104',
      amount: 15000,
      payment_date: '10 Jul 2026',
      status: 'Success',
      method: 'Online UPI',
      term: 'Term 1 Composite Tuition & Hostel Boarding',
    },
    {
      student_id: 'NCS-2026-4891',
      transaction_id: 'TXN-2026-64219',
      amount: 12000,
      payment_date: '05 Sep 2026',
      status: 'Success',
      method: 'HDFC Payment Gateway',
      term: 'Term 2 Tuition, STEM Labs & Activities',
    },
  ],
  attendance: {
    student_id: 'NCS-2026-4891',
    date: 'Academic Session 2026–27',
    total_working_days: 120,
    days_present: 114,
    days_absent: 4,
    leave_days: 2,
    percentage: 95.0,
    status: 'Regular & Good Standing',
  },
};

// @route   GET /api/student/dashboard
// @desc    Get complete student academic, fee, and attendance package
router.get('/dashboard', protect, async (req, res) => {
  try {
    if (getStatus()) {
      const student = await Student.findOne({ user_id: req.user.id });
      if (!student) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }

      let results = await Result.find({ student_id: student.admission_number }).sort({ createdAt: -1 });
      if (!results || results.length === 0) {
        // Fallback or seed default exams for this specific student
        results = await Result.insertMany([
          {
            student_id: student.admission_number,
            examination: 'Term 1 Conceptual Assessment 2026',
            subjects: [
              { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 96, grade: 'A1' },
              { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 94, grade: 'A1' },
              { name: 'English Language & Literature', max_marks: 100, obtained_marks: 89, grade: 'A2' },
              { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 91, grade: 'A1' },
              { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 92, grade: 'A1' },
              { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 98, grade: 'A1' },
            ],
            total_marks: 600,
            obtained_marks: 560,
            percentage: 93.33,
            overall_grade: 'A1 (Distinction)',
          },
          {
            student_id: student.admission_number,
            examination: 'Periodic Assessment 1 (Unit Test)',
            subjects: [
              { name: 'Mathematics & Reasoning', max_marks: 50, obtained_marks: 48, grade: 'A1' },
              { name: 'General Science & Experimentation', max_marks: 50, obtained_marks: 47, grade: 'A1' },
              { name: 'English Comprehension & Grammar', max_marks: 50, obtained_marks: 45, grade: 'A1' },
              { name: 'Social Studies & Geography', max_marks: 50, obtained_marks: 46, grade: 'A1' },
              { name: 'Hindi Bhasha & Sahitya', max_marks: 50, obtained_marks: 44, grade: 'A2' },
              { name: 'Applied Coding & Scratch Labs', max_marks: 50, obtained_marks: 49, grade: 'A1' },
            ],
            total_marks: 300,
            obtained_marks: 279,
            percentage: 93.00,
            overall_grade: 'A1 (Distinction)',
          },
          {
            student_id: student.admission_number,
            examination: 'STEM Hands-on Practical & Lab Evaluation',
            subjects: [
              { name: 'Robotics Circuit Design & Assembly', max_marks: 50, obtained_marks: 49, grade: 'A1' },
              { name: 'Microscope & Biological Specimen Viva', max_marks: 50, obtained_marks: 46, grade: 'A1' },
              { name: 'Vedic Math Speed Arithmetic', max_marks: 50, obtained_marks: 48, grade: 'A1' },
              { name: 'Environmental Science Field Project', max_marks: 50, obtained_marks: 47, grade: 'A1' },
            ],
            total_marks: 200,
            obtained_marks: 190,
            percentage: 95.00,
            overall_grade: 'A1 (Outstanding)',
          },
        ]);
      }

      let fee = await Fee.findOne({ student_id: student.admission_number });
      if (!fee) {
        fee = await Fee.create({
          student_id: student.admission_number,
          total_fee: 36000,
          paid_amount: 0,
          pending_amount: 36000,
          due_date: '30 Nov 2026',
          status: 'Pending',
        });
      }

      const payments = await Payment.find({ student_id: student.admission_number });

      let attendance = await Attendance.findOne({ student_id: student.admission_number });
      if (!attendance) {
        attendance = await Attendance.create({
          student_id: student.admission_number,
          date: 'Academic Session 2026–27',
          total_working_days: 120,
          days_present: 115,
          days_absent: 5,
          leave_days: 0,
          percentage: 95.8,
          status: 'Regular & Good Standing',
        });
      }

      return res.json({
        success: true,
        data: {
          student,
          results,
          fees: fee,
          payments,
          attendance,
        },
      });
    }

    // In-memory fallback
    return res.json({
      success: true,
      data: {
        student: {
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
        results: defaultData.results,
        fees: defaultData.fees,
        payments: defaultData.payments,
        attendance: defaultData.attendance,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/student/profile
// @desc    Update student personal & parent details
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, dob, father_name, father_occupation, mother_name, mother_occupation, contact_phone, email, address } = req.body;

    if (getStatus()) {
      let student = await Student.findOne({ user_id: req.user.id });
      if (!student) {
        return res.status(404).json({ success: false, message: 'Student record not found.' });
      }

      if (name && name.trim()) student.name = name.trim();
      if (dob && dob.trim()) student.dob = dob.trim();
      if (address && address.trim()) student.address = address.trim();

      if (!student.parent_details) student.parent_details = {};
      if (father_name !== undefined) student.parent_details.father_name = father_name.trim();
      if (father_occupation !== undefined) student.parent_details.father_occupation = father_occupation.trim();
      if (mother_name !== undefined) student.parent_details.mother_name = mother_name.trim();
      if (mother_occupation !== undefined) student.parent_details.mother_occupation = mother_occupation.trim();
      if (contact_phone !== undefined) student.parent_details.contact_phone = contact_phone.trim();
      if (email !== undefined) student.parent_details.email = email.trim();

      await student.save();

      return res.json({
        success: true,
        message: 'Personal details updated successfully!',
        student,
      });
    }

    // Local fallback
    return res.json({
      success: true,
      message: 'Personal details updated successfully (local mode)!',
      student: req.body,
    });
  } catch (error) {
    console.error('Update student profile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/student/photo
// @desc    Upload / change student profile photo (strictly limited to 100KB)
router.post('/photo', protect, async (req, res) => {
  try {
    const { photo } = req.body;
    if (!photo || typeof photo !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid image data or URL is required.' });
    }

    // Strict 100 KB size limit (100 * 1024 bytes)
    const sizeInBytes = Buffer.byteLength(photo, 'utf8');
    if (sizeInBytes > 100 * 1024) {
      return res.status(400).json({
        success: false,
        message: `Image size exceeds the maximum limit of 100 KB (received ${(sizeInBytes / 1024).toFixed(1)} KB). Please choose an image under 100 KB.`,
      });
    }

    if (getStatus()) {
      let student = await Student.findOne({ user_id: req.user.id });
      if (!student) {
        return res.status(404).json({ success: false, message: 'Student record not found.' });
      }

      student.profile_photo = photo;
      await student.save();

      return res.json({
        success: true,
        message: 'Profile photo updated successfully!',
        profile_photo: student.profile_photo,
      });
    }

    // Local fallback
    return res.json({
      success: true,
      message: 'Profile photo updated successfully (local mode)!',
      profile_photo: photo,
    });
  } catch (error) {
    console.error('Update student photo error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
