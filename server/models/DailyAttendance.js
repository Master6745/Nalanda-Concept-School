const mongoose = require('mongoose');

const dailyAttendanceSchema = new mongoose.Schema({
  date: {
    type: String,
    required: true,
    index: true,
  },
  class: {
    type: String,
    required: true,
    index: true,
  },
  section: {
    type: String,
    default: 'Section A',
  },
  marked_by: {
    type: String,
    required: true,
  },
  records: [
    {
      student_id: { type: String, required: true },
      name: { type: String, required: true },
      roll_number: { type: Number, default: 1 },
      status: {
        type: String,
        enum: ['Present', 'Absent'],
        default: 'Present',
      },
      remarks: { type: String, default: '' },
    },
  ],
  total_students: { type: Number, default: 0 },
  present_count: { type: Number, default: 0 },
  absent_count: { type: Number, default: 0 },
  leave_count: { type: Number, default: 0 },
}, {
  timestamps: true,
});

dailyAttendanceSchema.index({ date: 1, class: 1 }, { unique: true });

module.exports = mongoose.model('DailyAttendance', dailyAttendanceSchema);
