const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema(
  {
    application_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    student_name: {
      type: String,
      required: true,
      trim: true,
    },
    dob: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true,
    },
    applied_grade: {
      type: String,
      required: true,
      trim: true,
    },
    blood_group: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    aadhar_number: {
      type: String,
      required: true,
      trim: true,
    },
    previous_school: {
      type: String,
      default: '',
      trim: true,
    },
    father_name: {
      type: String,
      required: true,
      trim: true,
    },
    father_occupation: {
      type: String,
      default: '',
      trim: true,
    },
    mother_name: {
      type: String,
      required: true,
      trim: true,
    },
    mother_occupation: {
      type: String,
      default: '',
      trim: true,
    },
    contact_phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    pin_code: {
      type: String,
      required: true,
      trim: true,
    },
    photo_data: {
      type: String,
      required: true,
    },
    aadhar_copy_data: {
      type: String,
      required: true,
    },
    aadhar_copy_name: {
      type: String,
      default: 'aadhar-copy',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Submitted', 'Document Review', 'Interaction Scheduled', 'Enrolled', 'Rejected'],
      default: 'Submitted',
    },
    interaction_date: {
      type: String,
      default: 'Saturday at 10:30 AM (Subject to confirmation)',
      trim: true,
    },
    admin_remarks: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

admissionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Admission', admissionSchema);
