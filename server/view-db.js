require('dotenv').config();
const mongoose = require('mongoose');

const User = require('./models/User');
const Student = require('./models/Student');
const Result = require('./models/Result');
const Fee = require('./models/Fee');
const Payment = require('./models/Payment');
const Attendance = require('./models/Attendance');

async function viewDatabase() {
  const uri = process.env.MONGODB_URI;

  try {
    await mongoose.connect(uri);
    console.log('\n======================================================');
    console.log('📊 MONGODB ATLAS: school_portal DATABASE INSPECTOR');
    console.log('======================================================\n');

    // 1. Users
    const users = await User.find({}).lean();
    console.log(`👤 1. USERS COLLECTION (${users.length} records):`);
    console.table(users.map(u => ({
      ID: u._id.toString(),
      Username: u.username,
      Role: u.role,
      HasPasswordHash: Boolean(u.password_hash),
    })));

    // 2. Students
    const students = await Student.find({}).lean();
    console.log(`\n🎓 2. STUDENTS COLLECTION (${students.length} records):`);
    console.table(students.map(s => ({
      AdmissionNo: s.admission_number,
      Name: s.name,
      Class: s.class,
      Section: s.section,
      Roll: s.roll_number,
      Phone: s.parent_details?.contact_phone,
    })));

    // 3. Results
    const results = await Result.find({}).lean();
    console.log(`\n📝 3. RESULTS COLLECTION (${results.length} records):`);
    results.forEach(r => {
      console.log(`  Student: ${r.student_id} | Exam: ${r.examination} | Score: ${r.obtained_marks}/${r.total_marks} (${r.percentage}%) - ${r.overall_grade}`);
      console.log('  Subjects:', r.subjects.map(s => `${s.name}: ${s.obtained_marks}/${s.max_marks} (${s.grade})`).join(' | '));
    });

    // 4. Fees
    const fees = await Fee.find({}).lean();
    console.log(`\n💰 4. FEES COLLECTION (${fees.length} records):`);
    console.table(fees.map(f => ({
      StudentID: f.student_id,
      TotalFee: `₹ ${f.total_fee.toLocaleString('en-IN')}`,
      PaidAmount: `₹ ${f.paid_amount.toLocaleString('en-IN')}`,
      PendingAmount: `₹ ${f.pending_amount.toLocaleString('en-IN')}`,
      DueDate: f.due_date,
      Status: f.status,
    })));

    // 5. Payments
    const payments = await Payment.find({}).lean();
    console.log(`\n💳 5. PAYMENTS COLLECTION (${payments.length} records):`);
    console.table(payments.map(p => ({
      TxnID: p.transaction_id,
      StudentID: p.student_id,
      Amount: `₹ ${p.amount.toLocaleString('en-IN')}`,
      Date: p.payment_date,
      Status: p.status,
      Method: p.method,
    })));

    // 6. Attendance
    const attendance = await Attendance.find({}).lean();
    console.log(`\n📅 6. ATTENDANCE COLLECTION (${attendance.length} records):`);
    console.table(attendance.map(a => ({
      StudentID: a.student_id,
      Session: a.date,
      WorkingDays: a.total_working_days,
      Present: a.days_present,
      Absent: a.days_absent,
      Percentage: `${a.percentage}%`,
      Status: a.status,
    })));

    console.log('\n======================================================\n');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error fetching database:', err.message);
    process.exit(1);
  }
}

viewDatabase();
