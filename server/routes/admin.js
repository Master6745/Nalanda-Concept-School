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
const { isProduction } = require('../config/env');
const {
  protect,
  requireStaffOrAdmin,
  requireStrictAdmin,
  requireTeacherOnly,
} = require('../middleware/authMiddleware');
const {
  escapeRegex,
  isNonEmptyString,
  isValidEmail,
  isValidObjectId,
  isPositiveFiniteNumber,
} = require('../utils/validation');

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

function unavailableInProd(res) {
  return res.status(503).json({
    success: false,
    message: 'Database is currently unavailable.',
  });
}

// @route   GET /api/admin/stats
// @desc    Get system overview KPIs and counts
router.get('/stats', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const isTeacher = req.user.role === 'teacher';

    if (getStatus()) {
      const studentCount = await Student.countDocuments();
      const teacherCount = isTeacher ? 0 : await Teacher.countDocuments();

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

    if (isProduction()) return unavailableInProd(res);

    return res.json({
      success: true,
      isTeacher,
      stats: {
        totalStudents: 1,
        totalTeachers: 0,
        totalFeeExpected: isTeacher ? 0 : 36000,
        totalFeeCollected: isTeacher ? 0 : 27000,
        totalFeePending: isTeacher ? 0 : 9000,
        recentPayments: isTeacher
          ? []
          : [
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
    console.error('Admin stats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard stats.' });
  }
});

// @route   GET /api/admin/students
// @desc    Get all students list with their fee & attendance status
router.get('/students', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const isTeacher = req.user.role === 'teacher';

    if (getStatus()) {
      const students = await Student.find({}).lean();
      const enrichedStudents = await Promise.all(
        students.map(async (s) => {
          const [fee, attendance, result] = await Promise.all([
            isTeacher ? null : Fee.findOne({ student_id: s.admission_number }).lean(),
            Attendance.findOne({ student_id: s.admission_number }).lean(),
            Result.findOne({ student_id: s.admission_number }).lean(),
          ]);
          return {
            ...s,
            feeStatus: isTeacher ? undefined : fee ? fee.status : 'Pending',
            pendingAmount: isTeacher ? undefined : fee ? fee.pending_amount : 0,
            attendancePercent: attendance ? attendance.percentage : 0,
            percentage: result ? result.percentage : 'N/A',
            resultDetails: result
              ? {
                  examination: result.examination || 'Term 1 Conceptual Assessment 2026',
                  subjects: result.subjects || [],
                  total_marks: result.total_marks || 600,
                  obtained_marks: result.obtained_marks || 542,
                  percentage: result.percentage || 90.33,
                  overall_grade: result.overall_grade || 'A1 (Distinction)',
                }
              : null,
          };
        })
      );

      return res.json({ success: true, students: enrichedStudents });
    }

    if (isProduction()) return unavailableInProd(res);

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
          feeStatus: isTeacher ? undefined : 'Partially Paid',
          pendingAmount: isTeacher ? undefined : 9000,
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
    console.error('List students error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load students directory.' });
  }
});

