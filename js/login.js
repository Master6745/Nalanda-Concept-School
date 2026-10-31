/**
 * NALANDA CONCEPT SCHOOL - ADMISSIONS LOGIN & DASHBOARD SCRIPT
 * Dual Auth Switcher, Live Demo Autofill & Dashboard Views
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- 1. Tab Switcher (Parent vs Staff) ---
  const tabParent = document.getElementById('tabParent');
  const tabStaff = document.getElementById('tabStaff');
  const panelParent = document.getElementById('panelParent');
  const panelStaff = document.getElementById('panelStaff');

  if (tabParent && tabStaff) {
    tabParent.addEventListener('click', () => {
      tabParent.classList.add('active');
      tabStaff.classList.remove('active');
      if (panelParent) panelParent.classList.add('active');
      if (panelStaff) panelStaff.classList.remove('active');
    });

    tabStaff.addEventListener('click', () => {
      tabStaff.classList.add('active');
      tabParent.classList.remove('active');
      if (panelStaff) panelStaff.classList.add('active');
      if (panelParent) panelParent.classList.remove('active');
    });
  }

  // --- 2. Demo Autofill Helpers ---
  const btnDemoParent = document.getElementById('btnDemoParent');
  const btnDemoStaff = document.getElementById('btnDemoStaff');

  if (btnDemoParent) {
    btnDemoParent.addEventListener('click', () => {
      const parentIdInput = document.getElementById('parentAppId');
      const parentDobInput = document.getElementById('parentDob');
      const lastId = localStorage.getItem('ncs_last_app_id') || 'NCS-2026-4891';
      
      if (parentIdInput) parentIdInput.value = lastId;
      if (parentDobInput) parentDobInput.value = '2015-08-14';
    });
  }

  if (btnDemoStaff) {
    btnDemoStaff.addEventListener('click', () => {
      const staffEmailInput = document.getElementById('staffEmail');
      const staffPasswordInput = document.getElementById('staffPassword');
      
      if (staffEmailInput) staffEmailInput.value = 'admissions@nalandaschool.edu';
      if (staffPasswordInput) staffPasswordInput.value = 'Admin@NCS2026';
    });
  }

  // --- 3. Parent Login & Dashboard Transition ---
  const parentLoginForm = document.getElementById('parentLoginForm');
  const parentDashboardView = document.getElementById('parentDashboardView');
  const authContainer = document.getElementById('authContainer');
  const dashStudentName = document.getElementById('dashStudentName');
  const dashAppId = document.getElementById('dashAppId');
  const dashGrade = document.getElementById('dashGrade');

  if (parentLoginForm) {
    parentLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const enteredId = document.getElementById('parentAppId')?.value.trim() || 'NCS-2026-4891';
      const storedName = localStorage.getItem('ncs_last_app_name') || 'Aarav Sharma';
      const storedGrade = localStorage.getItem('ncs_last_app_grade') || 'Grade 5';

      if (dashStudentName) dashStudentName.textContent = storedName;
      if (dashAppId) dashAppId.textContent = enteredId.toUpperCase();
      if (dashGrade) dashGrade.textContent = storedGrade;

      // Switch views
      if (authContainer) authContainer.style.display = 'none';
      if (parentDashboardView) parentDashboardView.classList.add('active');
    });
  }

  // --- 4. Staff Login & Admin Console Transition ---
  const staffLoginForm = document.getElementById('staffLoginForm');
  const staffDashboardView = document.getElementById('staffDashboardView');

  if (staffLoginForm) {
    staffLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (authContainer) authContainer.style.display = 'none';
      if (staffDashboardView) staffDashboardView.classList.add('active');
    });
  }

  // --- 5. Logout Buttons ---
  const logoutButtons = document.querySelectorAll('.btn-logout');
  logoutButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (parentDashboardView) parentDashboardView.classList.remove('active');
      if (staffDashboardView) staffDashboardView.classList.remove('active');
      if (authContainer) authContainer.style.display = 'block';
    });
  });

  // --- 6. Mobile Toggle ---
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const icon = mobileToggle.querySelector('i');
      if (icon) {
        icon.classList.toggle('fa-bars');
        icon.classList.toggle('fa-xmark');
      }
    });
  }

});
