const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
  student_id: {
    type: String,
    required: true,
    index: true,
  },
  total_fee: {
    type: Number,
    required: true,
  },
  paid_amount: {
    type: Number,
    default: 0,
  },
  pending_amount: {
    type: Number,
    required: true,
  },
  due_date: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Pending', 'Overdue'],
    default: 'Pending',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Fee', feeSchema);
