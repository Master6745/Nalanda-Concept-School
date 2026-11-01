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
  const btnToggleUsername = document.getElementById('btnToggleUsername');
  const btnTogglePassword = document.getElementById('btnTogglePassword');
  const btnDemoFill = document.getElementById('btnDemoFill');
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
      authTitle.textContent = 'Student Portal Sign In';
      authSubtitle.textContent = 'Enter your student credentials to view your dashboard';
      usernameLabel.textContent = 'Student Username or Admission No.';
      loginUsername.placeholder = 'e.g. NCS-2026-4891 or aarav.sharma';
      loginUsername.value = 'NCS-2026-4891';
      loginPassword.value = 'student123';
    } else {
      btnCategoryAdmin.classList.add('active');
      btnCategoryStudent.classList.remove('active');
      authTitle.textContent = 'Admin Console Sign In';
      authSubtitle.textContent = 'Authorized school counselors & administration only';
      usernameLabel.textContent = 'Administrator Username or Staff Email';
      loginUsername.placeholder = 'e.g. admin@nalandaschool.edu';
      loginUsername.value = 'admin@nalandaschool.edu';
      loginPassword.value = 'admin123';
    }
  }

  if (btnCategoryStudent) {
    btnCategoryStudent.addEventListener('click', () => setCategory('student'));
  }

  if (btnCategoryAdmin) {
    btnCategoryAdmin.addEventListener('click', () => setCategory('admin'));
  }

  // --- 2. Hide / Show Username Toggle ---
  if (btnToggleUsername && loginUsername) {
    btnToggleUsername.addEventListener('click', () => {
      if (loginUsername.type === 'text') {
        loginUsername.type = 'password';
        btnToggleUsername.innerHTML = '<i class="fa-solid fa-eye"></i> <span>Show</span>';
        btnToggleUsername.setAttribute('title', 'Show username characters');
      } else {
        loginUsername.type = 'text';
        btnToggleUsername.innerHTML = '<i class="fa-solid fa-eye-slash"></i> <span>Hide</span>';
        btnToggleUsername.setAttribute('title', 'Hide username characters');
      }
    });
  }

  // --- 3. Hide / Show Password Toggle ---
  if (btnTogglePassword && loginPassword) {
    btnTogglePassword.addEventListener('click', () => {
      if (loginPassword.type === 'password') {
        loginPassword.type = 'text';
        btnTogglePassword.innerHTML = '<i class="fa-solid fa-eye-slash"></i> <span>Hide</span>';
        btnTogglePassword.setAttribute('title', 'Hide password');
      } else {
        loginPassword.type = 'password';
        btnTogglePassword.innerHTML = '<i class="fa-solid fa-eye"></i> <span>Show</span>';
        btnTogglePassword.setAttribute('title', 'Show password');
      }
    });
  }

  // --- 4. 1-Click Demo Fill ---
  if (btnDemoFill) {
    btnDemoFill.addEventListener('click', () => {
      if (activeCategory === 'student') {
        loginUsername.value = 'NCS-2026-4891';
        loginPassword.value = 'student123';
      } else {
        loginUsername.value = 'admin@nalandaschool.edu';
        loginPassword.value = 'admin123';
      }
      loginUsername.focus();
    });
  }

  // --- 5. Forgot Password Modal ---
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
