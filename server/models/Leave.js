const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema({
  teacher_id: {
    type: String,
    required: true,
    index: true,
  },
  teacher_name: {
    type: String,
    required: true,
  },
  leave_type: {
    type: String,
    enum: ['Casual Leave (CL)', 'Medical / Sick Leave (ML)', 'Academic / Duty Leave (DL)', 'Earned Leave (EL)'],
    required: true,
  },
  start_date: {
    type: String,
    required: true,
  },
  end_date: {
    type: String,
    required: true,
  },
  days_count: {
    type: Number,
    required: true,
    min: 1,
  },
  reason: {
    type: String,
    required: true,
  },
  substitute_teacher: {
    type: String,
    default: 'None / Handled internally',
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending',
  },
  applied_date: {
    type: String,
    required: true,
  },
  admin_remarks: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Leave', leaveSchema);
