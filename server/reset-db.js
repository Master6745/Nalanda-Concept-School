require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Student = require('./models/Student');
const Result = require('./models/Result');
const Fee = require('./models/Fee');
const Payment = require('./models/Payment');
const Attendance = require('./models/Attendance');

async function resetDatabase() {
  const uri = process.env.MONGODB_URI;

  try {
    console.log(`Connecting to MongoDB Atlas for complete fresh reset...`);
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB Atlas.');

    console.log('\n🗑️  Deleting all existing student records, marks, fees, and payments...');
    const delStudents = await Student.deleteMany({});
    const delResults = await Result.deleteMany({});
    const delFees = await Fee.deleteMany({});
    const delPayments = await Payment.deleteMany({});
    const delAttendance = await Attendance.deleteMany({});
    const delUsers = await User.deleteMany({});

    console.log(`   - Deleted ${delStudents.deletedCount} students`);
    console.log(`   - Deleted ${delResults.deletedCount} results`);
    console.log(`   - Deleted ${delFees.deletedCount} fee ledgers`);
    console.log(`   - Deleted ${delPayments.deletedCount} payment receipts`);
    console.log(`   - Deleted ${delAttendance.deletedCount} attendance records`);
    console.log(`   - Deleted ${delUsers.deletedCount} user logins`);

    // Create the clean Administrator account
    console.log('\n👑 Creating official School Administrator account...');
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      username: 'admin@nalandaschool.edu',
      password_hash: adminPasswordHash,
      role: 'admin',
    });

    console.log(`✅ Administrator account created: ${admin.username} (role: admin)`);

    console.log('\n======================================================');
    console.log('✨ MONGODB ATLAS DATABASE IS NOW 100% FRESH & CLEAN ✨');
    console.log('======================================================');
    console.log('• Total Students: 0');
    console.log('• Total Fees: ₹ 0');
    console.log('• Total Payments: 0');
    console.log('• Active Administrator: admin@nalandaschool.edu / pass: admin123');
    console.log('======================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Reset error:', err.message);
    process.exit(1);
  }
}

resetDatabase();
