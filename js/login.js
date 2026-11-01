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
      if (authTitle) authTitle.textContent = 'Admin Console Sign In';
      if (authSubtitle) authSubtitle.textContent = 'Authorized school counselors & administration only';
      if (usernameLabel) usernameLabel.textContent = 'Administrator Username or Staff Email';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. admin@nalandaschool.edu';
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

  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const resetIdentifier = document.getElementById('resetIdentifier')?.value.trim();
      alert(`Password reset instructions have been sent to the registered mobile / email for: ${resetIdentifier}`);
      if (forgotModal) forgotModal.classList.remove('open');
    });
  }

  // --- 6. Form Submission ---
  if (mainLoginForm) {
    mainLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();

      if (activeCategory === 'student') {
        // Redirect straight to the Student Dashboard view in portal.html
        window.location.href = 'portal.html?view=dashboard';
      } else {
        alert('Welcome, Administrator! Logging in to Nalanda Concept School Management Desk.');
        window.location.href = 'portal.html?view=dashboard';
      }
    });
  }

  // Initialize with student defaults
  setCategory('student');

});
