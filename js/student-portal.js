/**
 * NALANDA CONCEPT SCHOOL - STUDENT PORTAL & DASHBOARD JAVASCRIPT
 * Architecture: users, students, results, fees, payments, attendance
 */

// --- Global Portal Database (Matches Exact Schema) ---
const schoolPortalData = {
  users: [
    {
      _id: "usr_001",
      username: "aarav.sharma",
      password_hash: "student123",
      role: "student"
    },
    {
      _id: "usr_admin",
      username: "admin@nalandaschool.edu",
      password_hash: "admin123",
      role: "admin"
    }
  ],
  students: [
    {
      user_id: "usr_001",
      admission_number: "NCS-2026-4891",
      name: "Aarav Sharma",
      profile_photo: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80",
      class: "Grade 5",
      section: "Section A (Aryabhata Wing)",
      roll_number: 12,
      dob: "14 Aug 2015",
      parent_details: {
        father_name: "Sri Ramesh Sharma",
        father_occupation: "Senior Officer",
        mother_name: "Smt. Sunita Sharma",
        mother_occupation: "Academician",
        contact_phone: "+91 94310 98765",
        email: "ramesh.sharma@example.com"
      },
      address: "Room 204, Nalanda Residential Wing (Silao House), Rajgir Campus, Bihar – 803116"
    }
  ],
  results: [
    {
      student_id: "NCS-2026-4891",
      examination: "Term 1 Conceptual Assessment 2026",
      subjects: [
        { name: "Mathematics & Vedic Logic", max_marks: 100, obtained_marks: 96, grade: "A1" },
        { name: "Science & Experiential STEM", max_marks: 100, obtained_marks: 94, grade: "A1" },
        { name: "English Language & Literature", max_marks: 100, obtained_marks: 89, grade: "A2" },
        { name: "Social Sciences & Bihar Heritage", max_marks: 100, obtained_marks: 91, grade: "A1" },
        { name: "Hindi / Classical Sanskrit", max_marks: 100, obtained_marks: 92, grade: "A1" },
        { name: "Computer & Robotics Coding", max_marks: 100, obtained_marks: 98, grade: "A1" }
      ],
      total_marks: 600,
      obtained_marks: 560,
      percentage: 93.33,
      overall_grade: "A1 (Distinction)"
    },
    {
      student_id: "NCS-2026-4891",
      examination: "Periodic Assessment 1 (Unit Test)",
      subjects: [
        { name: "Mathematics & Reasoning", max_marks: 50, obtained_marks: 48, grade: "A1" },
        { name: "General Science & Experimentation", max_marks: 50, obtained_marks: 47, grade: "A1" },
        { name: "English Comprehension & Grammar", max_marks: 50, obtained_marks: 45, grade: "A1" },
        { name: "Social Studies & Geography", max_marks: 50, obtained_marks: 46, grade: "A1" },
        { name: "Hindi Bhasha & Sahitya", max_marks: 50, obtained_marks: 44, grade: "A2" },
        { name: "Applied Coding & Scratch Labs", max_marks: 50, obtained_marks: 49, grade: "A1" }
      ],
      total_marks: 300,
      obtained_marks: 279,
      percentage: 93.00,
      overall_grade: "A1 (Distinction)"
    },
    {
      student_id: "NCS-2026-4891",
      examination: "STEM Hands-on Practical & Lab Evaluation",
      subjects: [
        { name: "Robotics Circuit Design & Assembly", max_marks: 50, obtained_marks: 49, grade: "A1" },
        { name: "Microscope & Biological Specimen Viva", max_marks: 50, obtained_marks: 46, grade: "A1" },
        { name: "Vedic Math Speed Arithmetic", max_marks: 50, obtained_marks: 48, grade: "A1" },
        { name: "Environmental Science Field Project", max_marks: 50, obtained_marks: 47, grade: "A1" }
      ],
      total_marks: 200,
      obtained_marks: 190,
      percentage: 95.00,
      overall_grade: "A1 (Outstanding)"
    }
  ],
  fees: [
    {
      student_id: "NCS-2026-4891",
      total_fee: 36000,
      paid_amount: 27000,
      pending_amount: 9000,
      due_date: "15 Nov 2026",
      status: "Partially Paid"
    }
  ],
  payments: [
    {
      student_id: "NCS-2026-4891",
      transaction_id: "TXN-2026-89104",
      amount: 15000,
      payment_date: "10 Jul 2026",
      status: "Success",
      method: "Online UPI",
      term: "Term 1 Composite Tuition & Hostel Boarding"
    },
    {
      student_id: "NCS-2026-4891",
      transaction_id: "TXN-2026-64219",
      amount: 12000,
      payment_date: "05 Sep 2026",
      status: "Success",
      method: "HDFC Payment Gateway",
      term: "Term 2 Tuition, STEM Labs & Activities"
    }
  ],
  attendance: [
    {
      student_id: "NCS-2026-4891",
      date: "Academic Session 2026–27",
      total_working_days: 120,
      days_present: 114,
      days_absent: 4,
      leave_days: 2,
      percentage: 95.0,
      status: "Regular & Good Standing"
    }
  ],
  notices: [
    {
      id: "NTC-01",
      date: "28 Oct 2026",
      title: "Inter-School Science & Robotics Exhibition 2026",
      category: "Academic & STEM",
      description: "Students of Grades 4 to 10 are invited to register prototypes at the Ramanujan STEM Lab."
    },
    {
      id: "NTC-02",
      date: "24 Oct 2026",
      title: "Residential Hostel Parent Visiting Weekend",
      category: "Hostel & Boarding",
      description: "Parents may visit campus between 10:00 AM and 4:00 PM on Sunday. Advance gate pass issued in portal."
    },
    {
      id: "NTC-03",
      date: "18 Oct 2026",
      title: "Term 2 Formative Assessment Schedule Announced",
      category: "Examinations",
      description: "Conceptual formative tests commence from 20th November. Download subject syllabus from Results tab."
    }
  ]
};

