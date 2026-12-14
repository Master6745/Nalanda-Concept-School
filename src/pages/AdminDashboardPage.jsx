import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { prepareAvatarDataUrl } from '../utils/imageResize';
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
import PublishedResultsAdminView from '../components/admin/PublishedResultsAdminView';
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
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [savingTeacherEdit, setSavingTeacherEdit] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [savingStudentEdit, setSavingStudentEdit] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
    setSidebarOpen(false);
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
      : 'Admin';

  return (
    <>
      <header className="admin-app-header">
        <div className="admin-header-brand">
          <img src="/images/logo.jpg" alt="Logo" className="admin-header-logo" />
          <div className="admin-brand-text">
            <span className="admin-brand-trust">SD EDUCATION</span>
            <span className="admin-brand-school">NALANDA CONCEPT SCHOOL</span>
            <span className="admin-brand-tag">
              SHAPING BRIGHT FUTURE{' '}
              <span style={{ whiteSpace: 'nowrap' }}>&bull; Administration Desk</span>
            </span>
          </div>
        </div>

        <div className="admin-header-right">
          <button
            type="button"
            className="admin-mobile-menu-btn"
            aria-label="Toggle Menu"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <i className={`fa-solid ${sidebarOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
          </button>
        </div>
      </header>

      <div className="admin-layout-container">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.45)',
              zIndex: 1190,
            }}
          />
        )}
        <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`}>
          <div
            style={{
              padding: '0.75rem 1rem',
              marginBottom: '0.5rem',
              borderBottom: '1px solid rgba(255,255,255,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <span
              style={{
                color: '#e2e8f0',
                fontSize: '0.85rem',
                fontWeight: 700,
                flex: '1 1 auto',
                minWidth: 0,
                overflowWrap: 'anywhere',
                lineHeight: 1.3,
              }}
            >
              <i className="fa-solid fa-user-shield" style={{ marginRight: '0.45rem' }}></i>
              {isTeacher ? teacher?.name || 'Teacher' : 'Admin'}
            </span>
            <span
              style={{
                background: isTeacher ? '#7c3aed' : '#d97706',
                color: '#ffffff',
                padding: '0.15rem 0.5rem',
                borderRadius: '4px',
                fontWeight: 800,
                fontSize: '0.68rem',
                flexShrink: 0,
              }}
            >
              {isTeacher ? 'FACULTY' : 'ADMIN'}
            </span>
          </div>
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
                <li className="admin-nav-item">
                  <a
                    href="#result-board"
                    className={`admin-nav-link btn-admin-only${
                      activeView === 'result-board' ? ' active' : ''
                    }`}
                    onClick={(e) => {
                      e.preventDefault();
                      switchView('result-board');
                    }}
                  >
                    <i className="fa-solid fa-square-poll-vertical"></i>
                    <span>Result Board</span>
                  </a>
                </li>
              </>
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

            <li className="admin-nav-item" style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '0.5rem' }}>
              <a
                href="#logout"
                className="admin-nav-link"
                style={{ color: '#ef4444', fontWeight: 700 }}
                onClick={(e) => {
                  e.preventDefault();
                  setSidebarOpen(false);
                  logout();
                  navigate('/login');
                }}
              >
                <i className="fa-solid fa-right-from-bracket"></i>
                <span>Logout</span>
              </a>
            </li>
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
                  <div className="teacher-avatar" style={{ position: 'relative', overflow: 'hidden' }}>
                    {teacher?.profile_photo ? (
                      <img
                        src={teacher.profile_photo}
                        alt={teacher?.name || 'Faculty'}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <i className="fa-solid fa-chalkboard-user"></i>
                    )}
                    <label
                      title="Upload Profile Photo (Max 150 KB)"
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        background: '#0a4d2e',
                        color: '#fff',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        cursor: 'pointer',
                        border: '2px solid #fff',
                      }}
                    >
                      <i className="fa-solid fa-camera"></i>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await prepareAvatarDataUrl(file, 150 * 1024);
                            await apiRequest('/api/admin/teacher/avatar', {
                              method: 'PATCH',
                              token,
                              body: { profile_photo: dataUrl },
                            });
                            if (teacher) teacher.profile_photo = dataUrl;
                            showToast('Profile photo updated!', 'success');
                          } catch (err) {
                            showToast(err.message || 'Failed to upload photo', 'error');
                          }
                        }}
                      />
                    </label>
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
                              {Number(s.pendingAmount || 0) > 0 ? (
                                <span
                                  style={{
                                    display: 'inline-block',
                                    background: '#fee2e2',
                                    color: '#dc2626',
                                    border: '1px solid #fca5a5',
                                    borderRadius: '6px',
                                    padding: '0.25rem 0.6rem',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  ₹ {Number(s.pendingAmount).toLocaleString('en-IN')} due
                                </span>
                              ) : (
                                <span className={`status-pill ${feeClass}`}>{s.feeStatus}</span>
                              )}
                            </td>
                          )}
                          <td>{s.attendancePercent}%</td>
                          <td>
                            <strong>{s.percentage}%</strong>
                          </td>
                          {!isTeacher && (
                            <td className="col-student-action">
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  className="btn-admin-secondary"
                                  style={{
                                    padding: '0.35rem 0.65rem',
                                    fontSize: '0.78rem',
                                    background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                  }}
                                  onClick={() =>
                                    setEditingStudent({
                                      admission_number: s.admission_number,
                                      name: s.name || '',
                                      class: s.class || 'Grade 5',
                                      section: s.section || 'Section A',
                                      boarding_type: s.boarding_type || 'Day Scholar',
                                      roll_number: s.roll_number || 1,
                                      dob: s.dob || '',
                                      father_name: s.parent_details?.father_name || '',
                                      contact_phone: s.parent_details?.contact_phone || '',
                                      email: s.parent_details?.email || '',
                                    })
                                  }
                                  title="Edit Student"
                                >
                                  <i className="fa-solid fa-pen-to-square"></i> Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn-admin-outline-sm"
                                  style={{
                                    padding: '0.35rem 0.65rem',
                                    fontSize: '0.78rem',
                                    background: 'linear-gradient(135deg, #d97706, #f59e0b)',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                  }}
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
                                  title="Delete Student"
                                  aria-label="Delete Student"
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
                <table className="admin-data-table" style={{ width: '100%', fontSize: '0.84rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '0.65rem 0.45rem', whiteSpace: 'nowrap' }}>Teacher ID</th>
                      <th style={{ padding: '0.65rem 0.45rem' }}>Faculty Name</th>
                      <th style={{ padding: '0.65rem 0.45rem' }}>Subject</th>
                      <th style={{ padding: '0.65rem 0.45rem' }}>Designation</th>
                      <th style={{ padding: '0.65rem 0.45rem' }}>Class</th>
                      <th style={{ padding: '0.65rem 0.45rem' }}>Official Email</th>
                      <th style={{ padding: '0.65rem 0.45rem', whiteSpace: 'nowrap' }}>Phone</th>
                      <th style={{ padding: '0.65rem 0.45rem', whiteSpace: 'nowrap' }}>Action</th>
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
                          <td style={{ padding: '0.55rem 0.45rem', whiteSpace: 'nowrap' }}>
                            <strong>{t.teacher_id}</strong>
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem' }}>
                            <div style={{ fontWeight: 800, color: 'var(--admin-primary-dark)' }}>
                              {t.name}
                            </div>
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem' }}>
                            <span style={{ fontWeight: 700, color: '#0a4d2e' }}>{t.subject}</span>
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem' }}>
                            {t.designation || 'Faculty Member'}
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem' }}>
                            {t.assigned_class || 'General'}
                          </td>
                          <td style={{ padding: '0.55rem 0.5rem', overflowWrap: 'anywhere', minWidth: '180px' }}>
                            <code style={{ fontSize: '0.8rem' }}>{t.email}</code>
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem', whiteSpace: 'nowrap' }}>
                            {t.contact_phone || 'N/A'}
                          </td>
                          <td style={{ padding: '0.55rem 0.45rem', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                              <button
                                type="button"
                                className="btn-admin-secondary"
                                style={{
                                  padding: '0.35rem 0.65rem',
                                  fontSize: '0.78rem',
                                  background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                }}
                                onClick={() =>
                                  setEditingTeacher({
                                    teacher_id: t.teacher_id,
                                    name: t.name || '',
                                    subject: t.subject || '',
                                    designation: t.designation || '',
                                    assigned_class: t.assigned_class || '',
                                    email: t.email || '',
                                    contact_phone: t.contact_phone || '',
                                  })
                                }
                                title="Edit Faculty Member"
                              >
                                <i className="fa-solid fa-pen-to-square"></i> Edit
                              </button>
                              <button
                                type="button"
                                className="btn-delete-student"
                                style={{ padding: '0.35rem 0.55rem', fontSize: '0.82rem' }}
                                onClick={() => handleDeleteTeacher(t.teacher_id, t.name)}
                                title="Remove Faculty Member"
                                aria-label="Remove Faculty Member"
                              >
                                <i className="fa-solid fa-trash-can"></i>
                              </button>
                            </div>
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
                            style={{
                              background: 'linear-gradient(135deg, #059669, #0d9488)',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '0.4rem 0.8rem',
                              fontWeight: 700,
                            }}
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
                              style={{
                                padding: '0.4rem 0.8rem',
                                fontSize: '0.8rem',
                                background: 'linear-gradient(135deg, #d97706, #f59e0b)',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontWeight: 700,
                              }}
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
              <PublishedResultsAdminView active={activeView === 'result-board'} token={token} />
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

      {editingTeacher && (
        <div
          className="forgot-modal-backdrop open"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingTeacherEdit) setEditingTeacher(null);
          }}
        >
          <div className="forgot-modal-box" style={{ maxWidth: '500px' }}>
            <div className="forgot-modal-header">
              <h3 className="forgot-modal-title">
                <i className="fa-solid fa-pen-to-square" style={{ color: '#0a4d2e' }}></i> Edit Faculty ({editingTeacher.teacher_id})
              </h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => !savingTeacherEdit && setEditingTeacher(null)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingTeacherEdit(true);
                try {
                  await apiRequest(`/api/admin/teachers/${encodeURIComponent(editingTeacher.teacher_id)}`, {
                    method: 'PUT',
                    token,
                    body: editingTeacher,
                  });
                  setEditingTeacher(null);
                  loadTeachers();
                } catch (err) {
                  alert(err.message || 'Failed to update faculty member.');
                } finally {
                  setSavingTeacherEdit(false);
                }
              }}
            >
              <div className="login-form-group">
                <label className="login-field-label">Faculty Name *</label>
                <input
                  type="text"
                  className="login-text-input"
                  value={editingTeacher.name}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, name: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="login-form-group">
                  <label className="login-field-label">Subject *</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingTeacher.subject}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, subject: e.target.value })}
                    required
                  />
                </div>
                <div className="login-form-group">
                  <label className="login-field-label">Designation</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingTeacher.designation}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, designation: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="login-form-group">
                  <label className="login-field-label">Assigned Class</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingTeacher.assigned_class}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, assigned_class: e.target.value })}
                  />
                </div>
                <div className="login-form-group">
                  <label className="login-field-label">Contact Phone</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingTeacher.contact_phone}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, contact_phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="login-form-group">
                <label className="login-field-label">Official Email *</label>
                <input
                  type="email"
                  className="login-text-input"
                  value={editingTeacher.email}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn-admin-secondary"
                  onClick={() => setEditingTeacher(null)}
                  disabled={savingTeacherEdit}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-admin-primary" disabled={savingTeacherEdit}>
                  {savingTeacherEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ResultDetailsModal
        student={selectedResultStudent}
        onClose={() => setSelectedResultStudent(null)}
      />

      {editingStudent && (
        <div
          className="forgot-modal-backdrop open"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingStudentEdit) setEditingStudent(null);
          }}
        >
          <div className="forgot-modal-box" style={{ maxWidth: '540px' }}>
            <div className="forgot-modal-header">
              <h3 className="forgot-modal-title">
                <i className="fa-solid fa-user-pen" style={{ color: '#2563eb' }}></i> Edit Student (
                {editingStudent.admission_number})
              </h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => !savingStudentEdit && setEditingStudent(null)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingStudentEdit(true);
                try {
                  await apiRequest(
                    `/api/admin/students/${encodeURIComponent(editingStudent.admission_number)}`,
                    {
                      method: 'PUT',
                      token,
                      body: editingStudent,
                    }
                  );
                  setEditingStudent(null);
                  loadStudents();
                } catch (err) {
                  alert(err.message || 'Failed to update student.');
                } finally {
                  setSavingStudentEdit(false);
                }
              }}
            >
              <div className="login-form-group">
                <label className="login-field-label">Student Full Name *</label>
                <input
                  type="text"
                  className="login-text-input"
                  value={editingStudent.name}
                  onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="login-form-group">
                  <label className="login-field-label">Class / Grade</label>
                  <select
                    className="login-text-input"
                    value={editingStudent.class}
                    onChange={(e) => setEditingStudent({ ...editingStudent, class: e.target.value })}
                  >
                    {STANDARD_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="login-form-group">
                  <label className="login-field-label">Section</label>
                  <select
                    className="login-text-input"
                    value={editingStudent.section}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, section: e.target.value })
                    }
                  >
                    <option value="Section A">Section A</option>
                    <option value="Section B">Section B</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="login-form-group">
                  <label className="login-field-label">Student Type</label>
                  <select
                    className="login-text-input"
                    value={editingStudent.boarding_type}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, boarding_type: e.target.value })
                    }
                  >
                    <option value="Day Scholar">Day Scholar</option>
                    <option value="Hosteller">Hosteller</option>
                  </select>
                </div>
                <div className="login-form-group">
                  <label className="login-field-label">Date of Birth</label>
                  <input
                    type="date"
                    className="login-text-input"
                    value={editingStudent.dob}
                    onChange={(e) => setEditingStudent({ ...editingStudent, dob: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="login-form-group">
                  <label className="login-field-label">Father / Guardian Name</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingStudent.father_name}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, father_name: e.target.value })
                    }
                  />
                </div>
                <div className="login-form-group">
                  <label className="login-field-label">Contact Phone</label>
                  <input
                    type="text"
                    className="login-text-input"
                    value={editingStudent.contact_phone}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, contact_phone: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="login-form-group">
                <label className="login-field-label">Student / Parent Email</label>
                <input
                  type="email"
                  className="login-text-input"
                  value={editingStudent.email}
                  onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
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
                  onClick={() => setEditingStudent(null)}
                  disabled={savingStudentEdit}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-admin-primary" disabled={savingStudentEdit}>
                  {savingStudentEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
