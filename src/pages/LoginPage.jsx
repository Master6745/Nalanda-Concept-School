import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const [category, setCategory] = useState('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'error' | 'success', text: string }
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    document.title = 'Portal Sign In | Nalanda Concept School - SD EDUCATION';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);
    setSubmitting(true);

    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: {
          username: username.trim(),
          password,
          role: category,
        },
      });

      setSession({
        token: data.token,
        user: data.user,
        student: data.student || null,
        teacher: data.teacher || null,
        rememberMe,
      });

      if (data.user && (data.user.role === 'admin' || data.user.role === 'teacher')) {
        navigate('/admin');
      } else {
        navigate('/portal?view=dashboard');
      }
    } catch (err) {
      const message =
        err.status === undefined
          ? 'Cannot connect to authentication server! Please ensure your backend server is running: cd server && npm start'
          : err.message || 'Invalid username or password. Please check your credentials.';
      setAlert({ type: 'error', text: message });
      setSubmitting(false);
    }
  };

  return (
    <div className="login-body-bg">
      <header
        style={{
          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #e5ded2',
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <img
            src="/images/logo.jpg"
            alt="Logo"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '8px',
              border: '1.5px solid #e5ded2',
              padding: '2px',
              background: '#fff',
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: '0.65rem',
                fontWeight: 800,
                color: '#d97706',
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
                lineHeight: 1.1,
              }}
            >
              SD EDUCATION
            </span>
            <span
              style={{
                fontSize: '1.05rem',
                fontWeight: 900,
                color: '#0a4d2e',
                lineHeight: 1.15,
                margin: '1px 0',
              }}
            >
              NALANDA CONCEPT SCHOOL
            </span>
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                color: '#d97706',
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
                lineHeight: 1.1,
              }}
            >
              SHAPING BRIGHT FUTURE
            </span>
          </div>
        </Link>

        <Link
          to="/"
          style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: '#0a4d2e',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.45rem 0.9rem',
            borderRadius: '9999px',
            border: '1.5px solid #e5ded2',
            background: '#ffffff',
          }}
        >
          <i className="fa-solid fa-house"></i> Main Website &rarr;
        </Link>
      </header>

      <main className="login-center-wrapper">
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
                className={`category-tab-btn${category === 'student' ? ' active' : ''}`}
                aria-label="Select Student category"
                onClick={() => {
                  setCategory('student');
                  setAlert(null);
                }}
              >
                <i className="fa-solid fa-graduation-cap"></i> Student
              </button>
              <button
                type="button"
                className={`category-tab-btn${category === 'admin' ? ' active' : ''}`}
                aria-label="Select Admin category"
                onClick={() => {
                  setCategory('admin');
                  setAlert(null);
                }}
              >
                <i className="fa-solid fa-user-shield"></i> Admin
              </button>
            </div>
          </div>

          {alert && (
            <div
              style={{
                background: alert.type === 'success' ? '#ecfdf5' : '#fee2e2',
                border: `1.5px solid ${alert.type === 'success' ? '#10b981' : '#f87171'}`,
                color: alert.type === 'success' ? '#065f46' : '#991b1b',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '1.25rem',
              }}
            >
              <i
                className={`fa-solid ${
                  alert.type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'
                }`}
                style={alert.type === 'success' ? { color: '#10b981' } : undefined}
              ></i>
              <span style={{ marginLeft: '0.35rem' }}>{alert.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="login-form-group">
              <label className="login-field-label" htmlFor="loginUsername">
                <span>
                  {category === 'student'
                    ? 'Admission No. or Registered Phone Number'
                    : 'Administrator Email, Teacher ID, or Phone'}
                </span>
              </label>
              <div className="input-with-toggle-wrap">
                <i className="fa-solid fa-id-card input-icon-leading"></i>
                <input
                  type="text"
                  id="loginUsername"
                  className="login-text-input"
                  placeholder={
                    category === 'student'
                      ? 'e.g. NCS-2026-1001 or 9876543210'
                      : 'e.g. admin@nalandaschool.edu or TCH-2026-101'
                  }
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (alert) setAlert(null);
                  }}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="login-form-group">
              <label className="login-field-label" htmlFor="loginPassword">
                <span>Password</span>
              </label>
              <div className="input-with-toggle-wrap">
                <i className="fa-solid fa-lock input-icon-leading"></i>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="loginPassword"
                  className="login-text-input has-eye"
                  placeholder="Enter your secret password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (alert) setAlert(null);
                  }}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="btn-password-eye"
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <i className={`fa-solid ${showPassword ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                </button>
              </div>
            </div>

            <div className="login-aux-row">
              <label className="remember-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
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

            <button type="submit" className="btn-submit-login" disabled={submitting}>
              {submitting ? (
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
            <span>Seeking new admission? </span>
            <Link to="/admissions#apply">Online Registration 2026–27 &rarr;</Link>
          </div>
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        onResetSuccess={(resetId) => {
          setUsername(resetId);
          setPassword('');
          setAlert({
            type: 'success',
            text: 'Password Reset Successful! Please log in with your new password.',
          });
        }}
      />

      <footer
        style={{
          textAlign: 'center',
          padding: '1.25rem',
          fontSize: '0.8rem',
          color: '#526b5e',
          borderTop: '1px solid #e5ded2',
          background: 'rgba(255,255,255,0.7)',
        }}
      >
        &copy; 2026 Nalanda Concept School &bull; SD EDUCATION. All Rights Reserved. Shaping Bright Future.
      </footer>
    </div>
  );
}
