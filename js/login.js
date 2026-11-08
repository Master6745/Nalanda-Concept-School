/**
 * NALANDA CONCEPT SCHOOL - PORTAL LOGIN JAVASCRIPT
 * Categories: Student vs Admin
 * Features: Hide/Show Username, Hide/Show Password, Forgot Password Modal
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- Elements ---
  const btnCategoryStudent = document.getElementById('btnCategoryStudent');
  const btnCategoryAdmin = document.getElementById('btnCategoryAdmin');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const usernameLabel = document.getElementById('usernameLabel');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const btnTogglePassword = document.getElementById('btnTogglePassword');
  const btnForgotPassword = document.getElementById('btnForgotPassword');
  const forgotModal = document.getElementById('forgotModal');
  const btnCloseForgotModal = document.getElementById('btnCloseForgotModal');
  const forgotForm = document.getElementById('forgotForm');
  const mainLoginForm = document.getElementById('mainLoginForm');

  let activeCategory = 'student'; // 'student' or 'admin'

  // --- 1. Category Switcher (Student vs Admin) ---
  function setCategory(category) {
    activeCategory = category;

    if (category === 'student') {
      btnCategoryStudent.classList.add('active');
      btnCategoryAdmin.classList.remove('active');
      if (authTitle) authTitle.textContent = 'Student Portal Sign In';
      if (authSubtitle) authSubtitle.textContent = 'Enter your student credentials to view your dashboard';
      if (usernameLabel) usernameLabel.textContent = 'Admission No. or Registered Phone Number';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. NCS-2026-1001 or 9876543210';
      }
    } else {
      btnCategoryAdmin.classList.add('active');
      btnCategoryStudent.classList.remove('active');
      if (authTitle) authTitle.textContent = 'Admin & Faculty Sign In';
      if (authSubtitle) authSubtitle.textContent = 'Authorized school administration & faculty members';
      if (usernameLabel) usernameLabel.textContent = 'Administrator Email, Teacher ID, or Phone';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. admin@nalandaschool.edu or TCH-2026-101';
      }
    }
  }

  if (btnCategoryStudent) {
    btnCategoryStudent.addEventListener('click', () => setCategory('student'));
  }

  if (btnCategoryAdmin) {
    btnCategoryAdmin.addEventListener('click', () => setCategory('admin'));
  }

  // --- 2. Hide / Show Password Eye Toggle ---
  if (btnTogglePassword && loginPassword) {
    btnTogglePassword.addEventListener('click', () => {
      if (loginPassword.type === 'password') {
        loginPassword.type = 'text';
        btnTogglePassword.innerHTML = '<i class="fa-solid fa-eye"></i>';
        btnTogglePassword.setAttribute('title', 'Hide password');
      } else {
        loginPassword.type = 'password';
        btnTogglePassword.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
        btnTogglePassword.setAttribute('title', 'Show password');
      }
    });
  }

  // --- 3. Mobile OTP Password Recovery Flow ---
  const forgotStep1 = document.getElementById('forgotStep1');
  const forgotStep2 = document.getElementById('forgotStep2');
  const forgotStep1Form = document.getElementById('forgotStep1Form');
  const forgotStep2Form = document.getElementById('forgotStep2Form');
  const forgotAlertBox = document.getElementById('forgotAlertBox');
  const forgotAlertText = document.getElementById('forgotAlertText');
  const btnSendOtp = document.getElementById('btnSendOtp');
  const btnVerifyReset = document.getElementById('btnVerifyReset');
  const btnBackToStep1 = document.getElementById('btnBackToStep1');
  const btnResendOtp = document.getElementById('btnResendOtp');
  const resendTimerText = document.getElementById('resendTimerText');
  const maskedPhoneText = document.getElementById('maskedPhoneText');
  const devOtpBadge = document.getElementById('devOtpBadge');
  const devOtpValue = document.getElementById('devOtpValue');
  const btnToggleResetNewPassword = document.getElementById('btnToggleResetNewPassword');
  const resetNewPassword = document.getElementById('resetNewPassword');

  let currentResetIdentifier = '';
  let resendCountdownTimer = null;

  function showForgotError(msg) {
    if (forgotAlertBox && forgotAlertText) {
      forgotAlertText.textContent = msg;
      forgotAlertBox.style.display = 'block';
    }
  }

  function hideForgotError() {
    if (forgotAlertBox) forgotAlertBox.style.display = 'none';
  }

  function resetForgotModal() {
    hideForgotError();
    if (forgotStep1) forgotStep1.style.display = 'block';
    if (forgotStep2) forgotStep2.style.display = 'none';
    if (devOtpBadge) devOtpBadge.style.display = 'none';
    if (resendCountdownTimer) clearInterval(resendCountdownTimer);
    if (btnResendOtp) {
      btnResendOtp.disabled = false;
      if (resendTimerText) resendTimerText.textContent = 'Resend OTP';
    }
    const resetOtp = document.getElementById('resetOtp');
    const resetConfirmPassword = document.getElementById('resetConfirmPassword');
    if (resetOtp) resetOtp.value = '';
    if (resetNewPassword) resetNewPassword.value = '';
    if (resetConfirmPassword) resetConfirmPassword.value = '';
  }

  function startResendTimer() {
    if (!btnResendOtp || !resendTimerText) return;
    let secondsLeft = 60;
    btnResendOtp.disabled = true;
    resendTimerText.textContent = `Resend in ${secondsLeft}s`;

    if (resendCountdownTimer) clearInterval(resendCountdownTimer);
    resendCountdownTimer = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        clearInterval(resendCountdownTimer);
        btnResendOtp.disabled = false;
        resendTimerText.textContent = 'Resend OTP';
      } else {
        resendTimerText.textContent = `Resend in ${secondsLeft}s`;
      }
    }, 1000);
  }

  if (btnForgotPassword && forgotModal) {
    btnForgotPassword.addEventListener('click', (e) => {
      e.preventDefault();
      resetForgotModal();
      forgotModal.classList.add('open');
      document.getElementById('resetIdentifier')?.focus();
    });
  }

  if (btnCloseForgotModal && forgotModal) {
    btnCloseForgotModal.addEventListener('click', () => {
      forgotModal.classList.remove('open');
      resetForgotModal();
    });
  }

  if (forgotModal) {
    forgotModal.addEventListener('click', (e) => {
      if (e.target === forgotModal) {
        forgotModal.classList.remove('open');
        resetForgotModal();
      }
    });
  }

  // Toggle eye on new password in modal
  if (btnToggleResetNewPassword && resetNewPassword) {
    btnToggleResetNewPassword.addEventListener('click', () => {
      if (resetNewPassword.type === 'password') {
        resetNewPassword.type = 'text';
        btnToggleResetNewPassword.innerHTML = '<i class="fa-solid fa-eye"></i>';
      } else {
        resetNewPassword.type = 'password';
        btnToggleResetNewPassword.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
      }
    });
  }

  // Go back to Step 1
  if (btnBackToStep1) {
    btnBackToStep1.addEventListener('click', () => {
      hideForgotError();
      if (forgotStep1) forgotStep1.style.display = 'block';
      if (forgotStep2) forgotStep2.style.display = 'none';
    });
  }

  // API base URL (uses current origin if served by express, else localhost:5000)
  const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';

  // STEP 1: Send OTP handler
  if (forgotStep1Form) {
    forgotStep1Form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideForgotError();
      const identifierInput = document.getElementById('resetIdentifier');
      const identifierVal = identifierInput?.value.trim();
      if (!identifierVal) return;

      const originalBtnHtml = btnSendOtp?.innerHTML;
      if (btnSendOtp) {
        btnSendOtp.disabled = true;
        btnSendOtp.innerHTML = '<span>Sending OTP...</span> <i class="fa-solid fa-spinner fa-spin"></i>';
      }

      try {
        const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: identifierVal }),
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showForgotError(data.message || 'Could not send OTP. Please check your credentials.');
          return;
        }

        // OTP sent successfully
        currentResetIdentifier = identifierVal;
        if (maskedPhoneText) maskedPhoneText.textContent = data.maskedPhone || 'registered mobile';
        
        // Show dev OTP pill if running in local/test mode
        if (data.devOtp && devOtpBadge && devOtpValue) {
          devOtpValue.textContent = data.devOtp;
          devOtpBadge.style.display = 'flex';
        } else if (devOtpBadge) {
          devOtpBadge.style.display = 'none';
        }

        // Switch to Step 2
        if (forgotStep1) forgotStep1.style.display = 'none';
        if (forgotStep2) forgotStep2.style.display = 'block';
        startResendTimer();
        document.getElementById('resetOtp')?.focus();
      } catch (err) {
        showForgotError('Server connection error. Please make sure the portal backend is running.');
      } finally {
        if (btnSendOtp) {
          btnSendOtp.disabled = false;
          btnSendOtp.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  // Resend OTP button
  if (btnResendOtp) {
    btnResendOtp.addEventListener('click', async () => {
      if (!currentResetIdentifier || btnResendOtp.disabled) return;
      hideForgotError();
      const originalText = resendTimerText.textContent;
      resendTimerText.textContent = 'Sending...';

      try {
        const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: currentResetIdentifier }),
        });
        const data = await res.json();
        if (data.success) {
          if (data.devOtp && devOtpValue) devOtpValue.textContent = data.devOtp;
          startResendTimer();
        } else {
          showForgotError(data.message || 'Failed to resend OTP.');
          resendTimerText.textContent = originalText;
        }
      } catch (err) {
        showForgotError('Connection error while resending OTP.');
        resendTimerText.textContent = originalText;
      }
    });
  }

  // STEP 2: Verify OTP & Reset Password handler
  if (forgotStep2Form) {
    forgotStep2Form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideForgotError();

      const otp = document.getElementById('resetOtp')?.value.trim();
      const newPass = document.getElementById('resetNewPassword')?.value;
      const confirmPass = document.getElementById('resetConfirmPassword')?.value;

      if (!otp || otp.length !== 6) {
        showForgotError('Please enter the 6-digit verification OTP.');
        return;
      }

      if (!newPass || newPass.length < 6) {
        showForgotError('New password must be at least 6 characters long.');
        return;
      }

      if (newPass !== confirmPass) {
        showForgotError('Passwords do not match. Please re-enter.');
        return;
      }

      const originalBtnHtml = btnVerifyReset?.innerHTML;
      if (btnVerifyReset) {
        btnVerifyReset.disabled = true;
        btnVerifyReset.innerHTML = '<span>Resetting Password...</span> <i class="fa-solid fa-spinner fa-spin"></i>';
      }

      try {
        const res = await fetch(`${API_BASE}/api/auth/verify-reset-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: currentResetIdentifier,
            otp,
            newPassword: newPass,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          showForgotError(data.message || 'OTP verification failed. Please check the code.');
          return;
        }

        // Success!
        forgotModal.classList.remove('open');
        resetForgotModal();

        // Pre-fill username on main login form
        if (loginUsername) loginUsername.value = currentResetIdentifier;
        if (loginPassword) loginPassword.value = '';

        // Show green success alert on main login card
        if (loginAlertBox && loginAlertText) {
          loginAlertBox.style.background = '#ecfdf5';
          loginAlertBox.style.borderColor = '#10b981';
          loginAlertBox.style.color = '#065f46';
          loginAlertText.innerHTML = `<i class="fa-solid fa-circle-check" style="color: #10b981;"></i> <strong>Password Reset Successful!</strong> Please log in with your new password.`;
          loginAlertBox.style.display = 'block';
        } else {
          alert('Password successfully reset! You can now log in with your new password.');
        }

        loginPassword?.focus();
      } catch (err) {
        showForgotError('Connection error while resetting password. Please try again.');
      } finally {
        if (btnVerifyReset) {
          btnVerifyReset.disabled = false;
          btnVerifyReset.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  const loginAlertBox = document.getElementById('loginAlertBox');
  const loginAlertText = document.getElementById('loginAlertText');

  function showError(msg) {
    if (loginAlertBox && loginAlertText) {
      loginAlertText.textContent = msg;
      loginAlertBox.style.display = 'block';
    } else {
      alert(msg);
    }
  }

  function hideError() {
    if (loginAlertBox) loginAlertBox.style.display = 'none';
  }

  // Hide error on typing
  if (loginUsername) loginUsername.addEventListener('input', hideError);
  if (loginPassword) loginPassword.addEventListener('input', hideError);

  // --- 6. Form Submission (Strict MongoDB Authentication) ---
  if (mainLoginForm) {
    mainLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();

      const username = loginUsername.value.trim();
      const password = loginPassword.value;
      const submitBtn = mainLoginForm.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Verifying...</span>';
      }

      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            password,
            role: activeCategory,
          }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          // Store session token and user info
          if (data.token) localStorage.setItem('ncs_token', data.token);
          if (data.user) localStorage.setItem('ncs_user', JSON.stringify(data.user));
          if (data.student) localStorage.setItem('ncs_student', JSON.stringify(data.student));
          if (data.teacher) localStorage.setItem('ncs_teacher', JSON.stringify(data.teacher));

          if (data.user && (data.user.role === 'admin' || data.user.role === 'teacher')) {
            window.location.href = 'admin.html';
          } else {
            window.location.href = 'portal.html?view=dashboard';
          }
        } else {
          showError(data.message || 'Invalid username or password. Please check your credentials.');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
        }
      } catch (networkError) {
        console.error('Backend server connection error:', networkError);
        showError('Cannot connect to authentication server! Please ensure your backend server is running: cd server && npm start');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  // Initialize with student defaults
  setCategory('student');

});
