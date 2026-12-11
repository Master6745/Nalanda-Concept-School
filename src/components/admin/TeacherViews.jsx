import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';

const EXAM_OPTIONS = [
  'Term 1 Conceptual Assessment 2026',
  'Periodic Assessment 1 (Unit Test)',
  'STEM Hands-on Practical & Lab Evaluation',
  'Term 2 Conceptual Assessment 2026',
  'Periodic Assessment 2 (Unit Test)',
  'Annual Final Examination 2026-27',
];

function getSubjectGradeLabel(obtained, max) {
  if (obtained === '' || obtained === null || obtained === undefined || !max) return '—';
  const pct = (Number(obtained) / Number(max)) * 100;
  if (pct >= 91) return 'A1';
  if (pct >= 81) return 'A2';
  if (pct >= 71) return 'B1';
  if (pct >= 61) return 'B2';
  if (pct >= 51) return 'C1';
  if (pct >= 41) return 'C2';
  if (pct >= 33) return 'D';
  return 'E';
}

export function TakeAttendanceView({ active, token, students, classesList, initialClass }) {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedClass, setSelectedClass] = useState(
    initialClass && initialClass !== 'ALL' ? initialClass : classesList[0] || 'Grade 5'
  );
  const [records, setRecords] = useState([]);
  const [isClosed, setIsClosed] = useState(false);
  const [lockedInfo, setLockedInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAttendanceSheet = useCallback(async () => {
    if (!selectedClass || !date) return;

    const classStudents = students.filter((s) => s.class === selectedClass);
    const defaultRecords = classStudents.map((s) => ({
      student_id: s.admission_number,
      name: s.name,
      roll_number: s.roll_number,
      section: s.section,
      status: 'Present',
      remarks: '',
    }));

    try {
      const data = await apiRequest(
        `/api/admin/attendance/daily?class=${encodeURIComponent(
          selectedClass
        )}&date=${encodeURIComponent(date)}`,
        { token }
      );
      if (data.isClosed && data.attendance) {
        setIsClosed(true);
        setLockedInfo(
          `Attendance for ${selectedClass} on ${date} has already been submitted by ${data.attendance.marked_by}.`
        );
        setRecords(data.attendance.records || defaultRecords);
      } else {
        setIsClosed(false);
        setLockedInfo('');
        setRecords(defaultRecords);
      }
    } catch {
      setIsClosed(false);
      setRecords(defaultRecords);
    }
  }, [selectedClass, date, students, token]);

  useEffect(() => {
    if (active) {
      loadAttendanceSheet();
    }
  }, [active, loadAttendanceSheet]);

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;

  const setAllStatus = (status) => {
    if (isClosed) return;
    setRecords((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSubmit = async () => {
    if (isClosed || records.length === 0) return;
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/admin/attendance/daily', {
        method: 'POST',
        token,
        body: {
          class: selectedClass,
          date,
          records,
        },
      });
      alert(`✅ ${data.message}`);
      setIsClosed(true);
      setLockedInfo(data.message);
    } catch (err) {
      alert(`Error: ${err.message || 'Could not submit attendance'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-take-attendance">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>Mark Daily Student Attendance</h2>
          <p>Record daily presence and absences for your assigned class</p>
        </div>
        <div className="admin-actions-bar">
          <button
            type="button"
            className="btn-admin-primary"
            style={{ background: '#16a34a' }}
            disabled={isClosed || submitting || records.length === 0}
            onClick={handleSubmit}
          >
            {submitting ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i> Submitting...
              </>
            ) : (
              <>
                <i className="fa-solid fa-cloud-arrow-up"></i> Save &amp; Submit Attendance
              </>
            )}
          </button>
        </div>
      </div>

      {isClosed && (
        <div className="attendance-locked-banner" style={{ display: 'flex' }}>
          <div className="locked-banner-icon">
            <i className="fa-solid fa-lock"></i>
          </div>
          <div className="locked-banner-content">
            <div className="locked-banner-badge">
              <i className="fa-solid fa-circle-check"></i> Recorded Successfully
            </div>
            <h4>Attendance Register Closed for Today</h4>
            <p>{lockedInfo}</p>
          </div>
        </div>
      )}

      <div className="attendance-control-card">
        <div className="attendance-controls-left">
          <div className="control-group">
            <label>
              <i className="fa-solid fa-calendar"></i> Attendance Date
            </label>
            <input
              type="date"
              className="admin-input-control"
              style={{ width: 'auto' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="control-group">
            <label>
              <i className="fa-solid fa-chalkboard"></i> Class / Grade
            </label>
            <select
              className="admin-input-control"
              style={{ width: 'auto' }}
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              {classesList.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="attendance-controls-right">
          <button
            type="button"
            className="btn-quick-mark btn-mark-all-p"
            disabled={isClosed}
            onClick={() => setAllStatus('Present')}
          >
            <i className="fa-solid fa-check-double"></i> Mark All Present
          </button>
          <button
            type="button"
            className="btn-quick-mark btn-mark-all-a"
            disabled={isClosed}
            onClick={() => setAllStatus('Absent')}
          >
            <i className="fa-solid fa-xmark"></i> Mark All Absent
          </button>
          <div className="attendance-tally-bar">
            <span className="tally-pill tally-total">
              Total: <strong>{records.length}</strong>
            </span>
            <span className="tally-pill tally-p">
              Present: <strong>{presentCount}</strong>
            </span>
            <span className="tally-pill tally-a">
              Absent: <strong>{absentCount}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="admin-card-container">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th style={{ width: '70px' }}>Roll</th>
              <th style={{ width: '140px' }}>Adm No</th>
              <th>Student Full Name</th>
              <th>Class &amp; Section</th>
              <th style={{ width: '220px', textAlign: 'center' }}>Mark Attendance</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                  No students enrolled in {selectedClass}.
                </td>
              </tr>
            ) : (
              records.map((rec, idx) => (
                <tr key={rec.student_id}>
                  <td>
                    <strong>#{rec.roll_number}</strong>
                  </td>
                  <td>
                    <code>{rec.student_id}</code>
                  </td>
                  <td>
                    <strong>{rec.name}</strong>
                  </td>
                  <td>{rec.section || selectedClass}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        disabled={isClosed}
                        onClick={() =>
                          setRecords((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, status: 'Present' } : item
                            )
                          )
                        }
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #16a34a',
                          background: rec.status === 'Present' ? '#16a34a' : '#fff',
                          color: rec.status === 'Present' ? '#fff' : '#16a34a',
                          fontWeight: 700,
                          cursor: isClosed ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        disabled={isClosed}
                        onClick={() =>
                          setRecords((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, status: 'Absent' } : item
                            )
                          )
                        }
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #dc2626',
                          background: rec.status === 'Absent' ? '#dc2626' : '#fff',
                          color: rec.status === 'Absent' ? '#fff' : '#dc2626',
                          fontWeight: 700,
                          cursor: isClosed ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Absent
                      </button>
                    </div>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="admin-input-control"
                      placeholder="Optional note..."
                      disabled={isClosed}
                      value={rec.remarks || ''}
                      onChange={(e) =>
                        setRecords((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, remarks: e.target.value } : item
                          )
                        )
                      }
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PublishMarksView({ active, token, teacher, classesList, initialClass }) {
  const [examChoice, setExamChoice] = useState(EXAM_OPTIONS[0]);
  const [customExam, setCustomExam] = useState('');
  const [targetClass, setTargetClass] = useState(
    initialClass && initialClass !== 'ALL' ? initialClass : classesList[0] || 'Grade 5'
  );
  const [subjectName, setSubjectName] = useState(teacher?.subject || 'Mathematics & Vedic Logic');
  const [maxMarks, setMaxMarks] = useState(100);
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [banner, setBanner] = useState(null);

  const effectiveExam = examChoice === '__CUSTOM__' ? customExam.trim() : examChoice;

  const loadRoster = useCallback(async () => {
    if (!targetClass || !effectiveExam) return;
    setLoading(true);
    try {
      const url = `/api/admin/results/class-subject?classGrade=${encodeURIComponent(
        targetClass
      )}&examination=${encodeURIComponent(effectiveExam)}&subjectName=${encodeURIComponent(
        subjectName.trim()
      )}`;
      const data = await apiRequest(url, { token });
      setRoster(
        (data.students || []).map((st) => ({
          ...st,
          obtained_marks:
            st.obtained_marks !== null && st.obtained_marks !== undefined
              ? String(st.obtained_marks)
              : '',
        }))
      );
      if (data.students?.[0]?.max_marks) {
        setMaxMarks(data.students[0].max_marks);
      }
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Could not load class roster.' });
    } finally {
      setLoading(false);
    }
  }, [targetClass, effectiveExam, subjectName, token]);

  useEffect(() => {
    if (active) {
      loadRoster();
    }
  }, [active, loadRoster]);

  const filledEntries = roster.filter(
    (r) => r.obtained_marks !== '' && !Number.isNaN(Number(r.obtained_marks))
  );
  const avgScore =
    filledEntries.length > 0
      ? (
          filledEntries.reduce((acc, r) => acc + Number(r.obtained_marks), 0) /
          filledEntries.length
        ).toFixed(1)
      : '0.0';

  const handlePublish = async () => {
    if (!effectiveExam || !subjectName.trim()) {
      setBanner({ type: 'error', text: 'Examination and Subject Name are required.' });
      return;
    }

    setPublishing(true);
    setBanner(null);
    try {
      const data = await apiRequest('/api/admin/results/publish-subject', {
        method: 'POST',
        token,
        body: {
          examination: effectiveExam,
          subjectName: subjectName.trim(),
          maxMarks: Number(maxMarks) || 100,
          classGrade: targetClass,
          marksData: roster.map((r) => ({
            admission_number: r.admission_number,
            obtained_marks: r.obtained_marks === '' ? null : Number(r.obtained_marks),
          })),
        },
      });
      setBanner({ type: 'success', text: data.message });
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to publish subject marks.' });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-publish-marks">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>Publish Subject Examination Marks</h2>
          <p>Enter and publish marks for your assigned subject across the entire class</p>
        </div>
        <div className="admin-actions-bar">
          <button
            type="button"
            className="btn-admin-primary"
            style={{ background: '#0a4d2e' }}
            disabled={publishing || roster.length === 0}
            onClick={handlePublish}
          >
            {publishing ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i> Publishing...
              </>
            ) : (
              <>
                <i className="fa-solid fa-cloud-arrow-up"></i> Save &amp; Publish Subject Marks
              </>
            )}
          </button>
        </div>
      </div>

      <div
        className="attendance-control-card"
        style={{
          marginBottom: '1.25rem',
          background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
          border: '1.5px solid #a7f3d0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: '#0a4d2e',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
            }}
          >
            <i className="fa-solid fa-graduation-cap"></i>
          </div>
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontWeight: 800,
                color: '#047857',
              }}
            >
              Faculty Subject Portal
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#064e3b' }}>
              {teacher?.name ? `${teacher.name} — Marks Entry Console` : 'Faculty Marks Entry Console'}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#065f46' }}>
              Select examination, class, and subject to populate the class roster. Entered marks automatically sync directly to the student portal.
            </div>
          </div>
        </div>
      </div>

      <div className="attendance-control-card">
        <div className="attendance-controls-left" style={{ gap: '1.25rem', flexWrap: 'wrap' }}>
          <div className="control-group">
            <label>
              <i className="fa-solid fa-award"></i> Examination
            </label>
            <select
              className="admin-input-control"
              style={{ width: 'auto', minWidth: '250px' }}
              value={examChoice}
              onChange={(e) => setExamChoice(e.target.value)}
            >
              {EXAM_OPTIONS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
              <option value="__CUSTOM__">+ Enter Custom Examination...</option>
            </select>
            {examChoice === '__CUSTOM__' && (
              <input
                type="text"
                className="admin-input-control"
                placeholder="Enter Custom Exam Title"
                style={{ marginTop: '0.35rem', width: '100%' }}
                value={customExam}
                onChange={(e) => setCustomExam(e.target.value)}
              />
            )}
          </div>

          <div className="control-group">
            <label>
              <i className="fa-solid fa-chalkboard"></i> Target Class
            </label>
            <select
              className="admin-input-control"
              style={{ width: 'auto', minWidth: '150px' }}
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
            >
              {classesList.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>
              <i className="fa-solid fa-book-open"></i> Subject
            </label>
            <input
              type="text"
              className="admin-input-control"
              placeholder="e.g. Mathematics & Vedic Logic"
              style={{ minWidth: '230px' }}
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              required
            />
          </div>

          <div className="control-group">
            <label>
              <i className="fa-solid fa-bullseye"></i> Max Marks
            </label>
            <input
              type="number"
              className="admin-input-control"
              min={1}
              max={500}
              style={{ width: '90px', textAlign: 'center' }}
              value={maxMarks}
              onChange={(e) => setMaxMarks(Number(e.target.value) || 100)}
            />
          </div>
        </div>

        <div className="attendance-controls-right" style={{ gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-quick-mark"
            style={{ border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155' }}
            onClick={loadRoster}
          >
            <i className="fa-solid fa-rotate"></i> Reload Roster
          </button>
          <div className="attendance-tally-bar">
            <span className="tally-pill tally-total">
              Students: <strong>{roster.length}</strong>
            </span>
            <span className="tally-pill tally-p">
              Filled: <strong>{filledEntries.length}</strong>
            </span>
            <span
              className="tally-pill"
              style={{ background: '#e0f2fe', color: '#0369a1', borderColor: '#bae6fd' }}
            >
              Class Avg: <strong>{avgScore}</strong>
            </span>
          </div>
        </div>
      </div>

      {banner && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: '10px',
            marginBottom: '1.25rem',
            fontSize: '0.9rem',
            fontWeight: 700,
            background: banner.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: banner.type === 'success' ? '#166534' : '#991b1b',
            border: `1.5px solid ${banner.type === 'success' ? '#86efac' : '#fca5a5'}`,
          }}
        >
          {banner.text}
        </div>
      )}

      <div className="admin-card-container">
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-data-table">
            <thead>
              <tr>
                <th style={{ width: '70px', textAlign: 'center' }}>Roll</th>
                <th style={{ width: '140px' }}>Adm No</th>
                <th>Student Full Name</th>
                <th>Class &amp; Section</th>
                <th style={{ width: '110px', textAlign: 'center' }}>Max Marks</th>
                <th style={{ width: '170px', textAlign: 'center' }}>Marks Obtained *</th>
                <th style={{ width: '110px', textAlign: 'center' }}>Grade</th>
                <th style={{ width: '130px', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    Loading roster...
                  </td>
                </tr>
              ) : roster.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    No students found in {targetClass}.
                  </td>
                </tr>
              ) : (
                roster.map((st, idx) => {
                  const grade = getSubjectGradeLabel(st.obtained_marks, maxMarks);
                  const hasValue = st.obtained_marks !== '';
                  return (
                    <tr key={st.admission_number}>
                      <td style={{ textAlign: 'center' }}>
                        <strong>#{st.roll_number}</strong>
                      </td>
                      <td>
                        <code>{st.admission_number}</code>
                      </td>
                      <td>
                        <strong>{st.name}</strong>
                      </td>
                      <td>{st.section}</td>
                      <td style={{ textAlign: 'center' }}>{maxMarks}</td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="number"
                          className="admin-input-control"
                          min={0}
                          max={maxMarks}
                          placeholder={`0–${maxMarks}`}
                          style={{ width: '100px', textAlign: 'center', margin: '0 auto' }}
                          value={st.obtained_marks}
                          onChange={(e) =>
                            setRoster((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, obtained_marks: e.target.value } : item
                              )
                            )
                          }
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="status-pill status-paid">{grade}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`status-pill ${hasValue ? 'status-success' : 'status-pending'}`}>
                          {hasValue ? 'Ready' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function ApplyLeaveView({ active, token }) {
  const today = new Date().toISOString().split('T')[0];
  const [leaveType, setLeaveType] = useState('Casual Leave (CL)');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [daysCount, setDaysCount] = useState(1);
  const [substitute, setSubstitute] = useState('');
  const [reason, setReason] = useState('');
  const [leaves, setLeaves] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadLeaves = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/leaves', { token });
      setLeaves(data.leaves || []);
    } catch {
      setLeaves([]);
    }
  }, [token]);

  useEffect(() => {
    if (active) {
      loadLeaves();
    }
  }, [active, loadLeaves]);

  const recalcDays = (s, e) => {
    const d1 = new Date(s);
    const d2 = new Date(e);
    if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime()) && d2 >= d1) {
      const diff = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
      setDaysCount(diff);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/admin/leaves', {
        method: 'POST',
        token,
        body: {
          leave_type: leaveType,
          start_date: startDate,
          end_date: endDate,
          days_count: Number(daysCount) || 1,
          reason: reason.trim(),
          substitute_teacher: substitute.trim(),
        },
      });
      alert(`🎉 ${data.message}`);
      setReason('');
      setSubstitute('');
      setStartDate(today);
      setEndDate(today);
      setDaysCount(1);
      loadLeaves();
    } catch (err) {
      alert(`Error: ${err.message || 'Could not submit leave'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-apply-leave">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>Faculty Leave Portal</h2>
          <p>Submit leave applications, view leave balances, and track approval status</p>
        </div>
      </div>

      <div className="leave-portal-grid">
        <div className="admin-card-container leave-form-card">
          <div className="admin-card-header">
            <h3>
              <i className="fa-solid fa-pen-to-square" style={{ color: '#7c3aed' }}></i> Apply for
              New Leave
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
              Session 2026–27
            </span>
          </div>
          <div style={{ padding: '1.5rem' }}>
            <form onSubmit={handleSubmit}>
              <div className="admin-form-group">
                <label className="admin-form-label">Leave Category *</label>
                <select
                  className="admin-input-control"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  required
                >
                  <option value="Casual Leave (CL)">Casual Leave (CL) - Personal / Family</option>
                  <option value="Medical / Sick Leave (ML)">Medical / Sick Leave (ML)</option>
                  <option value="Academic / Duty Leave (DL)">
                    Academic / Duty Leave (DL) - Training / Exam
                  </option>
                  <option value="Earned Leave (EL)">Earned Leave (EL)</option>
                </select>
              </div>

              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label className="admin-form-label">Start Date *</label>
                  <input
                    type="date"
                    className="admin-input-control"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      recalcDays(e.target.value, endDate);
                    }}
                    required
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">End Date *</label>
                  <input
                    type="date"
                    className="admin-input-control"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      recalcDays(startDate, e.target.value);
                    }}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label className="admin-form-label">Total Days Requested *</label>
                  <input
                    type="number"
                    className="admin-input-control"
                    min={1}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Number(e.target.value) || 1)}
                    required
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Substitute / Class Handover</label>
                  <input
                    type="text"
                    className="admin-input-control"
                    placeholder="e.g. Handled by Dr. Sharma"
                    value={substitute}
                    onChange={(e) => setSubstitute(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">Reason for Leave *</label>
                <textarea
                  className="admin-input-control"
                  rows={3}
                  placeholder="Provide clear reason for administrative review..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  style={{ resize: 'vertical' }}
                />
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
                }}
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Submitting to Admin...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-paper-plane"></i> Submit Leave Request to Admin
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="leave-balance-column">
          <div className="kpi-card" style={{ borderLeft: '5px solid #16a34a', marginBottom: '1rem' }}>
            <div>
              <div className="kpi-info-label">Casual Leave (CL)</div>
              <div className="kpi-info-val" style={{ fontSize: '1.4rem' }}>
                8 / 12 Days
              </div>
              <div className="kpi-info-sub">Remaining Balance</div>
            </div>
            <div className="kpi-icon-badge" style={{ background: '#dcfce7', color: '#16a34a' }}>
              <i className="fa-solid fa-sun"></i>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeft: '5px solid #0284c7', marginBottom: '1rem' }}>
            <div>
              <div className="kpi-info-label">Medical Leave (ML)</div>
              <div className="kpi-info-val" style={{ fontSize: '1.4rem' }}>
                7 / 10 Days
              </div>
              <div className="kpi-info-sub">Doctor Certificate Required for &gt;2 days</div>
            </div>
            <div className="kpi-icon-badge" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <i className="fa-solid fa-briefcase-medical"></i>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeft: '5px solid #d97706', marginBottom: '1rem' }}>
            <div>
              <div className="kpi-info-label">Duty Leave (DL)</div>
              <div className="kpi-info-val" style={{ fontSize: '1.4rem' }}>
                Unlimited
              </div>
              <div className="kpi-info-sub">Conferences &amp; Institutional Duties</div>
            </div>
            <div className="kpi-icon-badge" style={{ background: '#fef3c7', color: '#d97706' }}>
              <i className="fa-solid fa-building-columns"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card-container">
        <div className="admin-card-header">
          <h3>
            <i className="fa-solid fa-clock-rotate-left" style={{ color: 'var(--admin-gold)' }}></i>{' '}
            My Leave Applications History
          </h3>
        </div>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Applied Date</th>
              <th>Leave Type</th>
              <th>Duration</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Substitute</th>
              <th>Approval Status</th>
            </tr>
          </thead>
          <tbody>
            {leaves.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                  No leave applications submitted yet.
                </td>
              </tr>
            ) : (
              leaves.map((l) => {
                const statusBadge =
                  l.status === 'Approved'
                    ? 'status-paid'
                    : l.status === 'Rejected'
                      ? 'status-partial'
                      : 'status-pending';
                return (
                  <tr key={l._id || `${l.start_date}-${l.leave_type}`}>
                    <td>
                      <strong>{l.applied_date}</strong>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--admin-primary)' }}>
                        {l.leave_type}
                      </span>
                    </td>
                    <td>
                      {l.start_date} &rarr; {l.end_date}
                    </td>
                    <td>
                      <strong>{l.days_count} Day(s)</strong>
                    </td>
                    <td>{l.reason}</td>
                    <td>{l.substitute_teacher || 'Internal'}</td>
                    <td>
                      <span className={`status-pill ${statusBadge}`}>{l.status}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