// @route   POST /api/admin/students
// @desc    Register a new student into database (Strict Admin Only)
router.post('/students', protect, requireStrictAdmin, async (req, res) => {
  try {
    const {
      name,
      admission_number,
      class: studentClass,
      section,
      boarding_type,
      roll_number,
      dob,
      father_name,
      contact_phone,
      email,
      address,
      total_fee,
      password,
    } = req.body || {};

    if (
      !isNonEmptyString(name, 120) ||
      !isNonEmptyString(admission_number, 50) ||
      !isNonEmptyString(studentClass, 40)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, admission number, and class are required.',
      });
    }

    if (email && !isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid parent email address.' });
    }

    const rawPassword = typeof password === 'string' && password.trim() ? password.trim() : 'student123';
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Student password must be between 6 and 128 characters.',
      });
    }

    const feeAmount =
      total_fee !== undefined && total_fee !== '' ? Number(total_fee) : 36000;
    if (!Number.isFinite(feeAmount) || feeAmount < 0 || feeAmount > 10000000) {
      return res.status(400).json({ success: false, message: 'Invalid total fee amount.' });
    }

    const cleanAdm = admission_number.trim().toUpperCase();

    if (getStatus()) {
      const existing = await Student.findOne({ admission_number: cleanAdm });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: `Student with Admission No ${cleanAdm} already exists!`,
        });
      }

      const username = cleanAdm.toLowerCase();
      const defaultPasswordHash = await bcrypt.hash(rawPassword, 10);
      const user = await User.create({
        username,
        password_hash: defaultPasswordHash,
        role: 'student',
        ...(isValidEmail(email) ? { email: email.trim().toLowerCase() } : {}),
      });

      const newStudent = await Student.create({
        user_id: user._id,
        admission_number: cleanAdm,
        name: name.trim(),
        class: studentClass.trim(),
        section: isNonEmptyString(section, 80) ? section.trim() : 'Section A',
        boarding_type: boarding_type === 'Hosteller' ? 'Hosteller' : 'Day Scholar',
        roll_number: Number(roll_number) || 1,
        dob: isNonEmptyString(dob, 40) ? dob.trim() : '01 Jan 2015',
        parent_details: {
          father_name: isNonEmptyString(father_name, 120) ? father_name.trim() : 'Guardian',
          contact_phone: isNonEmptyString(contact_phone, 30)
            ? contact_phone.trim()
            : '+91 94310 00000',
          email: isValidEmail(email)
            ? email.trim().toLowerCase()
            : `${cleanAdm.toLowerCase()}@nalandaschool.edu`,
        },
        address: isNonEmptyString(address, 400)
          ? address.trim()
          : 'Nalanda Campus Residential Wing, Rajgir, Bihar',
        profile_photo:
          typeof req.body.profile_photo === 'string' &&
          req.body.profile_photo.startsWith('data:image/') &&
          req.body.profile_photo.length <= 220000
            ? req.body.profile_photo
            : 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80',
      });

      await Fee.create({
        student_id: cleanAdm,
        total_fee: feeAmount,
        paid_amount: 0,
        pending_amount: feeAmount,
        due_date: '30 Nov 2026',
        status: feeAmount === 0 ? 'Paid' : 'Pending',
      });

      return res.status(201).json({
        success: true,
        message: `Student ${name.trim()} (${cleanAdm}) registered successfully! Login ID: ${cleanAdm}`,
        student: newStudent,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.status(201).json({
      success: true,
      message: `Student ${name.trim()} registered in local view mode!`,
    });
  } catch (err) {
    console.error('Create student error:', err);
    return res.status(500).json({ success: false, message: 'Failed to register student.' });
  }
});

