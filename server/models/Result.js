const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  max_marks: { type: Number, default: 100 },
  obtained_marks: { type: Number, required: true },
  grade: { type: String, required: true },
}, { _id: false });

const resultSchema = new mongoose.Schema({
  student_id: {
    type: String,
    required: true,
    index: true,
  },
  examination: {
    type: String,
    required: true,
  },
  subjects: [subjectSchema],
  total_marks: {
    type: Number,
    required: true,
  },
  obtained_marks: {
    type: Number,
    required: true,
  },
  percentage: {
    type: Number,
    required: true,
  },
  overall_grade: {
    type: String,
    default: 'A1',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Result', resultSchema);
