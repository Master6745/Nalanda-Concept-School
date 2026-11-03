require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Student = require('./models/Student');
const Result = require('./models/Result');
const Fee = require('./models/Fee');
const Payment = require('./models/Payment');
const Attendance = require('./models/Attendance');

const seedData = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_portal';

  try {
    console.log(`Connecting to MongoDB for seeding at: ${uri}...`);
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB.');

    // Clear existing collections
    console.log('Clearing existing records...');
    await User.deleteMany({});
    await Student.deleteMany({});
    await Result.deleteMany({});
    await Fee.deleteMany({});
    await Payment.deleteMany({});
    await Attendance.deleteMany({});

    // Hash passwords
    const studentPasswordHash = await bcrypt.hash('student123', 10);
    const adminPasswordHash = await bcrypt.hash('admin123', 10);

    // 1. Create Users
    console.log('Creating users...');
    const studentUser = await User.create({
      username: 'aarav.sharma',
      password_hash: studentPasswordHash,
      role: 'student',
    });

    const adminUser = await User.create({
      username: 'admin@nalandaschool.edu',
      password_hash: adminPasswordHash,
      role: 'admin',
    });

    // 2. Create Student
    console.log('Creating student profile...');
    const student = await Student.create({
      user_id: studentUser._id,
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
    });

    // 3. Create Results
    console.log('Creating results...');
    await Result.create({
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
    });

    // 4. Create Fees
    console.log('Creating fee ledger...');
    await Fee.create({
      student_id: student.admission_number,
      total_fee: 36000,
      paid_amount: 27000,
      pending_amount: 9000,
      due_date: '15 Nov 2026',
      status: 'Partially Paid',
    });

    // 5. Create Payments
    console.log('Creating payment receipts...');
    await Payment.create([
      {
        student_id: student.admission_number,
        transaction_id: 'TXN-2026-89104',
        amount: 15000,
        payment_date: '10 Jul 2026',
        status: 'Success',
        method: 'Online UPI',
        term: 'Term 1 Composite Tuition & Hostel Boarding',
      },
      {
        student_id: student.admission_number,
        transaction_id: 'TXN-2026-64219',
        amount: 12000,
        payment_date: '05 Sep 2026',
        status: 'Success',
        method: 'HDFC Payment Gateway',
        term: 'Term 2 Tuition, STEM Labs & Activities',
      },
    ]);

    // 6. Create Attendance
    console.log('Creating attendance record...');
    await Attendance.create({
      student_id: student.admission_number,
      date: 'Academic Session 2026–27',
      total_working_days: 120,
      days_present: 114,
      days_absent: 4,
      leave_days: 2,
      percentage: 95.0,
      status: 'Regular & Good Standing',
    });

    console.log('\n🎉 Successfully seeded database with Nalanda Concept School sample records!');
    console.log('Credentials:');
    console.log('  Student: aarav.sharma (or NCS-2026-4891) / password: student123');
    console.log('  Admin:   admin@nalandaschool.edu / password: admin123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error.message);
    process.exit(1);
  }
};

seedData();
