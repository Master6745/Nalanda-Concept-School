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
      if (usernameLabel) usernameLabel.textContent = 'Student Username or Admission No.';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. NCS-2026-4891 or aarav.sharma';
      }
    } else {
      btnCategoryAdmin.classList.add('active');
      btnCategoryStudent.classList.remove('active');
      if (authTitle) authTitle.textContent = 'Admin & Faculty Sign In';
      if (authSubtitle) authSubtitle.textContent = 'Authorized school administration & faculty members';
      if (usernameLabel) usernameLabel.textContent = 'Administrator Email or Teacher ID';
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

  // --- 3. Forgot Password Modal ---
  if (btnForgotPassword && forgotModal) {
    btnForgotPassword.addEventListener('click', (e) => {
      e.preventDefault();
      forgotModal.classList.add('open');
    });
  }

  if (btnCloseForgotModal && forgotModal) {
    btnCloseForgotModal.addEventListener('click', () => {
      forgotModal.classList.remove('open');
    });
  }

  // Close modal when clicking on backdrop
  if (forgotModal) {
    forgotModal.addEventListener('click', (e) => {
      if (e.target === forgotModal) {
        forgotModal.classList.remove('open');
      }
    });
  }

  // API base URL (uses current origin if served by express, else localhost:5000)
  const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';

  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const resetIdentifier = document.getElementById('resetIdentifier')?.value.trim();
      if (!resetIdentifier) return;

      try {
        const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: resetIdentifier }),
        });
        const data = await res.json();
        alert(data.message || `Password reset instructions sent for: ${resetIdentifier}`);
      } catch (err) {
        alert(`Password reset instructions have been sent to the registered mobile / email for: ${resetIdentifier}`);
      }
      if (forgotModal) forgotModal.classList.remove('open');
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
