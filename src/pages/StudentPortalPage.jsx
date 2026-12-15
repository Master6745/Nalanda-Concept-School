import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { prepareAvatarDataUrl } from '../utils/imageResize';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

const DEFAULT_STUDENT = {
  admission_number: 'NCS-2026-4891',
  name: 'Aarav Sharma',
  profile_photo:
    'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80',
  class: 'Grade 5',
  section: 'Section A (Aryabhata Wing)',
  roll_number: 12,
  dob: '14 Aug 2015',
  parent_details: {
    father_name: 'Sri Ramesh Sharma',
    mother_name: 'Smt. Sunita Sharma',
    contact_phone: '+91 94310 98765',
    email: 'ramesh.sharma@example.com',
  },
  address: 'Room 204, Nalanda Residential Wing (Silao House), Rajgir Campus, Bihar – 803116',
};

const DEFAULT_NOTICES = [
  {
    _id: 'NTC-01',
    publishDate: '2026-10-28',
    title: 'Inter-School Science & Robotics Exhibition 2026',
    category: 'Academic & STEM',
    description:
      'Students of Grades 4 to 10 are invited to register prototypes at the Ramanujan STEM Lab.',
  },
  {
    _id: 'NTC-02',
    publishDate: '2026-10-24',
    title: 'Residential Hostel Parent Visiting Weekend',
    category: 'Hostel & Boarding',
    description:
      'Parents may visit campus between 10:00 AM and 4:00 PM on Sunday. Advance gate pass issued in portal.',
  },
  {
    _id: 'NTC-03',
    publishDate: '2026-10-18',
    title: 'Term 2 Formative Assessment Schedule Announced',
    category: 'Examinations',
    description:
      'Conceptual formative tests commence from 20th November. Download subject syllabus from Results tab.',
  },
];

