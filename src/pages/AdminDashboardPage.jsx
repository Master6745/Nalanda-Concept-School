import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ClassDivisionBar from '../components/admin/ClassDivisionBar';
import {
  AddStudentModal,
  AddTeacherModal,
  RecordPaymentModal,
  ResultDetailsModal,
} from '../components/admin/AdminModals';
import {
  ApplyLeaveView,
  PublishMarksView,
  TakeAttendanceView,
} from '../components/admin/TeacherViews';
import NoticeBoardAdminView from '../components/admin/NoticeBoardAdminView';
import AdmissionsAdminView from '../components/admin/AdmissionsAdminView';

const STANDARD_CLASSES = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { token, user, teacher, logout } = useAuth();

  const isAuthorized = Boolean(token && user && (user.role === 'admin' || user.role === 'teacher'));
  const isTeacher = user?.role === 'teacher';

  const initialAssignedClass = useMemo(() => {
    if (!isTeacher || !teacher?.assigned_class) return 'ALL';
    const found = STANDARD_CLASSES.find((g) =>
      teacher.assigned_class.toLowerCase().includes(g.toLowerCase())
    );
    return found || 'ALL';
  }, [isTeacher, teacher]);

  const [activeView, setActiveView] = useState('overview');
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalFeeCollected: 0,
    totalFeePending: 0,
    recentPayments: [],
  });
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [studentSearch, setStudentSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedStudentClass, setSelectedStudentClass] = useState(initialAssignedClass);
  const [selectedResultsClass, setSelectedResultsClass] = useState(initialAssignedClass);
  const [selectedFeeClass, setSelectedFeeClass] = useState('ALL');
  const [selectedAttendanceClass, setSelectedAttendanceClass] = useState(initialAssignedClass);

  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [addTeacherOpen, setAddTeacherOpen] = useState(false);
  const [recordPaymentState, setRecordPaymentState] = useState({ open: false, admNo: '' });
  const [selectedResultStudent, setSelectedResultStudent] = useState(null);

  useEffect(() => {
    document.title = 'Admin Console & Management Desk | Nalanda Concept School - SD EDUCATION';
    document.body.classList.add('admin-body');
    if (isTeacher) {
      document.body.classList.add('is-teacher');
    } else {
      document.body.classList.remove('is-teacher');
    }
    return () => {
      document.body.classList.remove('admin-body', 'is-teacher');
    };
  }, [isTeacher]);

  const handleSessionRejection = useCallback(
    (err) => {
      if (err && (err.status === 401 || err.status === 403)) {
        logout();
        navigate('/login', { replace: true });
      }
    },
    [logout, navigate]
  );

  const loadDashboardStats = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest('/api/admin/stats', { token });
      if (data.stats) setStats(data.stats);
    } catch (err) {
      handleSessionRejection(err);
    }
  }, [token, handleSessionRejection]);

  const loadStudents = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest('/api/admin/students', { token });
      if (data.students) setStudents(data.students);
    } catch (err) {
      handleSessionRejection(err);
    }
  }, [token, handleSessionRejection]);

  const loadTeachers = useCallback(async () => {
    if (!token || isTeacher) return;
    try {
      const data = await apiRequest('/api/admin/teachers', { token });
      if (data.teachers) setTeachers(data.teachers);
    } catch (err) {
      handleSessionRejection(err);
    }
  }, [token, isTeacher, handleSessionRejection]);

  useEffect(() => {
    if (!isAuthorized) return;
    loadDashboardStats();
    loadStudents();
    if (!isTeacher) {
      loadTeachers();
    }
  }, [isAuthorized, isTeacher, loadDashboardStats, loadStudents, loadTeachers]);

  const classesList = useMemo(() => {
    const classSet = new Set(STANDARD_CLASSES);
    students.forEach((s) => {
      if (s.class && !s.class.includes('Grade 9') && !s.class.includes('Grade 10')) {
        classSet.add(s.class);
      }
    });
    return Array.from(classSet).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10) || 99;
      const numB = parseInt(b.replace(/\D/g, ''), 10) || 99;
      return numA - numB;
    });
  }, [students]);

  if (!isAuthorized) {
    return <Navigate to="/login" replace />;
  }

  const switchView = (targetView) => {
    if (isTeacher && ['teachers', 'fees', 'notices', 'admissions'].includes(targetView)) {
      alert(
        'Access Restricted: Teacher accounts do not have access to institutional finance, faculty directory, or official notice board management.'
      );
      return;
    }
    if (!isTeacher && ['take-attendance', 'apply-leave', 'publish-marks'].includes(targetView)) {
      alert(
        'Access Restricted: Daily attendance marking, faculty leave applications, and subject mark publishing are exclusively available in the Teacher / Faculty Portal.'
      );
      return;
    }
    setActiveView(targetView);
  };

  const handleDeleteStudent = async (admissionNo, studentName) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove student "${studentName}" (${admissionNo})?\n\nThis will permanently remove their user login, student record, fee ledger, and portal access.`
    );
    if (!confirmed) return;

    try {
      const data = await apiRequest(
        `/api/admin/students/${encodeURIComponent(admissionNo)}`,
        {
          method: 'DELETE',
          token,
        }
      );
      alert(`🗑️ ${data.message}`);
      loadStudents();
      loadDashboardStats();
    } catch (err) {
      alert(`Error: ${err.message || 'Could not delete student'}`);
    }
  };

  const handleDeleteTeacher = async (teacherId, teacherName) => {
    const confirmed = window.confirm(
      `Remove faculty member "${teacherName}" (${teacherId}) and revoke their portal login?`
    );
    if (!confirmed) return;

    try {
      const data = await apiRequest(`/api/admin/teachers/${encodeURIComponent(teacherId)}`, {
        method: 'DELETE',
        token,
      });
      alert(`🗑️ ${data.message}`);
      loadTeachers();
      loadDashboardStats();
    } catch (err) {
      alert(`Error: ${err.message || 'Could not delete teacher'}`);
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchesClass = selectedStudentClass === 'ALL' || s.class === selectedStudentClass;
    const q = studentSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.admission_number && s.admission_number.toLowerCase().includes(q));
    return matchesClass && matchesQuery;
  });

  const filteredTeachers = teachers.filter((t) => {
    const q = teacherSearch.trim().toLowerCase();
    return (
      !q ||
      (t.name && t.name.toLowerCase().includes(q)) ||
      (t.teacher_id && t.teacher_id.toLowerCase().includes(q)) ||
      (t.subject && t.subject.toLowerCase().includes(q))
    );
  });

  const resultsStudents = students.filter(
    (s) => selectedResultsClass === 'ALL' || s.class === selectedResultsClass
  );
  const feeStudents = students.filter(
    (s) => selectedFeeClass === 'ALL' || s.class === selectedFeeClass
  );
  const attendanceStudents = students.filter(
    (s) => selectedAttendanceClass === 'ALL' || s.class === selectedAttendanceClass
  );

  const displayName =
    isTeacher && teacher?.name
      ? `${teacher.name} (${user.username})`
      : user?.username || 'admin@nalandaschool.edu';

  return (
    <>
      <header className="admin-app-header">
        <div className="admin-header-brand">
          <img src="/images/logo.jpg" alt="Logo" className="admin-header-logo" />
          <div className="admin-brand-text">
            <span className="admin-brand-trust">SD EDUCATION</span>
            <span className="admin-brand-school">NALANDA CONCEPT SCHOOL</span>
            <span className="admin-brand-tag">
              SHAPING BRIGHT FUTURE &bull; Administration Desk
            </span>
          </div>
        </div>

        <div className="admin-header-right">
          <div className="admin-badge-pill">
            <i className="fa-solid fa-user-shield"></i>
            <span>{displayName}</span>
            <span
              style={{
                background: isTeacher ? '#7c3aed' : '#0a4d2e',
                color: isTeacher ? '#ffffff' : '#d97706',
                padding: '0.15rem 0.5rem',
                borderRadius: '4px',
                fontWeight: 800,
                fontSize: '0.7rem',
              }}
            >
              {isTeacher ? 'FACULTY' : 'ADMIN'}
            </span>
          </div>

          <button
            type="button"
            className="admin-btn-logout"
            title="Sign out of Admin Console"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <i className="fa-solid fa-right-from-bracket"></i>
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="admin-layout-container">
        <aside className="admin-sidebar">
          <ul className="admin-nav-menu">
            <li className="admin-nav-item">
              <a
                href="#overview"
                className={`admin-nav-link${activeView === 'overview' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  switchView('overview');
                }}
              >
                <i className="fa-solid fa-chart-pie"></i>
                <span>Overview &amp; Stats</span>
              </a>
            </li>
            <li className="admin-nav-item">
              <a
                href="#students"
                className={`admin-nav-link${activeView === 'students' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  switchView('students');
                }}
              >
                <i className="fa-solid fa-user-graduate"></i>
                <span>Student Directory</span>
              </a>
            </li>

            {isTeacher && (
              <>
                <li className="admin-nav-item">
                  <a
                    href="#take-attendance"
                    className={`admin-nav-link${activeView === 'take-attendance' ? ' active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('take-attendance');
                    }}
                  >
                    <i className="fa-solid fa-clipboard-user"></i>
                    <span>Take Attendance</span>
                  </a>
                </li>
                <li className="admin-nav-item">
                  <a
                    href="#publish-marks"
                    className={`admin-nav-link${activeView === 'publish-marks' ? ' active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('publish-marks');
                    }}
                  >
                    <i className="fa-solid fa-file-pen"></i>
                    <span>Publish Marks</span>
                  </a>
                </li>
                <li className="admin-nav-item">
                  <a
                    href="#apply-leave"
                    className={`admin-nav-link${activeView === 'apply-leave' ? ' active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('apply-leave');
                    }}
                  >
                    <i className="fa-solid fa-calendar-plus"></i>
                    <span>Apply for Leave</span>
                  </a>
                </li>
              </>
            )}

            {!isTeacher && (
              <li className="admin-nav-item">
                <a
                  href="#teachers"
                  className={`admin-nav-link${activeView === 'teachers' ? ' active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    switchView('teachers');
                  }}
                >
                  <i className="fa-solid fa-chalkboard-user"></i>
                  <span>Teacher Directory</span>
                </a>
              </li>
            )}

            <li className="admin-nav-item">
              <a
                href="#results"
                className={`admin-nav-link${activeView === 'results' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  switchView('results');
                }}
              >
                <i className="fa-solid fa-award"></i>
                <span>Academic Results</span>
              </a>
            </li>

            {!isTeacher && (
              <li className="admin-nav-item">
                <a
                  href="#fees"
                  className={`admin-nav-link${activeView === 'fees' ? ' active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    switchView('fees');
                  }}
                >
                  <i className="fa-solid fa-file-invoice-dollar"></i>
                  <span>Fee Ledger</span>
                </a>
              </li>
            )}

            <li className="admin-nav-item">
              <a
                href="#attendance"
                className={`admin-nav-link${activeView === 'attendance' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  switchView('attendance');
                }}
              >
                <i className="fa-solid fa-calendar-check"></i>
                <span>Attendance Log</span>
              </a>
            </li>

            {!isTeacher && (
              <>
                <li className="admin-nav-item">
                  <a
                    href="#admissions"
                    className={`admin-nav-link btn-admin-only${
                      activeView === 'admissions' ? ' active' : ''
                    }`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('admissions');
                    }}
                  >
                    <i className="fa-solid fa-file-signature"></i>
                    <span>Admissions</span>
                  </a>
                </li>
                <li className="admin-nav-item">
                  <a
                    href="#notices"
                    className={`admin-nav-link btn-admin-only${
                      activeView === 'notices' ? ' active' : ''
                    }`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('notices');
                    }}
                  >
                    <i className="fa-solid fa-bullhorn"></i>
                    <span>Notice Board</span>
                  </a>
                </li>
              </>
            )}
          </ul>

          <div className="admin-sidebar-footer">
            <strong>Nalanda Concept School</strong>
            <div>SD EDUCATION &bull; Rajgir Campus</div>
          </div>
        </aside>

        <main className="admin-main-viewport">
          {/* VIEW 1: OVERVIEW */}
          <section
            className={`admin-view-panel${activeView === 'overview' ? ' active' : ''}`}
            id="view-overview"
          >
            <div className="admin-view-header">
              <div className="admin-view-title">
                <h2>{isTeacher ? 'Faculty Academic Console' : 'Institutional Overview'}</h2>
                <p>
                  {isTeacher
                    ? 'Class-wise student registers, examinations, and attendance tracking'
                    : 'Real-time institutional analytics and management summaries'}
                </p>
              </div>
              {!isTeacher && (
                <div className="admin-actions-bar">
                  <button
                    type="button"
                    className="btn-admin-primary btn-admin-only"
                    onClick={() => setAddStudentOpen(true)}
                  >
                    <i className="fa-solid fa-user-plus"></i> Add Student
                  </button>
                  <button
                    type="button"
                    className="btn-admin-primary btn-admin-only"
                    style={{ background: '#7c3aed' }}
                    onClick={() => setAddTeacherOpen(true)}
                  >
                    <i className="fa-solid fa-chalkboard-user"></i> Add Teacher
                  </button>
                  <button
                    type="button"
                    className="btn-admin-gold btn-admin-only"
                    onClick={() => setRecordPaymentState({ open: true, admNo: '' })}
                  >
                    <i className="fa-solid fa-receipt"></i> Record Fee Payment
                  </button>
                </div>
              )}
            </div>

            {isTeacher && (
              <div className="teacher-profile-card" style={{ display: 'flex' }}>
                <div className="teacher-profile-left">
                  <div className="teacher-avatar">
                    <i className="fa-solid fa-chalkboard-user"></i>
                  </div>
                  <div className="teacher-meta">
                    <div className="teacher-id-badge">
                      {teacher?.teacher_id || 'TCH-2026-FACULTY'}
                    </div>
                    <h2 className="teacher-name">{teacher?.name || user?.username}</h2>
                    <div className="teacher-sub">
                      <span>
                        <i className="fa-solid fa-award"></i>{' '}
                        <span>{teacher?.designation || 'Faculty Member'}</span>
                      </span>
                      <span>&bull;</span>
                      <span>
                        <i className="fa-solid fa-book-open"></i>{' '}
                        <span>{teacher?.subject || 'Academics Department'}</span>
                      </span>
                      <span>&bull;</span>
                      <span>
                        <i className="fa-solid fa-chalkboard"></i> Incharge:{' '}
                        <span>{teacher?.assigned_class || 'General'}</span>
                      </span>
                    </div>
                    <div className="teacher-contact-row">
                      <span>
                        <i className="fa-solid fa-envelope"></i>{' '}
                        <code>{teacher?.email || user?.username}</code>
                      </span>
                      <span>
                        <i className="fa-solid fa-phone"></i>{' '}
                        <span>{teacher?.contact_phone || 'N/A'}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="teacher-profile-actions">
                  <button
                    type="button"
                    className="btn-tp-action btn-tp-attendance"
                    onClick={() => switchView('take-attendance')}
                  >
                    <i className="fa-solid fa-clipboard-user"></i> Take Today&apos;s Attendance &rarr;
                  </button>
                  <button
                    type="button"
                    className="btn-tp-action btn-tp-leave"
                    onClick={() => switchView('apply-leave')}
                  >
                    <i className="fa-solid fa-calendar-plus"></i> Apply for Leave &rarr;
                  </button>
                  <button
                    type="button"
                    className="btn-tp-action"
                    style={{ background: '#0a4d2e', color: '#ffffff' }}
                    onClick={() => switchView('publish-marks')}
                  >
                    <i className="fa-solid fa-file-pen"></i> Publish Subject Marks &rarr;
                  </button>
                </div>
              </div>
            )}

            <div className="admin-kpi-grid">
              <div className="kpi-card kpi-students">
                <div>
                  <div className="kpi-info-label">Enrolled Students</div>
                  <div className="kpi-info-val">{stats.totalStudents}</div>
                  <div className="kpi-info-sub">Active in Session 2026–27</div>
                </div>
                <div className="kpi-icon-badge">
                  <i className="fa-solid fa-users"></i>
                </div>
              </div>

              {isTeacher ? (
                <>
                  <div
                    className="kpi-card kpi-teacher-class"
                    style={{ display: 'flex', borderLeft: '5px solid #7c3aed' }}
                  >
                    <div>
                      <div className="kpi-info-label">Assigned Class</div>
                      <div className="kpi-info-val" style={{ fontSize: '1.35rem' }}>
                        {teacher?.assigned_class || 'General Faculty'}
                      </div>
                      <div className="kpi-info-sub">Academic Incharge</div>
                    </div>
                    <div
                      className="kpi-icon-badge"
                      style={{ background: '#f3e8ff', color: '#7c3aed' }}
                    >
                      <i className="fa-solid fa-chalkboard"></i>
                    </div>
                  </div>

                  <div
                    className="kpi-card kpi-teacher-subject"
                    style={{ display: 'flex', borderLeft: '5px solid #d97706' }}
                  >
                    <div>
                      <div className="kpi-info-label">Faculty Department</div>
                      <div className="kpi-info-val" style={{ fontSize: '1.2rem' }}>
                        {teacher?.subject || 'Academics'}
                      </div>
                      <div className="kpi-info-sub">Specialized Subject</div>
                    </div>
                    <div
                      className="kpi-icon-badge"
                      style={{ background: '#fef3c7', color: '#d97706' }}
                    >
                      <i className="fa-solid fa-book-open"></i>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="kpi-card kpi-teachers">
                    <div>
                      <div className="kpi-info-label">Faculty &amp; Teachers</div>
                      <div className="kpi-info-val">{stats.totalTeachers || 0}</div>
                      <div className="kpi-info-sub">Active Academic Staff</div>
                    </div>
                    <div className="kpi-icon-badge">
                      <i className="fa-solid fa-chalkboard-user"></i>
                    </div>
                  </div>

                  <div className="kpi-card kpi-revenue">
                    <div>
                      <div className="kpi-info-label">Total Fee Collected</div>
                      <div className="kpi-info-val">
                        ₹ {Number(stats.totalFeeCollected || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="kpi-info-sub">Via UPI, Gateway &amp; Cash</div>
                    </div>
                    <div className="kpi-icon-badge">
                      <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                  </div>

                  <div className="kpi-card kpi-pending">
                    <div>
                      <div className="kpi-info-label">Pending Dues</div>
                      <div className="kpi-info-val">
                        ₹ {Number(stats.totalFeePending || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="kpi-info-sub">Total Unpaid Fees</div>
                    </div>
                    <div className="kpi-icon-badge">
                      <i className="fa-solid fa-clock-rotate-left"></i>
                    </div>
                  </div>
                </>
              )}
            </div>

            {!isTeacher && (
              <div className="admin-card-container">
                <div className="admin-card-header">
                  <h3>
                    <i
                      className="fa-solid fa-clock-rotate-left"
                      style={{ color: 'var(--admin-gold)' }}
                    ></i>{' '}
                    Recent Fee Payments &amp; Receipts
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                    Real-time fee receipts
                  </span>
                </div>
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Txn ID</th>
                      <th>Admission No</th>
                      <th>Amount</th>
                      <th>Payment Date</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!stats.recentPayments || stats.recentPayments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}
                        >
                          No payment transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      stats.recentPayments.map((p) => (
                        <tr key={p.transaction_id}>
                          <td>
                            <code>{p.transaction_id}</code>
                          </td>
                          <td>
                            <strong>{p.student_id}</strong>
                          </td>
                          <td>
                            <strong>₹ {Number(p.amount).toLocaleString('en-IN')}</strong>
                          </td>
                          <td>{p.payment_date}</td>
                          <td>
                            <span style={{ fontSize: '0.75rem', color: '#526b5e' }}>
                              {p.method || 'UPI / Cash'}
                            </span>
                          </td>
                          <td>
                            <span className="status-pill status-success">
                              <i className="fa-solid fa-check"></i> {p.status || 'Success'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* VIEW 2: STUDENT DIRECTORY */}
          <section
            className={`admin-view-panel${activeView === 'students' ? ' active' : ''}`}
            id="view-students"
          >
            <div className="admin-view-header">
              <div className="admin-view-title">
                <h2>Student Directory</h2>
                <p>Class-wise student enrollments, academic registers, and guardian contacts</p>
              </div>
              <div className="admin-actions-bar">
                <div className="table-search-wrap">
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <input
                    type="text"
                    className="table-search-input"
                    placeholder="Search by name or Adm No..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                  />
                </div>
                {!isTeacher && (
                  <button
                    type="button"
                    className="btn-admin-primary btn-admin-only"
                    onClick={() => setAddStudentOpen(true)}
                  >
                    <i className="fa-solid fa-user-plus"></i> Add Student
                  </button>
                )}
              </div>
            </div>

            <ClassDivisionBar
              title="Select Class / Grade:"
              classesList={classesList}
              students={students}
              selectedClass={selectedStudentClass}
              onSelectClass={setSelectedStudentClass}
            />

            <div className="admin-card-container">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Adm No</th>
                    <th>Student Name</th>
                    <th>Grade &amp; Section</th>
                    <th>Roll No</th>
                    <th>Parent / Contact</th>
                    {!isTeacher && <th className="col-fee-status">Fee Status</th>}
                    <th>Attendance</th>
                    <th>Score</th>
                    {!isTeacher && <th className="col-student-action">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isTeacher ? 7 : 9}
                        style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}
                      >
                        No students matching filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => {
                      const feeClass =
                        s.feeStatus === 'Paid'
                          ? 'status-paid'
                          : s.feeStatus === 'Partially Paid'
                            ? 'status-partial'
                            : 'status-pending';
                      return (
                        <tr key={s.admission_number}>
                          <td>
                            <code>{s.admission_number}</code>
                          </td>
                          <td>
                            <strong>{s.name}</strong>
                          </td>
                          <td>
                            {s.class} ({s.section})
                          </td>
                          <td>#{s.roll_number}</td>
                          <td>
                            <div>{s.parent_details?.father_name || '—'}</div>
                            <small style={{ color: '#64748b' }}>
                              {s.parent_details?.contact_phone || '—'}
                            </small>
                          </td>
                          {!isTeacher && (
                            <td className="col-fee-status">
                              <span className={`status-pill ${feeClass}`}>{s.feeStatus}</span>
                            </td>
                          )}
                          <td>{s.attendancePercent}%</td>
                          <td>
                            <strong>{s.percentage}%</strong>
                          </td>
                          {!isTeacher && (
                            <td className="col-student-action">
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className="btn-admin-outline-sm"
                                  onClick={() =>
                                    setRecordPaymentState({ open: true, admNo: s.admission_number })
                                  }
                                >
                                  Pay Fee
                                </button>
                                <button
                                  type="button"
                                  className="btn-delete-student"
                                  onClick={() => handleDeleteStudent(s.admission_number, s.name)}
                                >
                                  <i className="fa-solid fa-trash-can"></i>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* VIEW: TEACHER DIRECTORY */}
          {!isTeacher && (
            <section
              className={`admin-view-panel${activeView === 'teachers' ? ' active' : ''}`}
              id="view-teachers"
            >
              <div className="admin-view-header">
                <div className="admin-view-title">
                  <h2>Faculty &amp; Teacher Directory</h2>
                  <p>Manage school faculty, subject departments, and administrative portal access</p>
                </div>
                <div className="admin-actions-bar">
                  <div className="table-search-wrap">
                    <i className="fa-solid fa-magnifying-glass"></i>
                    <input
                      type="text"
                      className="table-search-input"
                      placeholder="Search teacher by name, ID or subject..."
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-admin-primary"
                    style={{ background: '#7c3aed' }}
                    onClick={() => setAddTeacherOpen(true)}
                  >
                    <i className="fa-solid fa-chalkboard-user"></i> Add New Teacher
                  </button>
                </div>
              </div>

              <div className="admin-card-container">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Teacher ID</th>
                      <th>Faculty Name</th>
                      <th>Department / Subject</th>
                      <th>Designation</th>
                      <th>Assigned Class</th>
                      <th>Official Email</th>
                      <th>Contact Phone</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTeachers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}
                        >
                          No faculty members registered yet. Click &quot;+ Add New Teacher&quot; to add faculty.
                        </td>
                      </tr>
                    ) : (
                      filteredTeachers.map((t) => (
                        <tr key={t.teacher_id}>
                          <td>
                            <strong>{t.teacher_id}</strong>
                          </td>
                          <td>
                            <div style={{ fontWeight: 800, color: 'var(--admin-primary-dark)' }}>
                              {t.name}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, color: '#0a4d2e' }}>{t.subject}</span>
                          </td>
                          <td>{t.designation || 'Faculty Member'}</td>
                          <td>{t.assigned_class || 'General'}</td>
                          <td>
                            <code>{t.email}</code>
                          </td>
                          <td>{t.contact_phone || 'N/A'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-delete-student"
                              onClick={() => handleDeleteTeacher(t.teacher_id, t.name)}
                              title="Delete Faculty Member"
                            >
                              <i className="fa-solid fa-trash-can"></i> Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 3: ACADEMIC RESULTS */}
          <section
            className={`admin-view-panel${activeView === 'results' ? ' active' : ''}`}
            id="view-results"
          >
            <div className="admin-view-header">
              <div className="admin-view-title">
                <h2>Academic Marks &amp; Examinations</h2>
                <p>Class-wise Term 1 Conceptual Assessments, Subject Marks, and Grade Calculations</p>
              </div>
            </div>

            <ClassDivisionBar
              title="Select Class Marksheet:"
              classesList={classesList}
              students={students}
              selectedClass={selectedResultsClass}
              onSelectClass={setSelectedResultsClass}
            />

            <div className="admin-card-container">
              <div
                className="admin-card-header"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <h3>
                  <i
                    className="fa-solid fa-graduation-cap"
                    style={{ color: 'var(--admin-primary)' }}
                  ></i>{' '}
                  Term 1 Conceptual Assessment Marksheet
                </h3>
                <span className="result-click-hint">
                  <i className="fa-solid fa-hand-pointer"></i> Click any row to view complete marksheet
                </span>
              </div>
              <table className="admin-data-table admin-results-table">
                <thead>
                  <tr>
                    <th style={{ width: '80px', textAlign: 'center' }}>Roll No</th>
                    <th style={{ width: '140px' }}>Adm No</th>
                    <th>Student Name</th>
                    <th>Grade &amp; Section</th>
                    <th style={{ textAlign: 'center' }}>Total Marks</th>
                    <th style={{ textAlign: 'center' }}>Percentage</th>
                    <th style={{ textAlign: 'center' }}>Overall Grade</th>
                    <th style={{ textAlign: 'center', width: '150px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsStudents.map((s) => {
                    const rd = s.resultDetails;
                    return (
                      <tr
                        key={s.admission_number}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedResultStudent(s)}
                      >
                        <td style={{ textAlign: 'center' }}>
                          <strong>#{s.roll_number}</strong>
                        </td>
                        <td>
                          <code>{s.admission_number}</code>
                        </td>
                        <td>
                          <strong>{s.name}</strong>
                        </td>
                        <td>
                          {s.class} ({s.section})
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {rd ? `${rd.obtained_marks} / ${rd.total_marks}` : '—'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <strong>{rd ? `${rd.percentage}%` : '—'}</strong>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="status-pill status-paid">
                            {rd?.overall_grade || 'N/A'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="btn-admin-outline-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedResultStudent(s);
                            }}
                          >
                            View Marksheet
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* VIEW 4: FEE LEDGER */}
          {!isTeacher && (
            <section
              className={`admin-view-panel${activeView === 'fees' ? ' active' : ''}`}
              id="view-fees"
            >
              <div className="admin-view-header">
                <div className="admin-view-title">
                  <h2>Institutional Fee Ledger</h2>
                  <p>
                    Class-wise composite tuition dues, hostel boarding charges, and payment histories
                  </p>
                </div>
                <div className="admin-actions-bar">
                  <button
                    type="button"
                    className="btn-admin-gold"
                    onClick={() => setRecordPaymentState({ open: true, admNo: '' })}
                  >
                    <i className="fa-solid fa-receipt"></i> Record Payment
                  </button>
                </div>
              </div>

              <ClassDivisionBar
                title="Select Class Fee Ledger:"
                classesList={classesList}
                students={students}
                selectedClass={selectedFeeClass}
                onSelectClass={setSelectedFeeClass}
              />

              <div className="admin-card-container">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Adm No</th>
                      <th>Student Name</th>
                      <th>Class</th>
                      <th>Pending Dues</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feeStudents.map((s) => {
                      const feeClass =
                        s.feeStatus === 'Paid'
                          ? 'status-paid'
                          : s.feeStatus === 'Partially Paid'
                            ? 'status-partial'
                            : 'status-pending';
                      return (
                        <tr key={s.admission_number}>
                          <td>
                            <code>{s.admission_number}</code>
                          </td>
                          <td>
                            <strong>{s.name}</strong>
                          </td>
                          <td>{s.class}</td>
                          <td>
                            <strong>
                              ₹ {Number(s.pendingAmount || 0).toLocaleString('en-IN')}
                            </strong>
                          </td>
                          <td>
                            <span className={`status-pill ${feeClass}`}>{s.feeStatus}</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn-admin-gold"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                              onClick={() =>
                                setRecordPaymentState({ open: true, admNo: s.admission_number })
                              }
                            >
                              Record Payment
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 5: ATTENDANCE LOG */}
          <section
            className={`admin-view-panel${activeView === 'attendance' ? ' active' : ''}`}
            id="view-attendance"
          >
            <div className="admin-view-header">
              <div className="admin-view-title">
                <h2>Session Attendance Register</h2>
                <p>Class-wise daily tracking and cumulative attendance percentages for Session 2026–27</p>
              </div>
            </div>

            <ClassDivisionBar
              title="Select Class Attendance Register:"
              classesList={classesList}
              students={students}
              selectedClass={selectedAttendanceClass}
              onSelectClass={setSelectedAttendanceClass}
            />

            <div className="admin-card-container">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Adm No</th>
                    <th>Student Name</th>
                    <th>Class &amp; Section</th>
                    <th>Roll No</th>
                    <th>Percentage</th>
                    <th>Standing</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceStudents.map((s) => (
                    <tr key={s.admission_number}>
                      <td>
                        <code>{s.admission_number}</code>
                      </td>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>
                        {s.class} ({s.section})
                      </td>
                      <td>#{s.roll_number}</td>
                      <td>
                        <strong>{s.attendancePercent}%</strong>
                      </td>
                      <td>
                        <span className="status-pill status-paid">Regular &amp; Good Standing</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* TEACHER ONLY VIEWS */}
          {isTeacher && (
            <>
              <TakeAttendanceView
                active={activeView === 'take-attendance'}
                token={token}
                students={students}
                classesList={classesList}
                initialClass={initialAssignedClass}
              />
              <PublishMarksView
                active={activeView === 'publish-marks'}
                token={token}
                teacher={teacher}
                classesList={classesList}
                initialClass={initialAssignedClass}
              />
              <ApplyLeaveView active={activeView === 'apply-leave'} token={token} />
            </>
          )}

          {/* ADMIN ONLY ADMISSIONS & NOTICE BOARD */}
          {!isTeacher && (
            <>
              <AdmissionsAdminView active={activeView === 'admissions'} token={token} />
              <NoticeBoardAdminView active={activeView === 'notices'} token={token} />
            </>
          )}
        </main>
      </div>

      <AddStudentModal
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        token={token}
        onSuccess={() => {
          loadStudents();
          loadDashboardStats();
        }}
      />

      <RecordPaymentModal
        open={recordPaymentState.open}
        initialAdmNo={recordPaymentState.admNo}
        onClose={() => setRecordPaymentState({ open: false, admNo: '' })}
        token={token}
        onSuccess={() => {
          loadStudents();
          loadDashboardStats();
        }}
      />

      <AddTeacherModal
        open={addTeacherOpen}
        onClose={() => setAddTeacherOpen(false)}
        token={token}
        onSuccess={() => {
          loadTeachers();
          loadDashboardStats();
        }}
      />

      <ResultDetailsModal
        student={selectedResultStudent}
        onClose={() => setSelectedResultStudent(null)}
      />
    </>
  );
}
