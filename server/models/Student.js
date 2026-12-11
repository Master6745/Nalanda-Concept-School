const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  admission_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
  },
  profile_photo: {
    type: String,
    default: 'images/default-avatar.png',
  },
  class: {
    type: String,
    required: true,
  },
  section: {
    type: String,
    required: true,
  },
  boarding_type: {
    type: String,
    enum: ['Day Scholar', 'Hosteller'],
    default: 'Day Scholar',
  },
  roll_number: {
    type: Number,
    required: true,
  },
  dob: {
    type: String,
    required: true,
  },
  parent_details: {
    father_name: String,
    father_occupation: String,
    mother_name: String,
    mother_occupation: String,
    contact_phone: String,
    email: String,
  },
  address: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Student', studentSchema);
