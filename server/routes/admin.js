const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Student = require('../models/Student');
const Result = require('../models/Result');
const Fee = require('../models/Fee');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const Teacher = require('../models/Teacher');
const DailyAttendance = require('../models/DailyAttendance');
const Leave = require('../models/Leave');
const { getStatus } = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// Middleware: Staff (Admin or Teacher)
const requireStaffOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'teacher')) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Administrative/Teacher privileges required.' });
};
const requireAdmin = requireStaffOrAdmin;

// Middleware: Strict Admin only (Teachers cannot access)
const requireStrictAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Administrator privileges required.' });
};

// Middleware: Strict Teacher only (Admins cannot access subject mark publishing)
const requireTeacherOnly = (req, res, next) => {
  if (req.user && req.user.role === 'teacher') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Only teacher accounts can publish subject marks.' });
};

// Grading helper calculation functions
function calculateSubjectGrade(obtained, max) {
  if (!max || max <= 0) return 'N/A';
  const pct = (obtained / max) * 100;
  if (pct >= 91) return 'A1';
  if (pct >= 81) return 'A2';
  if (pct >= 71) return 'B1';
  if (pct >= 61) return 'B2';
  if (pct >= 51) return 'C1';
  if (pct >= 41) return 'C2';
  if (pct >= 33) return 'D';
  return 'E';
}

function calculateOverallGrade(percentage) {
  if (percentage >= 90) return 'A1 (Distinction)';
  if (percentage >= 80) return 'A2 (Very Good)';
  if (percentage >= 70) return 'B1 (Good)';
  if (percentage >= 60) return 'B2 (Satisfactory)';
  if (percentage >= 50) return 'C1 (Average)';
  if (percentage >= 40) return 'C2 (Pass)';
  if (percentage >= 33) return 'D (Pass)';
  return 'E (Needs Improvement)';
}

