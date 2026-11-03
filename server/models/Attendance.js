const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student_id: {
    type: String,
    required: true,
    index: true,
  },
  date: {
    type: String,
    required: true,
  },
  total_working_days: {
    type: Number,
    required: true,
  },
  days_present: {
    type: Number,
    required: true,
  },
  days_absent: {
    type: Number,
    default: 0,
  },
  leave_days: {
    type: Number,
    default: 0,
  },
  percentage: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    default: 'Regular & Good Standing',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Attendance', attendanceSchema);