export default function StudentPortalPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    token,
    user,
    student: cachedStudent,
    authStatus,
    setSession,
    logout,
    updateStudentPhoto,
  } = useAuth();

  const paramView = searchParams.get('view');
  const isLoggedIn = authStatus === 'authenticated' && user?.role === 'student';
  const [activeTab, setActiveTab] = useState(() =>
    paramView === 'results' ? 'results' : 'dashboard'
  );

  // Inline Login state (if visited unauthenticated)
  const [loginCategory, setLoginCategory] = useState('student');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Dashboard Data state
  const [student, setStudent] = useState(cachedStudent || DEFAULT_STUDENT);
  const [resultsList, setResultsList] = useState([]);
  const [fees, setFees] = useState({
    total_fee: 36000,
    paid_amount: 27000,
    pending_amount: 9000,
    due_date: '15 Nov 2026',
    status: 'Partially Paid',
  });
  const [payments, setPayments] = useState([]);
  const [attendance, setAttendance] = useState({
    total_working_days: 120,
    days_present: 114,
    days_absent: 4,
    leave_days: 2,
    percentage: 95.0,
    status: 'Regular & Good Standing',
  });
  const [notices, setNotices] = useState(DEFAULT_NOTICES);
  const [expandedExams, setExpandedExams] = useState({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = 'Student Portal & Dashboard | Nalanda Concept School - SD EDUCATION';
  }, []);

  useEffect(() => {
    if (paramView === 'results') {
      setActiveTab('results');
    } else if (paramView === 'dashboard') {
      setActiveTab('dashboard');
    }
  }, [paramView]);

  const showToast = (message, isSuccess = true) => {
    setToast({ message, isSuccess });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (authStatus !== 'authenticated' || user?.role !== 'student' || !token) return;

    let cancelled = false;
    apiRequest('/api/student/dashboard', { token })
      .then((json) => {
        if (cancelled || !json.data) return;
        const d = json.data;
        if (d.student) setStudent(d.student);
        if (d.results) setResultsList(Array.isArray(d.results) ? d.results : [d.results]);
        if (d.fees) setFees(d.fees);
        if (d.payments) setPayments(d.payments);
        if (d.attendance) setAttendance(d.attendance);
      })
      .catch((err) => {
        if (!cancelled && err && (err.status === 401 || err.status === 403)) {
          logout();
        }
      });

    apiRequest('/api/notices')
      .then((res) => {
        if (!cancelled && res.notices && res.notices.length > 0) {
          setNotices(res.notices);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [authStatus, token, user, logout]);

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);

    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: {
          username: loginUsername.trim(),
          password: loginPassword,
          role: loginCategory,
        },
      });

      setSession({
        token: data.token,
        user: data.user,
        student: data.student || null,
        teacher: data.teacher || null,
      });

      if (data.user && (data.user.role === 'admin' || data.user.role === 'teacher')) {
        navigate('/admin');
        return;
      }

      if (data.student) setStudent(data.student);
    } catch (err) {
      setLoginError(
        err.status === undefined
          ? 'Cannot connect to authentication server! Please start your backend server: cd server && npm start'
          : err.message || 'Invalid username or password.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please choose a valid image file (JPG, PNG, WebP).');
      e.target.value = '';
      return;
    }

    const MAX_FILE_SIZE = 100 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      const currentSizeKb = (file.size / 1024).toFixed(1);
      alert(
        `File size exceeds 100 KB limit!\n\nYour selected photo is ${currentSizeKb} KB. Please upload an image of 100 KB or less.`
      );
      showToast(`Image too large (${currentSizeKb} KB). Max limit is 100 KB.`, false);
      e.target.value = '';
      return;
    }

    setUploadingPhoto(true);
    try {
      const resizedDataUrl = await prepareAvatarDataUrl(file, MAX_FILE_SIZE);

      if (token) {
        const res = await apiRequest('/api/student/photo', {
          method: 'POST',
          token,
          body: { photo: resizedDataUrl },
        });
        setStudent((prev) => ({ ...prev, profile_photo: res.profile_photo }));
        updateStudentPhoto(res.profile_photo);
      } else {
        setStudent((prev) => ({ ...prev, profile_photo: resizedDataUrl }));
      }

      showToast('Profile photo updated successfully!');
    } catch (err) {
      alert(err.message || 'Failed to upload photo. Please ensure it is under 100 KB.');
      showToast(err.message || 'Failed to process image. Max size: 100 KB.', false);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  if (token && authStatus === 'checking') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.85rem',
          background: '#f8faf8',
          color: '#0a4d2e',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <i className="fa-solid fa-shield-halved fa-spin" style={{ fontSize: '2.2rem' }}></i>
        <div style={{ fontWeight: 700, fontSize: '1rem' }}>
          Verifying student session...
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <section className="login-page-section" id="loginSection">
          <div className="login-center-wrapper">
            <div className="login-box-card">
              <div className="login-brand-header">
                <img
                  src="/images/logo.jpg"
                  alt="Nalanda Concept School Logo"
                  className="login-brand-logo"
                />
                <div className="login-brand-text">
                  <span className="login-brand-trust">SD EDUCATION</span>
                  <h1 className="login-brand-name">NALANDA CONCEPT SCHOOL</h1>
                  <span className="login-brand-tagline">SHAPING BRIGHT FUTURE</span>
                </div>
              </div>

              <div className="login-category-container">
                <div className="category-nav-tabs">
                  <button
                    type="button"
                    className={`category-tab-btn${loginCategory === 'student' ? ' active' : ''}`}
                    onClick={() => setLoginCategory('student')}
                  >
                    <i className="fa-solid fa-graduation-cap"></i> Student
                  </button>
                  <button
                    type="button"
                    className={`category-tab-btn${loginCategory === 'admin' ? ' active' : ''}`}
                    onClick={() => setLoginCategory('admin')}
                  >
                    <i className="fa-solid fa-user-shield"></i> Admin
                  </button>
                </div>
              </div>

              {loginError && (
                <div
                  style={{
                    background: '#fee2e2',
                    border: '1.5px solid #f87171',
                    color: '#991b1b',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '1.25rem',
                  }}
                >
                  <i className="fa-solid fa-circle-exclamation"></i>{' '}
                  <span style={{ marginLeft: '0.35rem' }}>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleInlineLogin}>
                <div className="login-form-group">
                  <label className="login-field-label" htmlFor="portalLoginUsername">
                    <span>
                      {loginCategory === 'student'
                        ? 'Student Username or Admission No.'
                        : 'Administrator Username or Staff Email'}
                    </span>
                  </label>
                  <div className="input-with-toggle-wrap">
                    <i className="fa-solid fa-user input-icon-leading"></i>
                    <input
                      type="text"
                      id="portalLoginUsername"
                      className="login-text-input"
                      placeholder="Enter your username"
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value);
                        setLoginError('');
                      }}
                      required
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="login-form-group">
                  <label className="login-field-label" htmlFor="portalLoginPassword">
                    <span>Password</span>
                  </label>
                  <div className="input-with-toggle-wrap">
                    <i className="fa-solid fa-lock input-icon-leading"></i>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="portalLoginPassword"
                      className="login-text-input has-eye"
                      placeholder="Enter your secret password"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setLoginError('');
                      }}
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="btn-password-eye"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                    >
                      <i className={`fa-solid ${showPassword ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    </button>
                  </div>
                </div>

                <div className="login-aux-row">
                  <label className="remember-label">
                    <input type="checkbox" defaultChecked />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="btn-forgot-password"
                    onClick={() => setForgotOpen(true)}
                  >
                    <i className="fa-solid fa-key"></i> Forgot Password?
                  </button>
                </div>

                <button type="submit" className="btn-submit-login" disabled={loggingIn}>
                  {loggingIn ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin"></i> <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Portal</span>
                      <i className="fa-solid fa-arrow-right"></i>
                    </>
                  )}
                </button>
              </form>

              <div className="login-card-footer">
                <Link to="/">
                  <i className="fa-solid fa-arrow-left"></i> Return to Main Website
                </Link>
                <span> &bull; </span>
                <Link to="/admissions">Admissions 2026–27 &rarr;</Link>
              </div>
            </div>
          </div>
        </section>

        <ForgotPasswordModal
          open={forgotOpen}
          onClose={() => setForgotOpen(false)}
          onResetSuccess={(id) => setLoginUsername(id)}
        />
      </>
    );
  }

  const latestExam = resultsList[0] || null;
  const parent = student.parent_details || {};

  return (
    <div id="dashboardSection">
      <header className="portal-app-header">
        <div className="portal-header-left">
          <Link
            to="/"
            title="Go to School Homepage"
            style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', textDecoration: 'none' }}
          >
            <img
              src="/images/logo.jpg"
              alt="Nalanda Concept School Logo"
              className="portal-header-logo"
            />
            <div className="portal-brand-text">
              <span className="portal-brand-trust">SD EDUCATION</span>
              <span className="portal-brand-school">NALANDA CONCEPT SCHOOL</span>
              <span className="portal-brand-tag">SHAPING BRIGHT FUTURE</span>
            </div>
          </Link>
        </div>

        <div className="portal-header-right">
          <button
            type="button"
            className="portal-menu-toggle"
            aria-label="Toggle Menu"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <i className={`fa-solid ${sidebarOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
          </button>
          <div className="portal-student-pill portal-student-pill-desktop">
            <div className="portal-student-meta">
              <span className="portal-student-name">{student.name}</span>
              <span className="portal-student-grade">
                {student.class} &bull; Roll #{student.roll_number}
              </span>
            </div>
            <div className="portal-student-photo-wrap">
              <img src={student.profile_photo} alt="Student Photo" />
            </div>
          </div>
        </div>
      </header>

      <div className="portal-shell">
        {sidebarOpen && (
          <div
            className="portal-sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside className={`portal-sidebar${sidebarOpen ? ' open' : ''}`}>
          <div
            className="portal-student-pill portal-student-pill-mobile"
            style={{ margin: '0.75rem', width: 'auto' }}
          >
            <div className="portal-student-photo-wrap">
              <img src={student.profile_photo} alt="Student Photo" />
            </div>
            <div className="portal-student-meta">
              <span className="portal-student-name">{student.name}</span>
              <span className="portal-student-grade">
                {student.class} &bull; Roll #{student.roll_number}
              </span>
            </div>
          </div>
          <ul className="portal-nav-menu">
            {[
              { id: 'dashboard', icon: 'fa-solid fa-chart-pie', label: 'Dashboard' },
              { id: 'profile', icon: 'fa-solid fa-id-card', label: 'My Profile' },
              { id: 'results', icon: 'fa-solid fa-graduation-cap', label: 'Results' },
              { id: 'fees', icon: 'fa-solid fa-credit-card', label: 'Fee Payments' },
              { id: 'attendance', icon: 'fa-solid fa-calendar-check', label: 'Attendance' },
              { id: 'notices', icon: 'fa-solid fa-bullhorn', label: 'Notices' },
            ].map((item) => (
              <li key={item.id} className="portal-nav-item">
                <a
                  href={`#${item.id}`}
                  className={`portal-nav-link${activeTab === item.id ? ' active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                >
                  <i className={item.icon}></i>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}

            <li className="portal-nav-item" style={{ marginTop: '1.5rem' }}>
              <a
                href="#logout"
                className="portal-nav-link"
                style={{ color: '#fca5a5' }}
                onClick={(e) => {
                  e.preventDefault();
                  handleLogout();
                }}
              >
                <i
                  className="fa-solid fa-arrow-right-from-bracket"
                  style={{ color: '#fca5a5' }}
                ></i>
                <span>Logout</span>
              </a>
            </li>
          </ul>

          <div className="portal-sidebar-footer">
            <div className="sidebar-help-card">
              <strong>Campus Support</strong>
              <span>Admin Office: Mon–Fri (9–4)</span>
              <span style={{ display: 'block', marginTop: '2px' }}>Phone: +91 62030 66267</span>
            </div>
          </div>
        </aside>

        <main className="portal-main-content">
          {/* VIEW 1: DASHBOARD */}
          <div className={`portal-view-section${activeTab === 'dashboard' ? ' active' : ''}`}>
            <div className="portal-welcome-banner">
              <div className="welcome-content">
                <h1>WELCOME, {String(student.name || '').toUpperCase()}</h1>
                <p>
                  <span>
                    <i className="fa-solid fa-graduation-cap"></i> {student.class} -{' '}
                    {student.section}
                  </span>
                  <span>&bull;</span>
                  <span>
                    <i className="fa-solid fa-id-card"></i> Adm No:{' '}
                    <strong>{student.admission_number}</strong>
                  </span>
                  <span>&bull;</span>
                  <span className="badge-res-hostel">
                    <i className="fa-solid fa-hotel"></i> Fully Residential Campus
                  </span>
                </p>
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-light btn-sm"
                  onClick={() => window.print()}
                >
                  <i className="fa-solid fa-print"></i> Print Summary
                </button>
              </div>
            </div>

            <div className="metrics-row">
              <div className="metric-card">
                <div>
                  <div className="metric-card-header">
                    <h3 className="metric-title">
                      <i className="fa-solid fa-calendar-check" style={{ color: '#059669' }}></i>{' '}
                      Attendance Overview
                    </h3>
                    <div className="metric-icon-wrap attendance">
                      <i className="fa-solid fa-user-check"></i>
                    </div>
                  </div>
                  <div className="metric-main-stat">
                    <span className="metric-number-big">{attendance.percentage}%</span>
                    <span className="metric-unit">Overall</span>
                  </div>
                  <div className="metric-progress-track">
                    <div
                      className="metric-progress-fill"
                      style={{ width: `${attendance.percentage || 0}%` }}
                    ></div>
                  </div>
                </div>
                <div className="metric-details-row">
                  <span>
                    {attendance.days_present} / {attendance.total_working_days} Days Present
                  </span>
                  <span className="badge-status-pill success">{attendance.status}</span>
                </div>
              </div>

              <div className="metric-card">
                <div>
                  <div className="metric-card-header">
                    <h3 className="metric-title">
                      <i className="fa-solid fa-receipt" style={{ color: '#d97706' }}></i> Fee
                      Status (2026–27)
                    </h3>
                    <div className="metric-icon-wrap fee">
                      <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                  </div>
                  <div className="metric-main-stat">
                    <span className="metric-number-big" style={{ color: '#b45309' }}>
                      ₹ {Number(fees.pending_amount || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="metric-unit" style={{ color: '#b45309', fontWeight: 700 }}>
                      Pending Due
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.85rem',
                      color: 'var(--text-muted)',
                      marginBottom: '0.85rem',
                    }}
                  >
                    Paid: ₹ {Number(fees.paid_amount || 0).toLocaleString('en-IN')} / Total: ₹{' '}
                    {Number(fees.total_fee || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="metric-details-row">
                  <span>
                    <i className="fa-regular fa-clock"></i> Due Date: {fees.due_date}
                  </span>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    onClick={() =>
                      alert(
                        `Please contact the campus accounts desk or pay ₹ ${Number(
                          fees.pending_amount || 0
                        ).toLocaleString('en-IN')} via UPI / HDFC Gateway.`
                      )
                    }
                  >
                    Pay Now <i className="fa-solid fa-arrow-right"></i>
                  </button>
                </div>
              </div>
            </div>

            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-award"></i> Recent Results (
                  {latestExam ? latestExam.examination : 'No Results Published Yet'})
                </h2>
                {latestExam && (
                  <div className="score-badge-highlight">
                    <i className="fa-solid fa-award"></i> Latest ({latestExam.examination}):{' '}
                    <strong>
                      {latestExam.obtained_marks} / {latestExam.total_marks}
                    </strong>{' '}
                    ({latestExam.percentage}%) &bull; {latestExam.overall_grade || 'A1'}
                  </div>
                )}
              </div>

              <div
                className="table-responsive"
                style={{ marginTop: 0, boxShadow: 'none', borderRadius: 'var(--radius-sm)' }}
              >
                <table className="portal-data-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Max Marks</th>
                      <th>Obtained</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(latestExam?.subjects || []).map((sub, idx) => {
                      const max = sub.max_marks || sub.total_marks || 100;
                      const gr = sub.grade || 'A1';
                      return (
                        <tr key={`${sub.name}-${idx}`}>
                          <td>
                            <strong>0{idx + 1}.</strong> {sub.name}
                          </td>
                          <td>{max}</td>
                          <td>
                            <strong style={{ color: 'var(--primary)' }}>{sub.obtained_marks}</strong>
                          </td>
                          <td>{((sub.obtained_marks / max) * 100).toFixed(1)}%</td>
                          <td>
                            <span className={`badge-grade ${gr.toLowerCase()}`}>{gr}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-clock-rotate-left"></i> Payment History
                </h2>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Showing all verified transactions
                </span>
              </div>

              <div
                className="table-responsive"
                style={{ marginTop: 0, boxShadow: 'none', borderRadius: 'var(--radius-sm)' }}
              >
                <table className="portal-data-table">
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Payment Mode</th>
                      <th>Status</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.transaction_id}>
                        <td>
                          <code style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {p.transaction_id}
                          </code>
                        </td>
                        <td>{p.payment_date}</td>
                        <td>{p.term}</td>
                        <td>
                          <strong>₹ {Number(p.amount).toLocaleString('en-IN')}</strong>
                        </td>
                        <td>{p.method}</td>
                        <td>
                          <span className="badge-txn-success">
                            <i className="fa-solid fa-circle-check"></i> {p.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-print-receipt"
                            onClick={() => window.print()}
                          >
                            <i className="fa-solid fa-print"></i> Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* VIEW 2: MY PROFILE */}
          <div className={`portal-view-section${activeTab === 'profile' ? ' active' : ''}`}>
            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-id-card"></i> Student Official Profile
                </h2>
                <span className="badge-status-pill success">Verified Enrollment</span>
              </div>

              <div className="profile-card-grid">
                <div className="profile-avatar-column">
                  <div className="profile-photo-wrapper">
                    <div className="profile-large-photo">
                      <img src={student.profile_photo} alt="Student Profile Photo" />
                    </div>
                    <label
                      htmlFor="studentPhotoFileInput"
                      className="profile-photo-badge-btn"
                      title="Change Profile Photo"
                      aria-label="Upload photo"
                    >
                      <i className="fa-solid fa-camera"></i>
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="studentPhotoFileInput"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={handlePhotoUpload}
                    />
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      fontSize: '0.8rem',
                      padding: '0.4rem 0.85rem',
                      borderRadius: '8px',
                      marginBottom: '0.35rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    {uploadingPhoto ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin"></i> Uploading...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-cloud-arrow-up"></i> Upload Photo
                      </>
                    )}
                  </button>
                  <span className="photo-size-limit-badge">
                    <i className="fa-solid fa-circle-info"></i> Max file size: <strong>100 KB</strong>
                  </span>

                  <h3 className="profile-name-title">{student.name}</h3>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)' }}>
                    Admission No: <span>{student.admission_number}</span>
                  </span>
                  <span className="badge-res-hostel" style={{ marginTop: '0.5rem', color: '#92400e' }}>
                    <i className="fa-solid fa-bed"></i> Residential Student
                  </span>
                </div>

                <div className="profile-fields-grid">
                  <div className="profile-field-item">
                    <span className="profile-field-label">Current Grade &amp; Section</span>
                    <span className="profile-field-value">
                      {student.class} ({student.section})
                    </span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Class Roll Number</span>
                    <span className="profile-field-value">{student.roll_number}</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Date of Birth</span>
                    <span className="profile-field-value">{student.dob}</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Blood Group</span>
                    <span className="profile-field-value">O+ Positive</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Father&apos;s Name</span>
                    <span className="profile-field-value">{parent.father_name || '—'}</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Mother&apos;s Name</span>
                    <span className="profile-field-value">{parent.mother_name || '—'}</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Primary Contact Phone</span>
                    <span className="profile-field-value">{parent.contact_phone || '—'}</span>
                  </div>
                  <div className="profile-field-item">
                    <span className="profile-field-label">Parent Email</span>
                    <span className="profile-field-value">{parent.email || '—'}</span>
                  </div>
                  <div className="profile-field-item" style={{ gridColumn: '1 / -1' }}>
                    <span className="profile-field-label">Permanent &amp; Hostel Address</span>
                    <span className="profile-field-value">{student.address}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* VIEW 3: DETAILED RESULTS */}
          <div className={`portal-view-section${activeTab === 'results' ? ' active' : ''}`}>
            <div
              className="dashboard-card-section"
              style={{ background: 'transparent', border: 'none', padding: 0, boxShadow: 'none' }}
            >
              <div
                className="card-section-header"
                style={{
                  background: '#ffffff',
                  border: '1.5px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem 1.75rem',
                  marginBottom: '1.5rem',
                  boxShadow: '0 4px 14px rgba(10, 77, 46, 0.05)',
                }}
              >
                <div>
                  <h2 className="card-section-title">
                    <i className="fa-solid fa-graduation-cap"></i> Academic Examinations &amp; Marksheets
                  </h2>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Session 2026–27 &bull; Official Term &amp; Periodic Exam Records
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => window.print()}
                >
                  <i className="fa-solid fa-file-pdf"></i> Print / Download Marksheet
                </button>
              </div>

              <div id="allExamsContainer">
                {resultsList.map((exam, examIdx) => {
                  const gradeStr = exam.overall_grade || 'A1';
                  const gradeClass = gradeStr.slice(0, 2).toLowerCase();
                  const isExpanded = Boolean(expandedExams[examIdx]);

                  return (
                    <div
                      key={exam._id || exam.examination}
                      className={`exam-result-card${isExpanded ? ' expanded' : ''}`}
                    >
                      <div
                        className="exam-card-header"
                        title="Click to view detailed marksheet"
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setExpandedExams((prev) => ({ ...prev, [examIdx]: !prev[examIdx] }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedExams((prev) => ({ ...prev, [examIdx]: !prev[examIdx] }));
                          }
                        }}
                      >
                        <h3 className="exam-heading-title">
                          <i className="fa-solid fa-book-open-reader"></i>
                          <span>{exam.examination}</span>
                        </h3>
                        <div className="exam-score-pills">
                          <span className="exam-pill-item">
                            <i className="fa-solid fa-calculator"></i> Total:{' '}
                            <strong>
                              {exam.obtained_marks} / {exam.total_marks}
                            </strong>
                          </span>
                          <span className="exam-pill-item">
                            <i className="fa-solid fa-percent"></i>{' '}
                            <strong>{exam.percentage}%</strong>
                          </span>
                          <span
                            className={`badge-grade ${gradeClass}`}
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                          >
                            {gradeStr}
                          </span>
                          <span className="exam-toggle-hint">
                            <span className="toggle-text">
                              {isExpanded ? 'Hide Details' : 'View Details'}
                            </span>
                            <i className="fa-solid fa-chevron-down exam-toggle-arrow"></i>
                          </span>
                        </div>
                      </div>

                      <div className="exam-card-body">
                        <div className="table-responsive" style={{ boxShadow: 'none', margin: 0 }}>
                          <table className="portal-data-table">
                            <thead>
                              <tr>
                                <th style={{ width: '8%' }}>S.No</th>
                                <th>Subject Name</th>
                                <th style={{ width: '15%' }}>Max Marks</th>
                                <th style={{ width: '15%' }}>Marks Obtained</th>
                                <th style={{ width: '15%' }}>Percentage</th>
                                <th style={{ width: '15%' }}>Grade Awarded</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(exam.subjects || []).map((s, sIdx) => {
                                const max = s.max_marks || s.total_marks || 100;
                                const pct = ((s.obtained_marks / max) * 100).toFixed(1);
                                const gr = s.grade || 'A1';
                                return (
                                  <tr key={`${s.name}-${sIdx}`}>
                                    <td>
                                      <strong>0{sIdx + 1}</strong>
                                    </td>
                                    <td>
                                      <strong>{s.name}</strong>
                                    </td>
                                    <td>{max}</td>
                                    <td>
                                      <strong style={{ color: 'var(--primary)', fontSize: '0.98rem' }}>
                                        {s.obtained_marks}
                                      </strong>
                                    </td>
                                    <td>{pct}%</td>
                                    <td>
                                      <span className={`badge-grade ${gr.toLowerCase()}`}>{gr}</span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="exam-summary-footer">
                          <div>
                            <span
                              style={{
                                color: 'var(--text-muted)',
                                fontSize: '0.8rem',
                                textTransform: 'uppercase',
                                fontWeight: 700,
                              }}
                            >
                              Result Status:{' '}
                            </span>
                            <span style={{ color: '#059669', fontWeight: 800 }}>
                              <i className="fa-solid fa-circle-check"></i> PASSED WITH DISTINCTION
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, color: 'var(--primary-dark)' }}>
                            Aggregate: {exam.obtained_marks} / {exam.total_marks} ({exam.percentage}
                            %) &bull; {gradeStr}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* VIEW 4: FEE PAYMENTS */}
          <div className={`portal-view-section${activeTab === 'fees' ? ' active' : ''}`}>
            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-credit-card"></i> Fee Ledger &amp; Online Payments
                </h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    alert(
                      `Proceeding to payment desk for ₹ ${Number(
                        fees.pending_amount || 0
                      ).toLocaleString('en-IN')} pending fee...`
                    )
                  }
                >
                  <i className="fa-solid fa-lock"></i> Pay ₹{' '}
                  {Number(fees.pending_amount || 0).toLocaleString('en-IN')} Online
                </button>
              </div>

              <div className="metrics-row" style={{ marginBottom: '1.5rem' }}>
                <div
                  style={{
                    background: '#faf8f5',
                    padding: '1.25rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                    }}
                  >
                    Total Annual Composite Fee
                  </span>
                  <div
                    style={{
                      fontSize: '1.6rem',
                      fontWeight: 800,
                      color: 'var(--primary-dark)',
                      marginTop: '2px',
                    }}
                  >
                    ₹ {Number(fees.total_fee || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div
                  style={{
                    background: '#faf8f5',
                    padding: '1.25rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                    }}
                  >
                    Total Paid to Date
                  </span>
                  <div
                    style={{
                      fontSize: '1.6rem',
                      fontWeight: 800,
                      color: '#059669',
                      marginTop: '2px',
                    }}
                  >
                    ₹ {Number(fees.paid_amount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <h4
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: 'var(--primary-dark)',
                  marginBottom: '0.85rem',
                }}
              >
                Completed Transactions
              </h4>
              <div className="table-responsive" style={{ boxShadow: 'none' }}>
                <table className="portal-data-table">
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Payment Date</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Mode</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.transaction_id}>
                        <td>
                          <code>{p.transaction_id}</code>
                        </td>
                        <td>{p.payment_date}</td>
                        <td>{p.term}</td>
                        <td>
                          <strong>₹ {Number(p.amount).toLocaleString('en-IN')}</strong>
                        </td>
                        <td>{p.method}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-print-receipt"
                            onClick={() => window.print()}
                          >
                            <i className="fa-solid fa-print"></i> Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* VIEW 5: ATTENDANCE */}
          <div className={`portal-view-section${activeTab === 'attendance' ? ' active' : ''}`}>
            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-calendar-check"></i> Attendance Record &amp; Calendar
                </h2>
                <span className="badge-status-pill success">
                  {attendance.percentage}% Overall Attendance
                </span>
              </div>

              <div className="metrics-row" style={{ marginBottom: '1.5rem' }}>
                <div
                  style={{
                    background: '#ecfdf5',
                    padding: '1.25rem',
                    border: '1px solid #a7f3d0',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#047857',
                      textTransform: 'uppercase',
                    }}
                  >
                    Days Present
                  </span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#065f46' }}>
                    {attendance.days_present} Days
                  </div>
                </div>
                <div
                  style={{
                    background: '#fee2e2',
                    padding: '1.25rem',
                    border: '1px solid #fca5a5',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#b91c1c',
                      textTransform: 'uppercase',
                    }}
                  >
                    Days Absent / Leave
                  </span>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#991b1b' }}>
                    {(attendance.days_absent || 0) + (attendance.leave_days || 0)} Days
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                As a fully residential school, attendance is taken twice daily (morning academic assembly and evening hostel study roll call) through RFID campus biometric tracking.
              </p>
            </div>
          </div>

          {/* VIEW 6: NOTICES */}
          <div className={`portal-view-section${activeTab === 'notices' ? ' active' : ''}`}>
            <div className="dashboard-card-section">
              <div className="card-section-header">
                <h2 className="card-section-title">
                  <i className="fa-solid fa-bullhorn"></i> Official Notices &amp; Circulars
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Session 2026–27
                </span>
              </div>
              <div>
                {notices.map((n) => {
                  const dateText = n.publishDate
                    ? new Date(n.publishDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '';
                  return (
                    <div
                      key={n._id || n.title}
                      style={{
                        background: '#fff',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1.25rem',
                        marginBottom: '1rem',
                        boxShadow: 'var(--shadow-sm)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.4rem',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            background: '#ecfdf5',
                            color: 'var(--primary)',
                            padding: '0.2rem 0.6rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid #a7f3d0',
                          }}
                        >
                          {n.category}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <i className="fa-regular fa-clock"></i> {dateText}
                        </span>
                      </div>
                      <h4
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: 800,
                          color: 'var(--primary-dark)',
                          marginBottom: '0.35rem',
                        }}
                      >
                        {n.title}
                      </h4>
                      {n.description && (
                        <p
                          style={{
                            fontSize: '0.88rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.5,
                          }}
                        >
                          {n.description}
                        </p>
                      )}
                      {n.driveViewLink && (
                        <a
                          href={n.driveViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                          style={{ marginTop: '0.5rem' }}
                        >
                          View Circular <i className="fa-solid fa-arrow-up-right-from-square"></i>
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>

      {toast && (
        <div
          className="portal-toast"
          style={!toast.isSuccess ? { background: '#991b1b' } : undefined}
        >
          <i
            className={`fa-solid fa-${toast.isSuccess ? 'circle-check' : 'circle-exclamation'}`}
          ></i>{' '}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
