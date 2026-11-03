const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  student_id: {
    type: String,
    required: true,
    index: true,
  },
  transaction_id: {
    type: String,
    required: true,
    unique: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  payment_date: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Success', 'Pending', 'Failed'],
    default: 'Success',
  },
  method: {
    type: String,
    default: 'Online UPI',
  },
  term: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Payment', paymentSchema);
