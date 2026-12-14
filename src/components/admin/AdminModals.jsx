import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../api/client';
import { prepareAvatarDataUrl } from '../../utils/imageResize';

export function AddStudentModal({ open, onClose, token, onSuccess }) {
  const [form, setForm] = useState({
    name: '',
    admission_number: '',
    class: 'Grade 5',
    section: 'Section A',
    boarding_type: 'Day Scholar',
    roll_number: '1',
    dob: '',
    father_name: '',
    contact_phone: '',
    email: '',
    profile_photo: '',
    total_fee: '3000',
    password: 'student123',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/admin/students', {
        method: 'POST',
        token,
        body: {
          ...form,
          name: form.name.trim(),
          admission_number: form.admission_number.trim(),
          section: form.section.trim(),
          dob: form.dob.trim(),
          father_name: form.father_name.trim(),
          contact_phone: form.contact_phone.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password.trim() || 'student123',
        },
      });
      alert(`🎉 ${data.message}`);
      onSuccess();
      onClose();
      setForm({
        name: '',
        admission_number: '',
        class: 'Grade 5',
        section: 'Section A',
        boarding_type: 'Day Scholar',
        roll_number: '1',
        dob: '',
        father_name: '',
        contact_phone: '',
        email: '',
    profile_photo: '',
        total_fee: '3000',
        password: 'student123',
      });
    } catch (err) {
      alert(`Error: ${err.message || 'Could not create student'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-modal-backdrop open">
      <div className="admin-modal-card">
        <div className="admin-modal-header">
          <h3>
            <i className="fa-solid fa-user-plus" style={{ color: 'var(--admin-gold)' }}></i>{' '}
            Register New Student
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="admin-modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Student Full Name *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. Priyanshu Kumar"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Admission Number *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. NCS-2026-4892"
                  value={form.admission_number}
                  onChange={(e) => setForm({ ...form, admission_number: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Class / Grade *</label>
                <select
                  className="admin-input-control"
                  value={form.class}
                  onChange={(e) => setForm({ ...form, class: e.target.value })}
                  required
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                    <option key={g} value={`Grade ${g}`}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Section</label>
                <select
                  className="admin-input-control"
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                >
                  <option value="Section A">Section A</option>
                  <option value="Section B">Section B</option>
                </select>
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Student Type (Hosteller / Day Scholar)</label>
              <select
                className="admin-input-control"
                value={form.boarding_type}
                onChange={(e) => setForm({ ...form, boarding_type: e.target.value })}
              >
                <option value="Day Scholar">Day Scholar</option>
                <option value="Hosteller">Hosteller</option>
              </select>
            </div>
            <div className="admin-form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="admin-form-label">Profile Photo (Max 150 KB)</label>
              <input
                type="file"
                accept="image/*"
                className="admin-form-input"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await prepareAvatarDataUrl(file, 150 * 1024);
                    setForm((prev) => ({ ...prev, profile_photo: dataUrl }));
                  } catch (err) {
                    setError(err.message || 'Failed to process image');
                  }
                }}
              />
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Roll Number</label>
                <input
                  type="number"
                  className="admin-input-control"
                  value={form.roll_number}
                  onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Date of Birth</label>
                <input
                  type="date"
                  className="admin-input-control"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Father / Guardian Name</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. Sri Rajesh Kumar"
                  value={form.father_name}
                  onChange={(e) => setForm({ ...form, father_name: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Contact Phone *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="+91 94310 12345"
                  value={form.contact_phone}
                  onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Student / Parent Email (for Password Reset OTP) *</label>
              <input
                type="email"
                className="admin-input-control"
                placeholder="e.g. parent@gmail.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Monthly Fee (₹)</label>
                <input
                  type="number"
                  className="admin-input-control"
                  value={form.total_fee}
                  onChange={(e) => setForm({ ...form, total_fee: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Student Portal Password *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-admin-primary"
              disabled={submitting}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem',
                fontSize: '1rem',
                marginTop: '0.5rem',
              }}
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Saving...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-cloud-arrow-up"></i> Save Student Record
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function RecordPaymentModal({ open, initialAdmNo, onClose, token, onSuccess }) {
  const [studentId, setStudentId] = useState(initialAdmNo || '');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [term, setTerm] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialAdmNo) setStudentId(initialAdmNo);
  }, [initialAdmNo]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/admin/payments', {
        method: 'POST',
        token,
        body: {
          student_id: studentId.trim(),
          amount,
          method,
          term,
          transaction_id: transactionId.trim(),
        },
      });
      alert(`✅ ${data.message}`);
      setAmount('');
      setTransactionId('');
      onSuccess();
      onClose();
    } catch (err) {
      alert(`Error: ${err.message || 'Payment update failed'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-modal-backdrop open">
      <div className="admin-modal-card" style={{ maxWidth: '500px' }}>
        <div className="admin-modal-header">
          <h3>
            <i className="fa-solid fa-receipt" style={{ color: 'var(--admin-gold)' }}></i> Record
            Student Fee Payment
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="admin-modal-body">
          <form onSubmit={handleSubmit}>
            <div className="admin-form-group">
              <label className="admin-form-label">Student Admission Number *</label>
              <input
                type="text"
                className="admin-input-control"
                placeholder="e.g. NCS-2026-4891"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Amount Paid (₹) *</label>
              <input
                type="number"
                className="admin-input-control"
                placeholder="e.g. 9000"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Payment Mode</label>
                <select
                  className="admin-input-control"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                </select>
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Fee Month</label>
                <select
                  className="admin-input-control"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                >
                  <option value="">-- Select Month --</option>
                  {[
                    'January',
                    'February',
                    'March',
                    'April',
                    'May',
                    'June',
                    'July',
                    'August',
                    'September',
                    'October',
                    'November',
                    'December',
                  ].map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Transaction ID (Optional)</label>
              <input
                type="text"
                className="admin-input-control"
                placeholder="e.g. UPI/UTR/Receipt No."
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-admin-gold"
              disabled={submitting}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem',
                fontSize: '1rem',
                marginTop: '0.5rem',
              }}
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Saving...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-check-double"></i> Confirm &amp; Update Fee Ledger
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AddTeacherModal({ open, onClose, token, onSuccess }) {
  const [form, setForm] = useState({
    name: '',
    teacher_id: '',
    subject: '',
    designation: 'Senior Faculty',
    assigned_class: 'Grade 5 - Section A',
    contact_phone: '',
    email: '',
    profile_photo: '',
    password: 'teacher123',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/admin/teachers', {
        method: 'POST',
        token,
        body: {
          ...form,
          name: form.name.trim(),
          teacher_id: form.teacher_id.trim(),
          subject: form.subject.trim(),
          designation: form.designation.trim(),
          assigned_class: form.assigned_class.trim(),
          contact_phone: form.contact_phone.trim(),
          email: form.email.trim(),
          password: form.password.trim() || 'teacher123',
        },
      });
      alert(`🎉 ${data.message}`);
      onSuccess();
      onClose();
      setForm({
        name: '',
        teacher_id: '',
        subject: '',
        designation: 'Senior Faculty',
        assigned_class: 'Grade 5 - Section A',
        contact_phone: '',
        email: '',
    profile_photo: '',
        password: 'teacher123',
      });
    } catch (err) {
      alert(`Error: ${err.message || 'Could not register teacher'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-modal-backdrop open">
      <div className="admin-modal-card">
        <div className="admin-modal-header">
          <h3>
            <i className="fa-solid fa-chalkboard-user" style={{ color: '#7c3aed' }}></i> Register
            New Faculty / Teacher
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="admin-modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Teacher Full Name *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. Dr. Ananya Verma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Teacher ID *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. TCH-2026-101"
                  value={form.teacher_id}
                  onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Subject / Department *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="e.g. Mathematics & Vedic Logic"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Designation</label>
                <input
                  type="text"
                  className="admin-input-control"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Assigned Class / Incharge</label>
                <input
                  type="text"
                  className="admin-input-control"
                  value={form.assigned_class}
                  onChange={(e) => setForm({ ...form, assigned_class: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Contact Phone *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  placeholder="+91 94310 88888"
                  value={form.contact_phone}
                  onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="admin-form-group">
                <label className="admin-form-label">Official Email (Login Username) *</label>
                <input
                  type="email"
                  className="admin-input-control"
                  placeholder="e.g. ananya.verma@nalandaschool.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Portal Password *</label>
                <input
                  type="text"
                  className="admin-input-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-admin-primary"
              disabled={submitting}
              style={{
                background: '#7c3aed',
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem',
                fontSize: '1rem',
                marginTop: '0.5rem',
              }}
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Saving...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-cloud-arrow-up"></i> Register Teacher Record
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function ResultDetailsModal({ student, onClose }) {
  const cardRef = useRef(null);
  if (!student) return null;
  const hasPublishedResult =
    Boolean(student.resultDetails) &&
    Array.isArray(student.resultDetails.subjects) &&
    student.resultDetails.subjects.length > 0;
  const rd = hasPublishedResult
    ? student.resultDetails
    : {
        examination: 'No Assessment Published',
        subjects: [],
        total_marks: 0,
        obtained_marks: 0,
        percentage: 0,
        overall_grade: 'N/A',
      };

  const handlePrintMarksheet = () => {
    if (!cardRef.current) {
      window.print();
      return;
    }
    const clone = cardRef.current.cloneNode(true);
    clone.querySelectorAll('.btn-modal-close, .marksheet-action-bar').forEach((el) => el.remove());

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((node) => node.outerHTML)
      .join('\n');

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>${student.name} - Marksheet</title>${styles}<style>body{margin:16px;background:#fff !important;} .admin-modal-card{box-shadow:none !important;max-width:100% !important;width:100% !important;}</style></head><body>${clone.outerHTML}</body></html>`);
    doc.close();

    iframe.onload = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => document.body.removeChild(iframe), 1000);
    };
  };

  return (
    <div
      className="admin-modal-backdrop open"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-modal-card marksheet-modal-card" ref={cardRef}>
        <div className="admin-modal-header marksheet-header-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div className="marksheet-badge-icon">
              <i className="fa-solid fa-award"></i>
            </div>
            <div>
              <h3 style={{ color: '#ffffff', margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                Scholastic Assessment Report Card
              </h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#dcfce7' }}>
                {rd.examination}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            style={{ color: '#ffffff', fontSize: '1.6rem', opacity: 0.85 }}
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="admin-modal-body" style={{ padding: '1.75rem' }}>
          {!hasPublishedResult ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
              <i
                className="fa-solid fa-file-circle-xmark"
                style={{ fontSize: '2.5rem', color: '#94a3b8', marginBottom: '0.75rem' }}
              ></i>
              <h3 style={{ margin: '0 0 0.4rem', color: '#1e293b' }}>No Marksheet Published Yet</h3>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                Marks have not been assigned for <strong>{student.name}</strong> ({student.admission_number}).
              </p>
              <div className="marksheet-action-bar" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn-admin-secondary"
                  style={{
                    background: 'linear-gradient(135deg, #e11d48, #f43f5e)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 700,
                  }}
                  onClick={onClose}
                >
                  <i className="fa-solid fa-xmark"></i> Close
                </button>
              </div>
            </div>
          ) : (
            <>
          <div className="marksheet-school-banner">
            <div className="marksheet-emblem-row">
              <div className="marksheet-emblem-circle">
                <i className="fa-solid fa-graduation-cap marksheet-emblem-icon"></i>
              </div>
              <div>
                <h2 className="marksheet-school-name">NALANDA CONCEPT SCHOOL</h2>
                <div className="marksheet-school-motto">
                  Vedic Wisdom &bull; Experiential STEM &bull; CBSE Pattern Foundation
                </div>
                <div className="marksheet-school-location">
                  Near Four lane Bypass ,nahub More ,Railway station road,Rajgir ,nalanda,Bihar,803116 &bull; Session 2026–27
                </div>
              </div>
            </div>
          </div>

          <div className="marksheet-student-grid">
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-user-graduate"></i> Student Full Name
              </span>
              <span className="info-val">{student.name}</span>
            </div>
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-id-card"></i> Admission Number
              </span>
              <span className="info-val">{student.admission_number}</span>
            </div>
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-chalkboard"></i> Grade &amp; Section
              </span>
              <span className="info-val">
                {student.class} ({student.section})
              </span>
            </div>
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-list-ol"></i> Roll Number
              </span>
              <span className="info-val">#{student.roll_number}</span>
            </div>
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-cake-candles"></i> Date of Birth
              </span>
              <span className="info-val">{student.dob || '—'}</span>
            </div>
            <div className="marksheet-info-card">
              <span className="info-label">
                <i className="fa-solid fa-user-shield"></i> Father / Guardian
              </span>
              <span className="info-val">{student.parent_details?.father_name || '—'}</span>
            </div>
          </div>

          <div className="marksheet-table-wrapper">
            <table className="marksheet-table">
              <thead>
                <tr>
                  <th style={{ width: '45px', textAlign: 'center' }}>#</th>
                  <th>Subject / Scholastic Domain</th>
                  <th style={{ width: '105px', textAlign: 'center' }}>Max Marks</th>
                  <th style={{ width: '110px', textAlign: 'center' }}>Obtained</th>
                  <th style={{ width: '95px', textAlign: 'center' }}>Grade</th>
                  <th>Performance Remark</th>
                </tr>
              </thead>
              <tbody>
                {(rd.subjects || []).map((sub, idx) => {
                  const max = sub.max_marks || 100;
                  const pct = max > 0 ? (sub.obtained_marks / max) * 100 : 0;
                  const remark =
                    pct >= 90
                      ? 'Outstanding'
                      : pct >= 80
                        ? 'Very Good'
                        : pct >= 70
                          ? 'Good'
                          : 'Satisfactory';
                  return (
                    <tr key={`${sub.name}-${idx}`}>
                      <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                      <td>
                        <strong>{sub.name}</strong>
                      </td>
                      <td style={{ textAlign: 'center' }}>{max}</td>
                      <td style={{ textAlign: 'center' }}>
                        <strong>{sub.obtained_marks}</strong>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="status-pill status-paid">{sub.grade}</span>
                      </td>
                      <td>{remark}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="marksheet-summary-container">
            <div className="marksheet-summary-stat">
              <span className="stat-lbl">Grand Total</span>
              <span className="stat-num">
                {rd.obtained_marks} / {rd.total_marks}
              </span>
            </div>
            <div className="marksheet-summary-stat">
              <span className="stat-lbl">Aggregate %</span>
              <span className="stat-num" style={{ color: 'var(--admin-primary)' }}>
                {rd.percentage}%
              </span>
            </div>
            <div className="marksheet-summary-stat">
              <span className="stat-lbl">Overall Grade</span>
              <span className="stat-num" style={{ color: '#d97706' }}>
                {rd.overall_grade}
              </span>
            </div>
            <div className="marksheet-summary-stat">
              <span className="stat-lbl">Assessment Status</span>
              <span className="stat-num" style={{ color: '#16a34a', fontSize: '0.95rem' }}>
                <i className="fa-solid fa-circle-check"></i> Passed with Honors
              </span>
            </div>
          </div>

          <div className="marksheet-footer-signatures">
            <div className="marksheet-sig-box">
              <div className="sig-line"></div>
              <span className="sig-title">Class Teacher Signature</span>
            </div>
            <div className="marksheet-sig-box" style={{ textAlign: 'center' }}>
              <div className="official-seal-badge">
                <i className="fa-solid fa-shield-halved"></i>
                <span>OFFICIAL NALANDA VERIFIED</span>
              </div>
            </div>
            <div className="marksheet-sig-box" style={{ textAlign: 'right' }}>
              <div className="sig-line" style={{ marginLeft: 'auto' }}></div>
              <span className="sig-title">Principal / Controller of Exams</span>
            </div>
          </div>

          <div className="marksheet-action-bar">
            <button
              type="button"
              className="btn-admin-secondary"
              style={{
                background: 'linear-gradient(135deg, #e11d48, #f43f5e)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 700,
              }}
              onClick={onClose}
            >
              <i className="fa-solid fa-xmark"></i> Close Marksheet
            </button>
            <button type="button" className="btn-admin-primary" onClick={handlePrintMarksheet}>
              <i className="fa-solid fa-print"></i> Print Full Marksheet
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
