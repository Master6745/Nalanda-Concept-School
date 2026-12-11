import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function ForgotPasswordModal({ open, onClose, onResetSuccess }) {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('+91 ******0000');
  const [devOtp, setDevOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep(1);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setDevOtp('');
      setErrorMsg('');
      setResendSeconds(0);
    }
  }, [open]);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  if (!open) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleaned = identifier.trim();
    if (!cleaned) return;
    setErrorMsg('');
    setSendingOtp(true);

    try {
      const data = await apiRequest('/api/auth/send-otp', {
        method: 'POST',
        body: { identifier: cleaned },
      });
      setMaskedPhone(data.maskedPhone || 'registered mobile');
      setDevOtp(data.devOtp || '');
      setStep(2);
      setResendSeconds(60);
    } catch (err) {
      setErrorMsg(err.message || 'Could not send OTP. Please check your credentials.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!identifier.trim() || resendSeconds > 0) return;
    setErrorMsg('');
    try {
      const data = await apiRequest('/api/auth/send-otp', {
        method: 'POST',
        body: { identifier: identifier.trim() },
      });
      if (data.devOtp) setDevOtp(data.devOtp);
      setResendSeconds(60);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to resend OTP.');
    }
  };

  const handleVerifyReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg('Please enter the 6-digit verification OTP.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    setVerifying(true);
    try {
      await apiRequest('/api/auth/verify-reset-otp', {
        method: 'POST',
        body: {
          identifier: identifier.trim(),
          otp: cleanOtp,
          newPassword,
        },
      });
      onResetSuccess?.(identifier.trim());
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'OTP verification failed. Please check the code.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="forgot-modal-backdrop open"
      id="forgotModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="forgot-modal-box">
        <div className="forgot-modal-header">
          <h3 className="forgot-modal-title">
            <i className="fa-solid fa-mobile-screen-button" style={{ color: '#d97706' }}></i> Mobile
            OTP Password Reset
          </h3>
          <button
            type="button"
            className="btn-close-modal"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              background: '#fee2e2',
              border: '1.5px solid #f87171',
              color: '#991b1b',
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 600,
              marginBottom: '1rem',
            }}
          >
            <i className="fa-solid fa-circle-exclamation"></i>{' '}
            <span style={{ marginLeft: '0.35rem' }}>{errorMsg}</span>
          </div>
        )}

        {step === 1 ? (
          <div id="forgotStep1">
            <p className="forgot-desc">
              Enter your registered <strong>Admission Number</strong> or{' '}
              <strong>Mobile Number</strong>. We will send a secure 6-digit verification OTP to the registered mobile.
            </p>

            <form onSubmit={handleSendOtp}>
              <div className="login-form-group">
                <label className="login-field-label" htmlFor="resetIdentifier">
                  Admission No. or Registered Phone <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <div className="input-with-toggle-wrap">
                  <i className="fa-solid fa-id-card input-icon-leading"></i>
                  <input
                    type="text"
                    id="resetIdentifier"
                    className="login-text-input"
                    style={{ paddingRight: '1rem' }}
                    placeholder="e.g. 6745 or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-submit-login"
                style={{ padding: '0.75rem' }}
                disabled={sendingOtp}
              >
                {sendingOtp ? (
                  <>
                    <span>Sending OTP...</span> <i className="fa-solid fa-spinner fa-spin"></i>
                  </>
                ) : (
                  <>
                    <span>Send Verification OTP</span>
                    <i className="fa-solid fa-paper-plane"></i>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div id="forgotStep2">
            <div className="otp-badge-notice">
              <i
                className="fa-solid fa-shield-halved"
                style={{ fontSize: '1.1rem', color: '#16a34a' }}
              ></i>
              <span>
                OTP sent to: <strong>{maskedPhone}</strong>
              </span>
            </div>

            {devOtp && (
              <div className="dev-otp-pill" style={{ display: 'flex' }}>
                <i className="fa-solid fa-code"></i>
                <span>
                  Dev Mode OTP: <strong>{devOtp}</strong>
                </span>
              </div>
            )}

            <form onSubmit={handleVerifyReset}>
              <div className="login-form-group">
                <label className="login-field-label" htmlFor="resetOtp">
                  Enter 6-Digit OTP <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <div className="input-with-toggle-wrap">
                  <i className="fa-solid fa-key input-icon-leading"></i>
                  <input
                    type="text"
                    id="resetOtp"
                    className="login-text-input"
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    autoFocus
                    style={{
                      letterSpacing: '0.25rem',
                      fontWeight: 700,
                      fontSize: '1.1rem',
                      paddingRight: '1rem',
                    }}
                  />
                </div>
              </div>

              <div className="login-form-group">
                <label className="login-field-label" htmlFor="resetNewPassword">
                  New Password <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <div className="input-with-toggle-wrap">
                  <i className="fa-solid fa-lock input-icon-leading"></i>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    id="resetNewPassword"
                    className="login-text-input has-eye"
                    placeholder="At least 6 characters"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn-password-eye"
                    title="Show or hide password"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                  >
                    <i className={`fa-solid ${showNewPassword ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                  </button>
                </div>
              </div>

              <div className="login-form-group">
                <label className="login-field-label" htmlFor="resetConfirmPassword">
                  Confirm New Password <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <div className="input-with-toggle-wrap">
                  <i className="fa-solid fa-lock-open input-icon-leading"></i>
                  <input
                    type="password"
                    id="resetConfirmPassword"
                    className="login-text-input"
                    placeholder="Re-enter new password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    style={{ paddingRight: '1rem' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-submit-login"
                style={{ padding: '0.75rem' }}
                disabled={verifying}
              >
                {verifying ? (
                  <>
                    <span>Resetting Password...</span> <i className="fa-solid fa-spinner fa-spin"></i>
                  </>
                ) : (
                  <>
                    <span>Reset Password &amp; Sign In</span>
                    <i className="fa-solid fa-check-double"></i>
                  </>
                )}
              </button>

              <div className="otp-actions-row">
                <button
                  type="button"
                  className="btn-link-action"
                  onClick={() => {
                    setErrorMsg('');
                    setStep(1);
                  }}
                >
                  <i className="fa-solid fa-arrow-left"></i> Change ID / Number
                </button>
                <button
                  type="button"
                  className="btn-link-action"
                  disabled={resendSeconds > 0}
                  onClick={handleResendOtp}
                >
                  <i className="fa-solid fa-rotate-right"></i>{' '}
                  <span>{resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