document.addEventListener('DOMContentLoaded', () => {

  const loginSection = document.getElementById('loginSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const studentLoginForm = document.getElementById('studentLoginForm');
  const btnDemoLogin = document.getElementById('btnDemoLogin');
  const btnSignoutHeader = document.getElementById('btnSignoutHeader');

  // Active student pointer
  let currentStudent = schoolPortalData.students[0];
  let currentResultsList = schoolPortalData.results;
  let currentFees = schoolPortalData.fees[0];
  let currentPayments = schoolPortalData.payments;
  let currentAttendance = schoolPortalData.attendance[0];

  // --- Render Dashboard UI with Data ---
  function renderStudentDashboard() {
    // Top Bar Right
    const headerName = document.getElementById('headerStudentName');
    const headerGrade = document.getElementById('headerStudentGrade');
    const headerPhoto = document.getElementById('headerStudentPhoto');

    if (headerName) headerName.textContent = currentStudent.name;
    if (headerGrade) headerGrade.textContent = `${currentStudent.class} &bull; Roll #${currentStudent.roll_number}`;
    if (headerPhoto) headerPhoto.src = currentStudent.profile_photo;

    // 1. WELCOME, STUDENT Header
    const welcomeTitle = document.getElementById('welcomeStudentTitle');
    const welcomeSub = document.getElementById('welcomeStudentSub');
    if (welcomeTitle) welcomeTitle.textContent = `WELCOME, ${currentStudent.name.toUpperCase()}`;
    if (welcomeSub) {
      welcomeSub.innerHTML = `
        <span><i class="fa-solid fa-graduation-cap"></i> ${currentStudent.class} - ${currentStudent.section}</span>
        <span>&bull;</span>
        <span><i class="fa-solid fa-id-card"></i> Adm No: <strong>${currentStudent.admission_number}</strong></span>
        <span>&bull;</span>
        <span class="badge-res-hostel"><i class="fa-solid fa-hotel"></i> Fully Residential Campus</span>
      `;
    }

    // 2. ATTENDANCE & FEE STATUS Row
    const attendancePercent = document.getElementById('metricAttendancePercent');
    const attendanceFill = document.getElementById('metricAttendanceFill');
    const attendanceRatio = document.getElementById('metricAttendanceRatio');
    const attendanceStatus = document.getElementById('metricAttendanceStatus');

    if (attendancePercent) attendancePercent.textContent = `${currentAttendance.percentage}%`;
    if (attendanceFill) attendanceFill.style.width = `${currentAttendance.percentage}%`;
    if (attendanceRatio) attendanceRatio.textContent = `${currentAttendance.days_present} / ${currentAttendance.total_working_days} Days Present`;
    if (attendanceStatus) attendanceStatus.textContent = currentAttendance.status;

    const feePending = document.getElementById('metricFeePending');
    const feeRatio = document.getElementById('metricFeeRatio');
    const feeDueDate = document.getElementById('metricFeeDueDate');

    if (feePending) feePending.textContent = `₹ ${currentFees.pending_amount.toLocaleString('en-IN')}`;
    if (feeRatio) feeRatio.textContent = `Paid: ₹ ${currentFees.paid_amount.toLocaleString('en-IN')} / Total: ₹ ${currentFees.total_fee.toLocaleString('en-IN')}`;
    if (feeDueDate) feeDueDate.textContent = `Due Date: ${currentFees.due_date}`;

    // 3. RECENT RESULTS (Dashboard Overview Tab)
    const latestExam = Array.isArray(currentResultsList) && currentResultsList.length > 0 ? currentResultsList[0] : (currentResultsList || {});
    const resultsHeaderScore = document.getElementById('resultsHeaderScore');
    if (resultsHeaderScore && latestExam.obtained_marks !== undefined) {
      resultsHeaderScore.innerHTML = `
        <i class="fa-solid fa-award"></i> Latest (${latestExam.examination}): <strong>${latestExam.obtained_marks} / ${latestExam.total_marks}</strong> (${latestExam.percentage}%) &bull; ${latestExam.overall_grade || 'A1'}
      `;
    }

    const resultsTableBody = document.getElementById('recentResultsTableBody');
    if (resultsTableBody && latestExam.subjects) {
      resultsTableBody.innerHTML = latestExam.subjects.map((sub, idx) => {
        const max = sub.max_marks || sub.total_marks || 100;
        return `
          <tr>
            <td><strong>0${idx + 1}.</strong> ${sub.name}</td>
            <td>${max}</td>
            <td><strong style="color: var(--primary);">${sub.obtained_marks}</strong></td>
            <td>${((sub.obtained_marks / max) * 100).toFixed(1)}%</td>
            <td><span class="badge-grade ${(sub.grade || 'a1').toLowerCase()}">${sub.grade || 'A1'}</span></td>
          </tr>
        `;
      }).join('');
    }

    // 4. DETAILED EXAMS SECTION (Click to Expand / View Detailed Results)
    const allExamsContainer = document.getElementById('allExamsContainer');
    if (allExamsContainer) {
      const exams = Array.isArray(currentResultsList) ? currentResultsList : [currentResultsList];
      allExamsContainer.innerHTML = exams.map((exam, examIdx) => {
        const gradeStr = exam.overall_grade || 'A1';
        const gradeClass = gradeStr.slice(0, 2).toLowerCase();
        return `
          <div class="exam-result-card" id="examCard_${examIdx}">
            <!-- Clickable Exam Heading: Details are hidden until clicked -->
            <div class="exam-card-header" title="Click to view detailed marksheet" role="button" tabindex="0">
              <h3 class="exam-heading-title">
                <i class="fa-solid fa-book-open-reader"></i>
                <span>${exam.examination}</span>
              </h3>
              <div class="exam-score-pills">
                <span class="exam-pill-item"><i class="fa-solid fa-calculator"></i> Total: <strong>${exam.obtained_marks} / ${exam.total_marks}</strong></span>
                <span class="exam-pill-item"><i class="fa-solid fa-percent"></i> <strong>${exam.percentage}%</strong></span>
                <span class="badge-grade ${gradeClass}" style="padding: 0.35rem 0.75rem; font-size: 0.84rem;">
                  ${gradeStr}
                </span>
                <span class="exam-toggle-hint">
                  <span class="toggle-text">View Details</span>
                  <i class="fa-solid fa-chevron-down exam-toggle-arrow"></i>
                </span>
              </div>
            </div>

            <!-- Detailed Result Table: Hidden by default, visible only after clicking -->
            <div class="exam-card-body">
              <div class="table-responsive" style="box-shadow: none; margin: 0;">
                <table class="portal-data-table">
                  <thead>
                    <tr>
                      <th style="width: 8%;">S.No</th>
                      <th>Subject Name</th>
                      <th style="width: 15%;">Max Marks</th>
                      <th style="width: 15%;">Marks Obtained</th>
                      <th style="width: 15%;">Percentage</th>
                      <th style="width: 15%;">Grade Awarded</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(exam.subjects || []).map((s, sIdx) => {
                      const max = s.max_marks || s.total_marks || 100;
                      const pct = ((s.obtained_marks / max) * 100).toFixed(1);
                      const gr = s.grade || 'A1';
                      return `
                        <tr>
                          <td><strong>0${sIdx + 1}</strong></td>
                          <td><strong>${s.name}</strong></td>
                          <td>${max}</td>
                          <td><strong style="color: var(--primary); font-size: 0.98rem;">${s.obtained_marks}</strong></td>
                          <td>${pct}%</td>
                          <td><span class="badge-grade ${gr.toLowerCase()}">${gr}</span></td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>

              <!-- Exam Summary Footer -->
              <div class="exam-summary-footer">
                <div>
                  <span style="color: var(--text-muted); font-size: 0.8rem; text-transform: uppercase; font-weight: 700;">Result Status: </span>
                  <span style="color: #059669; font-weight: 800;"><i class="fa-solid fa-circle-check"></i> PASSED WITH DISTINCTION</span>
                </div>
                <div style="font-weight: 700; color: var(--primary-dark);">
                  Aggregate: ${exam.obtained_marks} / ${exam.total_marks} (${exam.percentage}%) &bull; ${gradeStr}
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('');

      // Attach click event listeners to toggle details on click
      allExamsContainer.querySelectorAll('.exam-card-header').forEach(header => {
        const toggleAccordion = () => {
          const card = header.closest('.exam-result-card');
          if (!card) return;
          const isExpanded = card.classList.toggle('expanded');
          const toggleText = card.querySelector('.toggle-text');
          if (toggleText) {
            toggleText.textContent = isExpanded ? 'Hide Details' : 'View Details';
          }
        };

        header.addEventListener('click', toggleAccordion);
        header.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleAccordion();
          }
        });
      });
    }

    // 4. PAYMENT HISTORY Section
    const paymentsTableBody = document.getElementById('paymentHistoryTableBody');
    if (paymentsTableBody) {
      paymentsTableBody.innerHTML = currentPayments.map(p => `
        <tr>
          <td><code style="font-weight: 700; color: var(--primary);">${p.transaction_id}</code></td>
          <td>${p.payment_date}</td>
          <td>${p.term}</td>
          <td><strong>₹ ${p.amount.toLocaleString('en-IN')}</strong></td>
          <td>${p.method}</td>
          <td><span class="badge-txn-success"><i class="fa-solid fa-circle-check"></i> ${p.status}</span></td>
          <td>
            <button type="button" class="btn-print-receipt" onclick="alert('Printing official fee receipt for ${p.transaction_id}...');">
              <i class="fa-solid fa-print"></i> Receipt
            </button>
          </td>
        </tr>
      `).join('');
    }

    // 5. Populate Profile Tab
    const profName = document.getElementById('profName');
    const profAdm = document.getElementById('profAdm');
    const profClass = document.getElementById('profClass');
    const profRoll = document.getElementById('profRoll');
    const profDob = document.getElementById('profDob');
    const profFather = document.getElementById('profFather');
    const profMother = document.getElementById('profMother');
    const profPhone = document.getElementById('profPhone');
    const profEmail = document.getElementById('profEmail');
    const profAddress = document.getElementById('profAddress');
    const profPhoto = document.getElementById('profPhoto');

    if (profName) profName.textContent = currentStudent.name;
    if (profAdm) profAdm.textContent = currentStudent.admission_number;
    if (profClass) profClass.textContent = currentStudent.class;
    if (profRoll) profRoll.textContent = currentStudent.roll_number;
    if (profDob) profDob.textContent = currentStudent.dob;
    if (profFather) profFather.textContent = currentStudent.parent_details.father_name;
    if (profMother) profMother.textContent = currentStudent.parent_details.mother_name;
    if (profPhone) profPhone.textContent = currentStudent.parent_details.contact_phone;
    if (profEmail) profEmail.textContent = currentStudent.parent_details.email;
    if (profAddress) profAddress.textContent = currentStudent.address;
    if (profPhoto) profPhoto.src = currentStudent.profile_photo;

    // 6. Populate Notices Tab
    const noticesList = document.getElementById('noticesContainer');
    if (noticesList) {
      noticesList.innerHTML = schoolPortalData.notices.map(n => `
        <div style="background:#fff; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.25rem; margin-bottom:1rem; box-shadow:var(--shadow-sm);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
            <span style="font-size:0.75rem; font-weight:800; background:#ecfdf5; color:var(--primary); padding:0.2rem 0.6rem; border-radius:var(--radius-sm); border:1px solid #a7f3d0;">
              ${n.category}
            </span>
            <span style="font-size:0.8rem; color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${n.date}</span>
          </div>
          <h4 style="font-size:1.05rem; font-weight:800; color:var(--primary-dark); margin-bottom:0.35rem;">${n.title}</h4>
          <p style="font-size:0.88rem; color:var(--text-muted); line-height:1.5;">${n.description}</p>
        </div>
      `).join('');
    }
  }

  // --- Category Switcher (Student vs Admin) ---
  const btnCategoryStudent = document.getElementById('btnCategoryStudent');
  const btnCategoryAdmin = document.getElementById('btnCategoryAdmin');
  const usernameLabel = document.getElementById('usernameLabel');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const btnTogglePassword = document.getElementById('btnTogglePassword');
  const btnForgotPassword = document.getElementById('btnForgotPassword');
  const forgotModal = document.getElementById('forgotModal');
  const btnCloseForgotModal = document.getElementById('btnCloseForgotModal');
  const forgotForm = document.getElementById('forgotForm');

  if (btnCategoryStudent && btnCategoryAdmin) {
    btnCategoryStudent.addEventListener('click', () => {
      btnCategoryStudent.classList.add('active');
      btnCategoryAdmin.classList.remove('active');
      if (usernameLabel) usernameLabel.textContent = 'Student Username or Admission No.';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. NCS-2026-4891 or aarav.sharma';
      }
    });

    btnCategoryAdmin.addEventListener('click', () => {
      btnCategoryAdmin.classList.add('active');
      btnCategoryStudent.classList.remove('active');
      if (usernameLabel) usernameLabel.textContent = 'Administrator Username or Staff Email';
      if (loginUsername) {
        loginUsername.placeholder = 'e.g. admin@nalandaschool.edu';
      }
    });
  }

  // --- Hide / Show Password Eye Toggle ---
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

  // --- Forgot Password Modal ---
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
      const id = document.getElementById('resetIdentifier')?.value.trim();
      alert(`Password reset instructions have been sent to the registered contact for: ${id}`);
      if (forgotModal) forgotModal.classList.remove('open');
    });
  }

  // --- Auth Handlers ---
  async function showDashboard() {
    const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';
    const token = localStorage.getItem('ncs_token');

    if (token) {
      try {
        const res = await fetch(`${API_BASE}/api/student/dashboard`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            if (json.data.student) currentStudent = json.data.student;
            if (json.data.results) currentResultsList = Array.isArray(json.data.results) ? json.data.results : [json.data.results];
            if (json.data.fees) currentFees = json.data.fees;
            if (json.data.payments) currentPayments = json.data.payments;
            if (json.data.attendance) currentAttendance = json.data.attendance;
          }
        }
      } catch (err) {
        console.warn('Could not fetch live dashboard from server:', err);
      }
    }

    renderStudentDashboard();
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) {
      dashboardSection.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function showLogin() {
    if (dashboardSection) dashboardSection.style.display = 'none';
    if (loginSection) {
      loginSection.style.display = 'flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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

  if (loginUsername) loginUsername.addEventListener('input', hideError);
  if (loginPassword) loginPassword.addEventListener('input', hideError);

  if (studentLoginForm) {
    studentLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();
      const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';
      const username = loginUsername ? loginUsername.value.trim() : '';
      const password = loginPassword ? loginPassword.value : '';
      const activeRole = btnCategoryAdmin && btnCategoryAdmin.classList.contains('active') ? 'admin' : 'student';

      const submitBtn = studentLoginForm.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Verifying...</span>';
      }

      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password, role: activeRole }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          if (data.token) localStorage.setItem('ncs_token', data.token);
          if (data.user) localStorage.setItem('ncs_user', JSON.stringify(data.user));
          if (data.user && data.user.role === 'admin') {
            window.location.href = 'admin.html';
            return;
          }
          if (data.student) currentStudent = data.student;
          showDashboard();
        } else {
          showError(data.message || 'Invalid username or password.');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
        }
      } catch (err) {
        console.error('Server connection error:', err);
        showError('Cannot connect to authentication server! Please start your backend server: cd server && npm start');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  if (btnSignoutHeader) {
    btnSignoutHeader.addEventListener('click', () => {
      showLogin();
    });
  }

  // --- Sidebar Navigation Tab Switcher ---
  const sidebarLinks = document.querySelectorAll('.portal-nav-link[data-view]');
  const viewSections = document.querySelectorAll('.portal-view-section');

  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view');

      // Logout handler
      if (targetView === 'logout') {
        showLogin();
        return;
      }

      // Update active nav link
      sidebarLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      // Update active view section
      viewSections.forEach(section => {
        section.classList.remove('active');
        if (section.id === `view-${targetView}`) {
          section.classList.add('active');
        }
      });
    });
  });

  // --- 7. Toast Notification Helper ---
  function showPortalToast(message, isSuccess = true) {
    const existing = document.querySelector('.portal-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'portal-toast';
    if (!isSuccess) toast.style.background = '#991b1b';
    toast.innerHTML = `<i class="fa-solid fa-${isSuccess ? 'circle-check' : 'circle-exclamation'}"></i> <span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 0.4s ease';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // Client-side image resizer for avatar optimization (under 100KB)
  function resizeImageToDataUrl(file, maxWidth = 400, maxHeight = 400, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // --- 8. Profile Photo Upload Handler ---
  const btnTriggerPhotoUpload = document.getElementById('btnTriggerPhotoUpload');
  const studentPhotoFileInput = document.getElementById('studentPhotoFileInput');

  if (btnTriggerPhotoUpload && studentPhotoFileInput) {
    btnTriggerPhotoUpload.addEventListener('click', () => {
      studentPhotoFileInput.click();
    });
  }

  if (studentPhotoFileInput) {
    studentPhotoFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      // Validate image type
      if (!file.type.startsWith('image/')) {
        alert('Please choose a valid image file (JPG, PNG, WebP).');
        studentPhotoFileInput.value = '';
        return;
      }

      // 1. Strict 100 KB File Size Limit Check
      const MAX_FILE_SIZE = 100 * 1024; // 100 KB limit
      if (file.size > MAX_FILE_SIZE) {
        const currentSizeKb = (file.size / 1024).toFixed(1);
        alert(`File size exceeds 100 KB limit!\n\nYour selected photo is ${currentSizeKb} KB. Please upload an image of 100 KB or less.`);
        showPortalToast(`Image too large (${currentSizeKb} KB). Max limit is 100 KB.`, false);
        studentPhotoFileInput.value = '';
        return;
      }

      const originalBtnHtml = btnTriggerPhotoUpload ? btnTriggerPhotoUpload.innerHTML : '';
      if (btnTriggerPhotoUpload) {
        btnTriggerPhotoUpload.disabled = true;
        btnTriggerPhotoUpload.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';
      }

      try {
        let resizedDataUrl = await resizeImageToDataUrl(file, 360, 360, 0.82);

        // Verify base64 string size also stays under 100 KB
        const base64Bytes = new Blob([resizedDataUrl]).size;
        if (base64Bytes > MAX_FILE_SIZE) {
          resizedDataUrl = await resizeImageToDataUrl(file, 300, 300, 0.70);
        }

        const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';
        const token = localStorage.getItem('ncs_token');

        if (token) {
          const res = await fetch(`${API_BASE}/api/student/photo`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ photo: resizedDataUrl }),
          });
          const data = await res.json();
          if (res.ok && data.success) {
            currentStudent.profile_photo = data.profile_photo;
          } else {
            throw new Error(data.message || 'Server rejected photo upload.');
          }
        } else {
          currentStudent.profile_photo = resizedDataUrl;
        }

        // Update preview in DOM
        const profPhoto = document.getElementById('profPhoto');
        const headerPhoto = document.getElementById('headerStudentPhoto');
        if (profPhoto) profPhoto.src = currentStudent.profile_photo;
        if (headerPhoto) headerPhoto.src = currentStudent.profile_photo;

        showPortalToast('Profile photo updated successfully!');
      } catch (err) {
        console.error('Photo upload error:', err);
        alert(err.message || 'Failed to upload photo. Please ensure it is under 100 KB.');
        showPortalToast(err.message || 'Failed to process image. Max size: 100 KB.', false);
      } finally {
        if (btnTriggerPhotoUpload) {
          btnTriggerPhotoUpload.disabled = false;
          btnTriggerPhotoUpload.innerHTML = originalBtnHtml;
        }
        studentPhotoFileInput.value = '';
      }
    });
  }

  // Check URL parameters (e.g. ?view=dashboard or ?view=results to directly open corresponding view)
  const urlParams = new URLSearchParams(window.location.search);
  const paramView = urlParams.get('view');
  if (paramView === 'dashboard') {
    showDashboard();
  } else if (paramView === 'results') {
    showDashboard();
    const resultLink = document.querySelector('.portal-nav-link[data-view="results"]');
    if (resultLink) resultLink.click();
  }
});