// @route   GET /api/admin/stats
// @desc    Get system overview KPIs and counts
router.get('/stats', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const isTeacher = req.user && req.user.role === 'teacher';

    if (getStatus()) {
      const studentCount = await Student.countDocuments();
      const teacherCount = isTeacher ? 0 : await Teacher.countDocuments();

      // If teacher is logged in, hide financial fee ledger and payments completely
      if (isTeacher) {
        return res.json({
          success: true,
          isTeacher: true,
          stats: {
            totalStudents: studentCount,
            totalTeachers: 0,
            totalFeeExpected: 0,
            totalFeeCollected: 0,
            totalFeePending: 0,
            recentPayments: [],
          },
        });
      }

      // For Admin, include complete financial and institutional metrics
      const fees = await Fee.find({});
      const payments = await Payment.find({}).sort({ createdAt: -1 }).limit(5);

      const totalFeeExpected = fees.reduce((acc, f) => acc + (f.total_fee || 0), 0);
      const totalFeeCollected = fees.reduce((acc, f) => acc + (f.paid_amount || 0), 0);
      const totalFeePending = fees.reduce((acc, f) => acc + (f.pending_amount || 0), 0);

      return res.json({
        success: true,
        isTeacher: false,
        stats: {
          totalStudents: studentCount,
          totalTeachers: teacherCount,
          totalFeeExpected,
          totalFeeCollected,
          totalFeePending,
          recentPayments: payments,
        },
      });
    }

    // In-memory fallback stats
    return res.json({
      success: true,
      stats: {
        totalStudents: 1,
        totalTeachers: 0,
        totalFeeExpected: 36000,
        totalFeeCollected: 27000,
        totalFeePending: 9000,
        recentPayments: [
          {
            transaction_id: 'TXN-2026-89104',
            student_id: 'NCS-2026-4891',
            amount: 15000,
            payment_date: '10 Jul 2026',
            status: 'Success',
            method: 'Online UPI',
          },
          {
            transaction_id: 'TXN-2026-64219',
            student_id: 'NCS-2026-4891',
            amount: 12000,
            payment_date: '05 Sep 2026',
            status: 'Success',
            method: 'HDFC Payment Gateway',
          },
        ],
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   GET /api/admin/students
// @desc    Get all students list with their fee & attendance status
router.get('/students', protect, requireAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      const students = await Student.find({}).lean();
      const enrichedStudents = await Promise.all(students.map(async (s) => {
        const fee = await Fee.findOne({ student_id: s.admission_number });
        const attendance = await Attendance.findOne({ student_id: s.admission_number });
        const result = await Result.findOne({ student_id: s.admission_number });
        return {
          ...s,
          feeStatus: fee ? fee.status : 'Pending',
          pendingAmount: fee ? fee.pending_amount : 0,
          attendancePercent: attendance ? attendance.percentage : 0,
          percentage: result ? result.percentage : 'N/A',
          resultDetails: result ? {
            examination: result.examination || 'Term 1 Conceptual Assessment 2026',
            subjects: result.subjects || [],
            total_marks: result.total_marks || 600,
            obtained_marks: result.obtained_marks || 542,
            percentage: result.percentage || 90.33,
            overall_grade: result.overall_grade || 'A1 (Distinction)',
          } : null,
        };
      }));

      return res.json({ success: true, students: enrichedStudents });
    }

    // Fallback
    return res.json({
      success: true,
      students: [
        {
          admission_number: 'NCS-2026-4891',
          name: 'Aarav Sharma',
          class: 'Grade 5',
          section: 'Section A (Aryabhata Wing)',
          roll_number: 12,
          dob: '14 Aug 2015',
          parent_details: {
            father_name: 'Sri Ramesh Sharma',
            contact_phone: '+91 94310 98765',
            email: 'ramesh.sharma@example.com',
          },
          feeStatus: 'Partially Paid',
          pendingAmount: 9000,
          attendancePercent: 95.0,
          percentage: 93.33,
          resultDetails: {
            examination: 'Term 1 Conceptual Assessment 2026',
            subjects: [
              { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 92, grade: 'A1' },
              { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 90, grade: 'A1' },
              { name: 'English Language & Literature', max_marks: 100, obtained_marks: 86, grade: 'A2' },
              { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 88, grade: 'A2' },
              { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 91, grade: 'A1' },
              { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 95, grade: 'A1' },
            ],
            total_marks: 600,
            obtained_marks: 542,
            percentage: 90.33,
            overall_grade: 'A1 (Distinction)',
          },
        },
      ],
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   POST /api/admin/students
// @desc    Register a new student into database
router.post('/students', protect, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      admission_number,
      class: studentClass,
      section,
      roll_number,
      dob,
      father_name,
      contact_phone,
      email,
      address,
      total_fee,
    } = req.body;

    if (!name || !admission_number || !studentClass) {
      return res.status(400).json({ success: false, message: 'Name, admission number, and class are required.' });
    }

    const cleanAdm = admission_number.trim().toUpperCase();

    if (getStatus()) {
      // Check existing
      const existing = await Student.findOne({ admission_number: cleanAdm });
      if (existing) {
        return res.status(400).json({ success: false, message: `Student with Admission No ${cleanAdm} already exists!` });
      }

      // 1. Create User account
      const username = cleanAdm.toLowerCase();
      const rawPassword = req.body.password && req.body.password.trim() ? req.body.password.trim() : 'student123';
      const defaultPasswordHash = await bcrypt.hash(rawPassword, 10);
      const user = await User.create({
        username,
        password_hash: defaultPasswordHash,
        role: 'student',
      });

      // 2. Create Student Record
      const newStudent = await Student.create({
        user_id: user._id,
        admission_number: cleanAdm,
        name,
        class: studentClass,
        section: section || 'Section A',
        roll_number: Number(roll_number) || 1,
        dob: dob || '01 Jan 2015',
        parent_details: {
          father_name: father_name || 'Guardian',
          contact_phone: contact_phone || '+91 94310 00000',
          email: email || `${cleanAdm.toLowerCase()}@nalandaschool.edu`,
        },
        address: address || 'Nalanda Campus Residential Wing, Rajgir, Bihar',
        profile_photo: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80',
      });

      // 3. Initialize Fee Record
      const feeAmount = Number(total_fee) || 36000;
      await Fee.create({
        student_id: cleanAdm,
        total_fee: feeAmount,
        paid_amount: 0,
        pending_amount: feeAmount,
        due_date: '30 Nov 2026',
        status: 'Pending',
      });

      // 4. Initialize Attendance Record
      await Attendance.create({
        student_id: cleanAdm,
        date: 'Academic Session 2026–27',
        total_working_days: 120,
        days_present: 118,
        days_absent: 2,
        leave_days: 0,
        percentage: 98.3,
        status: 'Regular & Good Standing',
      });

      // 5. Initialize Academic Result Record
      await Result.create({
        student_id: cleanAdm,
        examination: 'Term 1 Conceptual Assessment 2026',
        subjects: [
          { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 92, grade: 'A1' },
          { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 90, grade: 'A1' },
          { name: 'English Language & Literature', max_marks: 100, obtained_marks: 86, grade: 'A2' },
          { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 88, grade: 'A2' },
          { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 91, grade: 'A1' },
          { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 95, grade: 'A1' },
        ],
        total_marks: 600,
        obtained_marks: 542,
        percentage: 90.33,
        overall_grade: 'A1 (Distinction)',
      });

      return res.status(201).json({
        success: true,
        message: `Student ${name} (${cleanAdm}) registered successfully! User login: ${cleanAdm} or ${username} / pass: ${rawPassword}`,
        student: newStudent,
      });
    }

    // In-memory response
    return res.status(201).json({
      success: true,
      message: `Student ${name} registered in local view mode!`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   POST /api/admin/payments
// @desc    Record a fee payment for a student (Super Admin Only)
router.post('/payments', protect, requireStrictAdmin, async (req, res) => {
  try {
    const { student_id, amount, method, term } = req.body;
    if (!student_id || !amount) {
      return res.status(400).json({ success: false, message: 'Student ID and amount are required.' });
    }

    const payAmount = Number(amount);
    const txnId = `TXN-2026-${Math.floor(10000 + Math.random() * 90000)}`;

    if (getStatus()) {
      // 1. Create Payment record
      const payment = await Payment.create({
        student_id: student_id.toUpperCase(),
        transaction_id: txnId,
        amount: payAmount,
        payment_date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        status: 'Success',
        method: method || 'Campus Cash / UPI',
        term: term || 'Tuition & Development Fee',
      });

      // 2. Update Fee record
      const fee = await Fee.findOne({ student_id: student_id.toUpperCase() });
      if (fee) {
        fee.paid_amount = (fee.paid_amount || 0) + payAmount;
        fee.pending_amount = Math.max(0, fee.total_fee - fee.paid_amount);
        fee.status = fee.pending_amount === 0 ? 'Paid' : 'Partially Paid';
        await fee.save();
      }

      return res.json({
        success: true,
        message: `Payment of ₹ ${payAmount.toLocaleString('en-IN')} recorded successfully for ${student_id}!`,
        payment,
      });
    }

    return res.json({
      success: true,
      message: `Payment recorded locally (Txn ID: ${txnId})`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   DELETE /api/admin/students/:admissionNumber
// @desc    Permanently remove a student & their records from database (Super Admin Only)
router.delete('/students/:admissionNumber', protect, requireStrictAdmin, async (req, res) => {
  try {
    const admissionNo = req.params.admissionNumber.trim().toUpperCase();

    if (getStatus()) {
      const student = await Student.findOne({ admission_number: admissionNo });
      if (!student) {
        return res.status(404).json({ success: false, message: `Student with Admission No ${admissionNo} not found.` });
      }

      // 1. Delete linked User login account
      if (student.user_id) {
        await User.findByIdAndDelete(student.user_id);
      }

      // 2. Delete Student profile
      await Student.findByIdAndDelete(student._id);

      // 3. Delete Fee, Payment, Result, Attendance
      await Fee.deleteMany({ student_id: admissionNo });
      await Payment.deleteMany({ student_id: admissionNo });
      await Result.deleteMany({ student_id: admissionNo });
      await Attendance.deleteMany({ student_id: admissionNo });

      return res.json({
        success: true,
        message: `Student ${student.name} (${admissionNo}) and all associated portal records have been permanently removed.`,
      });
    }

    return res.json({
      success: true,
      message: `Student ${admissionNo} removed from local session.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================
// TEACHER DIRECTORY ROUTES (Super Admin Only)
// ==============================================

// @route   GET /api/admin/teachers
// @desc    Get all faculty members
router.get('/teachers', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      const teachers = await Teacher.find({}).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, teachers });
    }
    return res.json({ success: true, teachers: [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   POST /api/admin/teachers
// @desc    Register a new teacher / faculty member
router.post('/teachers', protect, requireStrictAdmin, async (req, res) => {
  try {
    const { name, teacher_id, subject, designation, assigned_class, contact_phone, email, password } = req.body;

    if (!name || !teacher_id || !subject || !email) {
      return res.status(400).json({ success: false, message: 'Name, Teacher ID, Subject, and Email are required.' });
    }

    const cleanTchId = teacher_id.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (getStatus()) {
      // Check existing
      const existingId = await Teacher.findOne({ teacher_id: cleanTchId });
      if (existingId) {
        return res.status(400).json({ success: false, message: `Teacher with ID ${cleanTchId} already exists!` });
      }

      const existingUser = await User.findOne({ username: cleanEmail });
      if (existingUser) {
        return res.status(400).json({ success: false, message: `Account with email ${cleanEmail} already exists!` });
      }

      // 1. Create User login account with role 'teacher'
      const rawPassword = password && password.trim() ? password.trim() : 'teacher123';
      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const user = await User.create({
        username: cleanEmail,
        password_hash: passwordHash,
        role: 'teacher',
      });

      // 2. Create Teacher Profile
      const teacher = await Teacher.create({
        user_id: user._id,
        teacher_id: cleanTchId,
        name: name.trim(),
        subject: subject.trim(),
        designation: designation ? designation.trim() : 'Faculty Member',
        assigned_class: assigned_class ? assigned_class.trim() : 'General Faculty',
        contact_phone: contact_phone ? contact_phone.trim() : '+91 94310 00000',
        email: cleanEmail,
      });

      return res.status(201).json({
        success: true,
        message: `Teacher ${name} (${cleanTchId}) registered successfully! Login email: ${cleanEmail} (or ID: ${cleanTchId}) / pass: ${rawPassword}`,
        teacher,
      });
    }

    return res.status(201).json({
      success: true,
      message: `Teacher ${name} added in local view mode!`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   DELETE /api/admin/teachers/:teacherId
// @desc    Permanently delete a teacher & their portal login
router.delete('/teachers/:teacherId', protect, requireStrictAdmin, async (req, res) => {
  try {
    const teacherId = req.params.teacherId.trim().toUpperCase();

    if (getStatus()) {
      const teacher = await Teacher.findOne({ teacher_id: teacherId });
      if (!teacher) {
        return res.status(404).json({ success: false, message: `Teacher with ID ${teacherId} not found.` });
      }

      // Delete linked user login
      if (teacher.user_id) {
        await User.findByIdAndDelete(teacher.user_id);
      }

      // Delete teacher profile
      await Teacher.findByIdAndDelete(teacher._id);

      return res.json({
        success: true,
        message: `Faculty member ${teacher.name} (${teacherId}) and their login access have been removed.`,
      });
    }

    return res.json({ success: true, message: `Teacher ${teacherId} removed from local session.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================
// DAILY ATTENDANCE RECORDING (Teacher & Admin)
// ==============================================

// @route   POST /api/admin/attendance/daily
// @desc    Submit daily student attendance for a class
router.post('/attendance/daily', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { class: studentClass, date, records } = req.body;

    if (!studentClass || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: 'Class, date, and attendance records are required.' });
    }

    if (getStatus()) {
      // 1. Check if attendance has already been recorded for this class & date
      const existingDoc = await DailyAttendance.findOne({ date, class: studentClass });
      if (existingDoc) {
        return res.status(400).json({
          success: false,
          isClosed: true,
          message: `Attendance for ${studentClass} on ${date} has already been recorded and submitted by ${existingDoc.marked_by}. This register is closed for today and will reopen tomorrow.`,
          attendance: existingDoc,
        });
      }

      const presentCount = records.filter(r => r.status === 'Present').length;
      const absentCount = records.filter(r => r.status === 'Absent').length;

      // 2. Create daily attendance record (Only Present & Absent; Leave removed)
      const attendanceDoc = await DailyAttendance.create({
        date,
        class: studentClass,
        marked_by: req.user.username || 'Faculty',
        records: records.map(r => ({
          student_id: r.student_id,
          name: r.name,
          roll_number: r.roll_number,
          status: r.status === 'Absent' ? 'Absent' : 'Present',
          remarks: r.remarks || '',
        })),
        total_students: records.length,
        present_count: presentCount,
        absent_count: absentCount,
        leave_count: 0,
      });

      // 3. Update student session attendance percentages
      for (const rec of records) {
        const studentAdm = rec.student_id.toUpperCase();
        const att = await Attendance.findOne({ student_id: studentAdm });
        if (att) {
          att.total_working_days = (att.total_working_days || 120) + 1;
          if (rec.status === 'Present') {
            att.days_present = (att.days_present || 118) + 1;
          } else {
            att.days_absent = (att.days_absent || 2) + 1;
          }
          att.percentage = Number(((att.days_present / att.total_working_days) * 100).toFixed(1));
          await att.save();
        }
      }

      return res.json({
        success: true,
        message: `Attendance for ${studentClass} on ${date} saved successfully! (${presentCount} Present, ${absentCount} Absent). The register is now closed for today and will reopen next day.`,
        isClosed: true,
        attendance: attendanceDoc,
      });
    }

    return res.json({
      success: true,
      message: `Attendance for ${studentClass} on ${date} recorded locally.`,
      isClosed: true,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   GET /api/admin/attendance/daily
// @desc    Get daily attendance for a specific class and date
router.get('/attendance/daily', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { class: studentClass, date } = req.query;
    if (!studentClass || !date) {
      return res.status(400).json({ success: false, message: 'Class and date query parameters are required.' });
    }

    if (getStatus()) {
      const doc = await DailyAttendance.findOne({ class: studentClass, date });
      return res.json({
        success: true,
        isClosed: !!doc,
        submitted: !!doc,
        attendance: doc,
      });
    }

    return res.json({ success: true, isClosed: false, submitted: false, attendance: null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================
// TEACHER LEAVE APPLICATION MANAGEMENT
// ==============================================

// @route   POST /api/admin/leaves
// @desc    Teacher submits leave application
router.post('/leaves', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { leave_type, start_date, end_date, days_count, reason, substitute_teacher } = req.body;

    if (!leave_type || !start_date || !end_date || !days_count || !reason) {
      return res.status(400).json({ success: false, message: 'All leave application fields are required.' });
    }

    if (getStatus()) {
      // Find teacher profile if role is teacher
      let teacherName = req.user.username;
      let teacherId = req.user.username;
      const teacher = await Teacher.findOne({ user_id: req.user.id });
      if (teacher) {
        teacherName = teacher.name;
        teacherId = teacher.teacher_id;
      }

      const leave = await Leave.create({
        teacher_id: teacherId,
        teacher_name: teacherName,
        leave_type,
        start_date,
        end_date,
        days_count: Number(days_count),
        reason: reason.trim(),
        substitute_teacher: substitute_teacher ? substitute_teacher.trim() : 'Handled internally',
        status: 'Pending',
        applied_date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      });

      return res.status(201).json({
        success: true,
        message: `Leave application for ${days_count} day(s) submitted successfully! Status: Pending Approval.`,
        leave,
      });
    }

    return res.status(201).json({
      success: true,
      message: `Leave application submitted locally for ${days_count} day(s).`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   GET /api/admin/leaves
// @desc    Get leaves (filtered by teacher if teacher, all if admin)
router.get('/leaves', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      let query = {};
      if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user.id });
        if (teacher) {
          query = { teacher_id: teacher.teacher_id };
        } else {
          query = { teacher_id: req.user.username };
        }
      }

      const leaves = await Leave.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, leaves });
    }

    return res.json({ success: true, leaves: [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   PATCH /api/admin/leaves/:leaveId
// @desc    Approve or reject leave (Super Admin Only)
router.patch('/leaves/:leaveId', protect, requireStrictAdmin, async (req, res) => {
  try {
    const { status, admin_remarks } = req.body;
    if (!status || !['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status (Approved or Rejected) is required.' });
    }

    if (getStatus()) {
      const leave = await Leave.findByIdAndUpdate(
        req.params.leaveId,
        { status, admin_remarks: admin_remarks || '' },
        { new: true }
      );
      if (!leave) {
        return res.status(404).json({ success: false, message: 'Leave record not found.' });
      }
      return res.json({
        success: true,
        message: `Leave application has been marked as ${status}.`,
        leave,
      });
    }

    return res.json({ success: true, message: `Leave status updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   GET /api/admin/results/class-subject
// @desc    Fetch class roster and existing marks for a specific subject and examination
// @access  Teacher only
router.get('/results/class-subject', protect, requireTeacherOnly, async (req, res) => {
  try {
    const { classGrade, subjectName, examination } = req.query;
    if (!classGrade) {
      return res.status(400).json({ success: false, message: 'Class/Grade is required.' });
    }

    if (getStatus()) {
      const classRegex = new RegExp(`^${classGrade.trim()}`, 'i');
      const students = await Student.find({ class: classRegex }).sort({ roll_number: 1, name: 1 }).lean();

      const rosterWithMarks = await Promise.all(students.map(async (st) => {
        let existingObtained = null;
        let existingMax = 100;
        let existingGrade = null;

        if (examination && subjectName) {
          const result = await Result.findOne({
            student_id: st.admission_number,
            examination: examination.trim(),
          });

          if (result && Array.isArray(result.subjects)) {
            const matchSub = result.subjects.find(
              (s) => s.name && s.name.trim().toLowerCase() === subjectName.trim().toLowerCase()
            );
            if (matchSub) {
              existingObtained = matchSub.obtained_marks;
              existingMax = matchSub.max_marks || 100;
              existingGrade = matchSub.grade;
            }
          }
        }

        return {
          student_id: st.admission_number,
          admission_number: st.admission_number,
          name: st.name,
          class: st.class,
          section: st.section,
          roll_number: st.roll_number,
          obtained_marks: existingObtained,
          max_marks: existingMax,
          grade: existingGrade,
        };
      }));

      return res.json({
        success: true,
        count: rosterWithMarks.length,
        students: rosterWithMarks,
      });
    }

    return res.json({ success: true, count: 0, students: [] });
  } catch (err) {
    console.error('Error fetching class-subject results:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   POST /api/admin/results/publish-subject
// @desc    Batch publish subject marks for all students in a class
// @access  Teacher only
router.post('/results/publish-subject', protect, requireTeacherOnly, async (req, res) => {
  try {
    const { examination, subjectName, maxMarks, classGrade, marksData } = req.body;

    if (!examination || !examination.trim()) {
      return res.status(400).json({ success: false, message: 'Examination name is required.' });
    }
    if (!subjectName || !subjectName.trim()) {
      return res.status(400).json({ success: false, message: 'Subject name is required.' });
    }
    const parsedMax = Number(maxMarks);
    if (isNaN(parsedMax) || parsedMax <= 0) {
      return res.status(400).json({ success: false, message: 'Valid maximum marks greater than 0 is required.' });
    }
    if (!Array.isArray(marksData) || marksData.length === 0) {
      return res.status(400).json({ success: false, message: 'No marks data provided for publishing.' });
    }

    const cleanExam = examination.trim();
    const cleanSub = subjectName.trim();
    let updatedCount = 0;

    if (getStatus()) {
      for (const entry of marksData) {
        const { admission_number, obtained_marks } = entry;
        if (!admission_number) continue;

        // Skip if obtained_marks is null, undefined or empty string
        if (obtained_marks === null || obtained_marks === undefined || obtained_marks === '') {
          continue;
        }

        const numericObtained = Number(obtained_marks);
        if (isNaN(numericObtained) || numericObtained < 0 || numericObtained > parsedMax) {
          continue;
        }

        const subGrade = calculateSubjectGrade(numericObtained, parsedMax);

        let result = await Result.findOne({
          student_id: admission_number,
          examination: cleanExam,
        });

        if (result) {
          // If subject already exists in result, update it; otherwise append
          const existingIndex = result.subjects.findIndex(
            (s) => s.name && s.name.trim().toLowerCase() === cleanSub.toLowerCase()
          );

          if (existingIndex >= 0) {
            result.subjects[existingIndex].obtained_marks = numericObtained;
            result.subjects[existingIndex].max_marks = parsedMax;
            result.subjects[existingIndex].grade = subGrade;
          } else {
            result.subjects.push({
              name: cleanSub,
              max_marks: parsedMax,
              obtained_marks: numericObtained,
              grade: subGrade,
            });
          }

          // Recalculate totals
          result.total_marks = result.subjects.reduce((sum, s) => sum + (Number(s.max_marks) || 0), 0);
          result.obtained_marks = result.subjects.reduce((sum, s) => sum + (Number(s.obtained_marks) || 0), 0);
          result.percentage = result.total_marks > 0
            ? Math.round((result.obtained_marks / result.total_marks) * 10000) / 100
            : 0;
          result.overall_grade = calculateOverallGrade(result.percentage);

          await result.save();
          updatedCount++;
        } else {
          // Create new Result record for this student and exam
          const percentage = Math.round((numericObtained / parsedMax) * 10000) / 100;
          const overallGrade = calculateOverallGrade(percentage);

          await Result.create({
            student_id: admission_number,
            examination: cleanExam,
            subjects: [
              {
                name: cleanSub,
                max_marks: parsedMax,
                obtained_marks: numericObtained,
                grade: subGrade,
              },
            ],
            total_marks: parsedMax,
            obtained_marks: numericObtained,
            percentage,
            overall_grade: overallGrade,
          });
          updatedCount++;
        }
      }

      return res.json({
        success: true,
        message: `Successfully published ${cleanSub} marks for ${updatedCount} students in ${cleanExam}!`,
        updatedCount,
      });
    }

    return res.json({
      success: true,
      message: `Local Mode: Recorded marks for ${marksData.length} students.`,
      updatedCount: marksData.length,
    });
  } catch (err) {
    console.error('Error publishing subject marks:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