// @route   POST /api/admin/payments
// @desc    Record a fee payment for a student (Super Admin Only)
router.post('/payments', protect, requireStrictAdmin, async (req, res) => {
  try {
    const { student_id, amount, method, term, transaction_id } = req.body || {};
    if (!isNonEmptyString(student_id, 50) || !isPositiveFiniteNumber(amount, 10000000)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Student Admission Number and positive payment amount are required.',
      });
    }

    const cleanStudentId = student_id.trim().toUpperCase();
    const payAmount = Number(amount);
    const txnId = isNonEmptyString(transaction_id, 80) ? transaction_id.trim() : '-';

    if (getStatus()) {
      const studentExists = await Student.findOne({ admission_number: cleanStudentId });
      if (!studentExists) {
        return res.status(404).json({
          success: false,
          message: `Student with Admission No ${cleanStudentId} not found.`,
        });
      }

      const payment = await Payment.create({
        student_id: cleanStudentId,
        transaction_id: txnId,
        amount: payAmount,
        payment_date: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        status: 'Success',
        method: isNonEmptyString(method, 80) ? method.trim() : 'Campus Cash / UPI',
        term: isNonEmptyString(term, 150) ? term.trim() : 'Tuition & Development Fee',
      });

      const fee = await Fee.findOne({ student_id: cleanStudentId });
      if (fee) {
        fee.paid_amount = (fee.paid_amount || 0) + payAmount;
        fee.pending_amount = Math.max(0, fee.total_fee - fee.paid_amount);
        fee.status = fee.pending_amount === 0 ? 'Paid' : 'Partially Paid';
        await fee.save();
      }

      return res.json({
        success: true,
        message: `Payment of ₹ ${payAmount.toLocaleString('en-IN')} recorded successfully for ${cleanStudentId}!`,
        payment,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({
      success: true,
      message: `Payment recorded locally (Txn ID: ${txnId})`,
    });
  } catch (err) {
    console.error('Record payment error:', err);
    return res.status(500).json({ success: false, message: 'Failed to record payment.' });
  }
});

// @route   DELETE /api/admin/students/:admissionNumber
// @desc    Permanently remove a student & their records from database (Super Admin Only)
router.put('/students/:admissionNumber', protect, requireStrictAdmin, async (req, res) => {
  try {
    const cleanAdm = req.params.admissionNumber.trim().toUpperCase();
    if (!cleanAdm) {
      return res.status(400).json({ success: false, message: 'Admission number is required.' });
    }
    if (!getStatus()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const student = await Student.findOne({ admission_number: cleanAdm });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student with Admission No ${cleanAdm} not found.`,
      });
    }

    const {
      name,
      class: studentClass,
      section,
      boarding_type,
      roll_number,
      dob,
      father_name,
      contact_phone,
      email,
    } = req.body || {};

    if (name !== undefined && String(name).trim()) student.name = String(name).trim();
    if (studentClass !== undefined && String(studentClass).trim()) {
      student.class = String(studentClass).trim();
    }
    if (section !== undefined && String(section).trim()) student.section = String(section).trim();
    if (boarding_type !== undefined) {
      student.boarding_type = boarding_type === 'Hosteller' ? 'Hosteller' : 'Day Scholar';
    }
    if (roll_number !== undefined && Number(roll_number) > 0) {
      student.roll_number = Number(roll_number);
    }
    if (dob !== undefined) student.dob = String(dob).trim();

    student.parent_details = student.parent_details || {};
    if (father_name !== undefined) student.parent_details.father_name = String(father_name).trim();
    if (contact_phone !== undefined) {
      student.parent_details.contact_phone = String(contact_phone).trim();
    }
    if (email !== undefined && String(email).trim()) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Invalid parent email address.' });
      }
      const cleanEmail = String(email).trim().toLowerCase();
      student.parent_details.email = cleanEmail;
      if (student.user_id) {
        await User.findByIdAndUpdate(student.user_id, { email: cleanEmail });
      }
    }

    await student.save();
    return res.json({
      success: true,
      message: `Updated student record for ${student.name}.`,
      student,
    });
  } catch (err) {
    console.error('Update student error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update student.' });
  }
});

router.delete('/students/:admissionNumber', protect, requireStrictAdmin, async (req, res) => {
  try {
    const admissionNo = req.params.admissionNumber.trim().toUpperCase();
    if (!admissionNo) {
      return res.status(400).json({ success: false, message: 'Admission number is required.' });
    }

    if (getStatus()) {
      const student = await Student.findOne({ admission_number: admissionNo });
      if (!student) {
        return res.status(404).json({
          success: false,
          message: `Student with Admission No ${admissionNo} not found.`,
        });
      }

      if (student.user_id) {
        await User.findByIdAndDelete(student.user_id);
      }

      await Student.findByIdAndDelete(student._id);
      await Fee.deleteMany({ student_id: admissionNo });
      await Payment.deleteMany({ student_id: admissionNo });
      await Result.deleteMany({ student_id: admissionNo });
      await Attendance.deleteMany({ student_id: admissionNo });

      return res.json({
        success: true,
        message: `Student ${student.name} (${admissionNo}) and all associated portal records have been permanently removed.`,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({
      success: true,
      message: `Student ${admissionNo} removed from local session.`,
    });
  } catch (err) {
    console.error('Delete student error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete student.' });
  }
});

// ==============================================
// TEACHER DIRECTORY ROUTES (Super Admin Only)
// ==============================================

router.get('/teachers', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      const teachers = await Teacher.find({}).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, teachers });
    }
    if (isProduction()) return unavailableInProd(res);
    return res.json({ success: true, teachers: [] });
  } catch (err) {
    console.error('List teachers error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load teachers directory.' });
  }
});

router.post('/teachers', protect, requireStrictAdmin, async (req, res) => {
  try {
    const {
      name,
      teacher_id,
      subject,
      designation,
      assigned_class,
      contact_phone,
      email,
      password,
    } = req.body || {};

    if (
      !isNonEmptyString(name, 120) ||
      !isNonEmptyString(teacher_id, 50) ||
      !isNonEmptyString(subject, 120) ||
      !isValidEmail(email)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, Teacher ID, Subject, and a valid Email are required.',
      });
    }

    const rawPassword = typeof password === 'string' && password.trim() ? password.trim() : 'teacher123';
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Teacher password must be between 6 and 128 characters.',
      });
    }

    const cleanTchId = teacher_id.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (getStatus()) {
      const existingId = await Teacher.findOne({ teacher_id: cleanTchId });
      if (existingId) {
        return res.status(400).json({
          success: false,
          message: `Teacher with ID ${cleanTchId} already exists!`,
        });
      }

      const existingUser = await User.findOne({ username: cleanEmail });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: `Account with email ${cleanEmail} already exists!`,
        });
      }

      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const user = await User.create({
        username: cleanEmail,
        password_hash: passwordHash,
        role: 'teacher',
      });

      const teacher = await Teacher.create({
        user_id: user._id,
        teacher_id: cleanTchId,
        name: name.trim(),
        subject: subject.trim(),
        designation: isNonEmptyString(designation, 80) ? designation.trim() : 'Faculty Member',
        assigned_class: isNonEmptyString(assigned_class, 80)
          ? assigned_class.trim()
          : 'General Faculty',
        contact_phone: isNonEmptyString(contact_phone, 30)
          ? contact_phone.trim()
          : '+91 94310 00000',
        email: cleanEmail,
        ...(typeof req.body.profile_photo === 'string' &&
        req.body.profile_photo.startsWith('data:image/') &&
        req.body.profile_photo.length <= 220000
          ? { profile_photo: req.body.profile_photo }
          : {}),
      });

      return res.status(201).json({
        success: true,
        message: `Teacher ${name.trim()} (${cleanTchId}) registered successfully! Login email: ${cleanEmail} (or ID: ${cleanTchId})`,
        teacher,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.status(201).json({
      success: true,
      message: `Teacher ${name.trim()} added in local view mode!`,
    });
  } catch (err) {
    console.error('Create teacher error:', err);
    return res.status(500).json({ success: false, message: 'Failed to register teacher.' });
  }
});

router.put('/teachers/:teacherId', protect, requireStrictAdmin, async (req, res) => {
  try {
    const teacherId = req.params.teacherId.trim().toUpperCase();
    if (!teacherId) {
      return res.status(400).json({ success: false, message: 'Teacher ID is required.' });
    }
    if (!getStatus()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const teacher = await Teacher.findOne({ teacher_id: teacherId });
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: `Teacher with ID ${teacherId} not found.`,
      });
    }

    const { name, subject, designation, assigned_class, email, contact_phone } = req.body || {};
    if (name !== undefined && String(name).trim()) teacher.name = String(name).trim();
    if (subject !== undefined && String(subject).trim()) teacher.subject = String(subject).trim();
    if (designation !== undefined) teacher.designation = String(designation).trim() || 'Faculty Member';
    if (assigned_class !== undefined) teacher.assigned_class = String(assigned_class).trim() || 'General';
    if (contact_phone !== undefined) teacher.contact_phone = String(contact_phone).trim();
    if (email !== undefined && String(email).trim()) {
      const cleanEmail = String(email).trim().toLowerCase();
      teacher.email = cleanEmail;
      if (teacher.user_id) {
        await User.findByIdAndUpdate(teacher.user_id, { email: cleanEmail });
      }
    }

    await teacher.save();
    return res.json({
      success: true,
      message: `Updated faculty record for ${teacher.name}.`,
      teacher,
    });
  } catch (err) {
    console.error('Update teacher error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update teacher.' });
  }
});

router.delete('/teachers/:teacherId', protect, requireStrictAdmin, async (req, res) => {
  try {
    const teacherId = req.params.teacherId.trim().toUpperCase();
    if (!teacherId) {
      return res.status(400).json({ success: false, message: 'Teacher ID is required.' });
    }

    if (getStatus()) {
      const teacher = await Teacher.findOne({ teacher_id: teacherId });
      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: `Teacher with ID ${teacherId} not found.`,
        });
      }

      if (teacher.user_id) {
        await User.findByIdAndDelete(teacher.user_id);
      }

      await Teacher.findByIdAndDelete(teacher._id);

      return res.json({
        success: true,
        message: `Faculty member ${teacher.name} (${teacherId}) and their login access have been removed.`,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({ success: true, message: `Teacher ${teacherId} removed from local session.` });
  } catch (err) {
    console.error('Delete teacher error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete teacher.' });
  }
});

// ==============================================
// DAILY ATTENDANCE RECORDING (Teacher & Admin)
// ==============================================

router.post('/attendance/daily', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { class: studentClass, date, records } = req.body || {};

    if (
      !isNonEmptyString(studentClass, 40) ||
      !isNonEmptyString(date, 30) ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Class, date, and attendance records are required.',
      });
    }

    const cleanClass = studentClass.trim();
    const cleanDate = date.trim();

    if (getStatus()) {
      const existingDoc = await DailyAttendance.findOne({ date: cleanDate, class: cleanClass });
      if (existingDoc) {
        return res.status(400).json({
          success: false,
          isClosed: true,
          message: `Attendance for ${cleanClass} on ${cleanDate} has already been recorded and submitted by ${existingDoc.marked_by}. This register is closed for today and will reopen tomorrow.`,
          attendance: existingDoc,
        });
      }

      const sanitizedRecords = records
        .filter((r) => r && isNonEmptyString(r.student_id, 50))
        .map((r) => ({
          student_id: r.student_id.trim().toUpperCase(),
          name: isNonEmptyString(r.name, 120) ? r.name.trim() : 'Student',
          roll_number: Number(r.roll_number) || 0,
          status: r.status === 'Absent' ? 'Absent' : 'Present',
          remarks: typeof r.remarks === 'string' ? r.remarks.trim().slice(0, 200) : '',
        }));

      if (sanitizedRecords.length === 0) {
        return res.status(400).json({ success: false, message: 'No valid attendance records provided.' });
      }

      const presentCount = sanitizedRecords.filter((r) => r.status === 'Present').length;
      const absentCount = sanitizedRecords.filter((r) => r.status === 'Absent').length;

      const attendanceDoc = await DailyAttendance.create({
        date: cleanDate,
        class: cleanClass,
        marked_by: req.user.username || 'Faculty',
        records: sanitizedRecords,
        total_students: sanitizedRecords.length,
        present_count: presentCount,
        absent_count: absentCount,
        leave_count: 0,
      });

      for (const rec of sanitizedRecords) {
        const att = await Attendance.findOne({ student_id: rec.student_id });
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
        message: `Attendance for ${cleanClass} on ${cleanDate} saved successfully! (${presentCount} Present, ${absentCount} Absent). The register is now closed for today and will reopen next day.`,
        isClosed: true,
        attendance: attendanceDoc,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({
      success: true,
      message: `Attendance for ${cleanClass} on ${cleanDate} recorded locally.`,
      isClosed: true,
    });
  } catch (err) {
    console.error('Daily attendance submit error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit attendance.' });
  }
});

router.get('/attendance/daily', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { class: studentClass, date } = req.query;
    if (!isNonEmptyString(studentClass, 40) || !isNonEmptyString(date, 30)) {
      return res.status(400).json({
        success: false,
        message: 'Class and date query parameters are required.',
      });
    }

    if (getStatus()) {
      const doc = await DailyAttendance.findOne({
        class: studentClass.trim(),
        date: date.trim(),
      });
      return res.json({
        success: true,
        isClosed: !!doc,
        submitted: !!doc,
        attendance: doc,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({ success: true, isClosed: false, submitted: false, attendance: null });
  } catch (err) {
    console.error('Fetch daily attendance error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch daily attendance.' });
  }
});

// ==============================================
// TEACHER LEAVE APPLICATION MANAGEMENT
// ==============================================

router.post('/leaves', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    const { leave_type, start_date, end_date, days_count, reason, substitute_teacher } =
      req.body || {};

    if (
      !isNonEmptyString(leave_type, 80) ||
      !isNonEmptyString(start_date, 30) ||
      !isNonEmptyString(end_date, 30) ||
      !isPositiveFiniteNumber(days_count, 365) ||
      !isNonEmptyString(reason, 500)
    ) {
      return res.status(400).json({
        success: false,
        message: 'All leave application fields are required with valid values.',
      });
    }

    if (getStatus()) {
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
        leave_type: leave_type.trim(),
        start_date: start_date.trim(),
        end_date: end_date.trim(),
        days_count: Number(days_count),
        reason: reason.trim(),
        substitute_teacher: isNonEmptyString(substitute_teacher, 120)
          ? substitute_teacher.trim()
          : 'Handled internally',
        status: 'Pending',
        applied_date: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      });

      return res.status(201).json({
        success: true,
        message: `Leave application for ${days_count} day(s) submitted successfully! Status: Pending Approval.`,
        leave,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.status(201).json({
      success: true,
      message: `Leave application submitted locally for ${days_count} day(s).`,
    });
  } catch (err) {
    console.error('Submit leave error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit leave application.' });
  }
});

router.get('/leaves', protect, requireStaffOrAdmin, async (req, res) => {
  try {
    if (getStatus()) {
      let query = {};
      if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user.id });
        query = teacher ? { teacher_id: teacher.teacher_id } : { teacher_id: req.user.username };
      }

      const leaves = await Leave.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, leaves });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({ success: true, leaves: [] });
  } catch (err) {
    console.error('List leaves error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load leave applications.' });
  }
});

router.patch('/leaves/:leaveId', protect, requireStrictAdmin, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.leaveId)) {
      return res.status(400).json({ success: false, message: 'Invalid leave application ID.' });
    }

    const { status, admin_remarks } = req.body || {};
    if (!status || !['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status (Approved or Rejected) is required.',
      });
    }

    if (getStatus()) {
      const leave = await Leave.findByIdAndUpdate(
        req.params.leaveId,
        {
          status,
          admin_remarks: typeof admin_remarks === 'string' ? admin_remarks.trim().slice(0, 300) : '',
        },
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

    if (isProduction()) return unavailableInProd(res);

    return res.json({ success: true, message: `Leave status updated to ${status}.` });
  } catch (err) {
    console.error('Update leave status error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update leave status.' });
  }
});

// ==============================================
// TEACHER SUBJECT MARKS PUBLISHING
// ==============================================

router.get('/results/class-subject', protect, requireTeacherOnly, async (req, res) => {
  try {
    const { classGrade, subjectName, examination } = req.query;
    if (!isNonEmptyString(classGrade, 40)) {
      return res.status(400).json({ success: false, message: 'Class/Grade is required.' });
    }

    if (getStatus()) {
      const classRegex = new RegExp(`^${escapeRegex(classGrade.trim())}`, 'i');
      const students = await Student.find({ class: classRegex })
        .sort({ roll_number: 1, name: 1 })
        .lean();

      const rosterWithMarks = await Promise.all(
        students.map(async (st) => {
          let existingObtained = null;
          let existingMax = 100;
          let existingGrade = null;

          if (isNonEmptyString(examination, 150) && isNonEmptyString(subjectName, 120)) {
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
        })
      );

      return res.json({
        success: true,
        count: rosterWithMarks.length,
        students: rosterWithMarks,
      });
    }

    if (isProduction()) return unavailableInProd(res);

    return res.json({ success: true, count: 0, students: [] });
  } catch (err) {
    console.error('Error fetching class-subject results:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch class subject marks.' });
  }
});

router.post('/results/publish-subject', protect, requireTeacherOnly, async (req, res) => {
  try {
    const { examination, subjectName, maxMarks, marksData } = req.body || {};

    if (!isNonEmptyString(examination, 150)) {
      return res.status(400).json({ success: false, message: 'Examination name is required.' });
    }
    if (!isNonEmptyString(subjectName, 120)) {
      return res.status(400).json({ success: false, message: 'Subject name is required.' });
    }
    if (!isPositiveFiniteNumber(maxMarks, 1000)) {
      return res.status(400).json({
        success: false,
        message: 'Valid maximum marks between 1 and 1000 is required.',
      });
    }
    if (!Array.isArray(marksData) || marksData.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No marks data provided for publishing.',
      });
    }

    const parsedMax = Number(maxMarks);
    const cleanExam = examination.trim();
    const cleanSub = subjectName.trim();
    let updatedCount = 0;

    if (getStatus()) {
      for (const entry of marksData) {
        if (!entry || !isNonEmptyString(entry.admission_number, 50)) continue;
        const admissionNumber = entry.admission_number.trim().toUpperCase();
        const { obtained_marks } = entry;

        if (obtained_marks === null || obtained_marks === undefined || obtained_marks === '') {
          continue;
        }

        const numericObtained = Number(obtained_marks);
        if (!Number.isFinite(numericObtained) || numericObtained < 0 || numericObtained > parsedMax) {
          continue;
        }

        const subGrade = calculateSubjectGrade(numericObtained, parsedMax);

        const result = await Result.findOne({
          student_id: admissionNumber,
          examination: cleanExam,
        });

        if (result) {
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

          result.total_marks = result.subjects.reduce(
            (sum, s) => sum + (Number(s.max_marks) || 0),
            0
          );
          result.obtained_marks = result.subjects.reduce(
            (sum, s) => sum + (Number(s.obtained_marks) || 0),
            0
          );
          result.percentage =
            result.total_marks > 0
              ? Math.round((result.obtained_marks / result.total_marks) * 10000) / 100
              : 0;
          result.overall_grade = calculateOverallGrade(result.percentage);

          await result.save();
          updatedCount++;
        } else {
          const percentage = Math.round((numericObtained / parsedMax) * 10000) / 100;
          const overallGrade = calculateOverallGrade(percentage);

          await Result.create({
            student_id: admissionNumber,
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

    if (isProduction()) return unavailableInProd(res);

    return res.json({
      success: true,
      message: `Local Mode: Recorded marks for ${marksData.length} students.`,
      updatedCount: marksData.length,
    });
  } catch (err) {
    console.error('Error publishing subject marks:', err);
    return res.status(500).json({ success: false, message: 'Failed to publish subject marks.' });
  }
});

router.patch('/teacher/avatar', protect, requireTeacherOnly, async (req, res) => {
  try {
    const { profile_photo } = req.body;
    if (
      typeof profile_photo !== 'string' ||
      !profile_photo.startsWith('data:image/') ||
      profile_photo.length > 220000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image or file exceeds 150 KB limit.',
      });
    }
    const updated = await Teacher.findOneAndUpdate(
      { user_id: req.user._id },
      { profile_photo },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found.' });
    }
    return res.json({ success: true, profile_photo: updated.profile_photo });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update profile photo.' });
  }
});

module.exports = router;
