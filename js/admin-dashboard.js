/**
 * NALANDA CONCEPT SCHOOL - OFFICIAL ADMIN CONSOLE JAVASCRIPT
 * SD EDUCATION • Institutional Management & Portal Integration
 */

document.addEventListener('DOMContentLoaded', () => {

  const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';
  const token = localStorage.getItem('ncs_token');
  const userStr = localStorage.getItem('ncs_user');
  let currentUser = userStr ? JSON.parse(userStr) : null;

  // 1. Session Guard (Ensures Admin or Teacher is allowed)
  if (!token || !currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'teacher')) {
    console.warn('Unauthorized. Redirecting to admin login.');
    window.location.href = 'login.html';
    return;
  }

  // Display Admin / Teacher Identifier
  const adminEmailDisplay = document.getElementById('adminEmailDisplay');
  const adminRoleBadge = document.getElementById('adminRoleBadge');
  const teacherStr = localStorage.getItem('ncs_teacher');
  const currentTeacher = teacherStr ? JSON.parse(teacherStr) : null;

  if (adminEmailDisplay) {
    if (currentUser.role === 'teacher' && currentTeacher && currentTeacher.name) {
      adminEmailDisplay.textContent = `${currentTeacher.name} (${currentUser.username})`;
    } else if (currentUser.username) {
      adminEmailDisplay.textContent = currentUser.username;
    }
  }
  if (adminRoleBadge) {
    adminRoleBadge.textContent = currentUser.role === 'teacher' ? 'FACULTY' : 'ADMIN';
    if (currentUser.role === 'teacher') {
      adminRoleBadge.style.background = '#7c3aed';
      adminRoleBadge.style.color = '#ffffff';
    }
  }

  // State
  let globalStudents = [];
  let globalTeachers = [];
  const STANDARD_CLASSES = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'];
  let selectedStudentClass = 'ALL';
  let selectedAttendanceClass = 'ALL';
  let selectedResultsClass = 'ALL';
  let selectedFeeClass = 'ALL';

  const isTeacher = currentUser.role === 'teacher';

  // Apply Role-Based Interface Adjustments
  if (isTeacher) {
    document.body.classList.add('is-teacher');

    // Show Teacher-only features in Sidebar
    const navItemTakeAttendance = document.getElementById('navItemTakeAttendance');
    const navItemApplyLeave = document.getElementById('navItemApplyLeave');
    const navItemPublishMarks = document.getElementById('navItemPublishMarks');
    if (navItemTakeAttendance) navItemTakeAttendance.style.display = 'block';
    if (navItemApplyLeave) navItemApplyLeave.style.display = 'block';
    if (navItemPublishMarks) navItemPublishMarks.style.display = 'block';

    // 1. Remove Teacher Directory, Fee Ledger, and Notice Board links from Sidebar
    const navItemTeachers = document.getElementById('navItemTeachers');
    const navItemFees = document.getElementById('navItemFees');
    const navItemNotices = document.getElementById('navItemNotices');
    if (navItemTeachers) navItemTeachers.style.display = 'none';
    if (navItemFees) navItemFees.style.display = 'none';
    if (navItemNotices) navItemNotices.style.display = 'none';

    // 2. Adjust Overview Headers & Titles
    const overviewTitle = document.getElementById('overviewTitle');
    const overviewSubtitle = document.getElementById('overviewSubtitle');
    if (overviewTitle) overviewTitle.textContent = 'Faculty Academic Console';
    if (overviewSubtitle) overviewSubtitle.textContent = 'Class-wise student registers, examinations, and attendance tracking';

    // 3. Hide Financial KPI Cards & Teacher Management Card on Overview
    const kpiTeachers = document.getElementById('kpiCardTeachers');
    const kpiRevenue = document.getElementById('kpiCardRevenue');
    const kpiPending = document.getElementById('kpiCardPending');
    const paymentsCard = document.getElementById('overviewRecentPaymentsCard');

    if (kpiTeachers) kpiTeachers.style.display = 'none';
    if (kpiRevenue) kpiRevenue.style.display = 'none';
    if (kpiPending) kpiPending.style.display = 'none';
    if (paymentsCard) paymentsCard.style.display = 'none';

    // 4. Show Teacher Specific Metrics
    const kpiTeacherClass = document.getElementById('kpiCardTeacherClass');
    const kpiTeacherSubject = document.getElementById('kpiCardTeacherSubject');
    if (kpiTeacherClass) kpiTeacherClass.style.display = 'flex';
    if (kpiTeacherSubject) kpiTeacherSubject.style.display = 'flex';

    // 5. Display Teacher Basic Details Profile Card
    const teacherProfileCard = document.getElementById('teacherProfileCard');
    if (teacherProfileCard) teacherProfileCard.style.display = 'flex';

    if (currentTeacher) {
      const statTeacherAssignedClass = document.getElementById('statTeacherAssignedClass');
      const statTeacherSubject = document.getElementById('statTeacherSubject');
      if (statTeacherAssignedClass) statTeacherAssignedClass.textContent = currentTeacher.assigned_class || 'General Faculty';
      if (statTeacherSubject) statTeacherSubject.textContent = currentTeacher.subject || 'Academics';

      const tpTeacherId = document.getElementById('tpTeacherId');
      const tpTeacherName = document.getElementById('tpTeacherName');
      const tpDesignation = document.getElementById('tpDesignation');
      const tpSubject = document.getElementById('tpSubject');
      const tpAssignedClass = document.getElementById('tpAssignedClass');
      const tpEmail = document.getElementById('tpEmail');
      const tpPhone = document.getElementById('tpPhone');

      if (tpTeacherId) tpTeacherId.textContent = currentTeacher.teacher_id || 'TCH-2026-FACULTY';
      if (tpTeacherName) tpTeacherName.textContent = currentTeacher.name || currentUser.username;
      if (tpDesignation) tpDesignation.textContent = currentTeacher.designation || 'Faculty Member';
      if (tpSubject) tpSubject.textContent = currentTeacher.subject || 'Academics Department';
      if (tpAssignedClass) tpAssignedClass.textContent = currentTeacher.assigned_class || 'General';
      if (tpEmail) tpEmail.textContent = currentTeacher.email || currentUser.username;
      if (tpPhone) tpPhone.textContent = currentTeacher.contact_phone || 'N/A';

      // Auto-default class-wise view to teacher's assigned class if recognized
      if (currentTeacher.assigned_class) {
        const foundGrade = STANDARD_CLASSES.find(g => currentTeacher.assigned_class.toLowerCase().includes(g.toLowerCase()));
        if (foundGrade) {
          selectedStudentClass = foundGrade;
          selectedAttendanceClass = foundGrade;
          selectedResultsClass = foundGrade;
        }
      }
    }
  }

  // --- 2. Sidebar View Navigation ---
  const navLinks = document.querySelectorAll('.admin-nav-link[data-view]');
  const viewPanels = document.querySelectorAll('.admin-view-panel');

  function switchView(targetView) {
    // Security Guard: Prevent teachers from accessing Teacher Directory, Fees, or Notice Board
    if (isTeacher && (targetView === 'teachers' || targetView === 'fees' || targetView === 'notices')) {
      alert('Access Restricted: Teacher accounts do not have access to institutional finance, faculty directory, or official notice board management.');
      return;
    }

    // Security Guard: Prevent admin from entering teacher-only views
    if (!isTeacher && (targetView === 'take-attendance' || targetView === 'apply-leave' || targetView === 'publish-marks')) {
      alert('Access Restricted: Daily attendance marking, faculty leave applications, and subject mark publishing are exclusively available in the Teacher / Faculty Portal.');
      return;
    }

    navLinks.forEach(l => l.classList.remove('active'));
    const matchedLink = document.querySelector(`.admin-nav-link[data-view="${targetView}"]`);
    if (matchedLink) matchedLink.classList.add('active');

    viewPanels.forEach(panel => {
      panel.classList.remove('active');
      if (panel.id === `view-${targetView}`) {
        panel.classList.add('active');
      }
    });

    if (targetView === 'take-attendance') {
      populateAttendanceClassSelect();
      renderTakeAttendanceTable();
    } else if (targetView === 'apply-leave') {
      loadTeacherLeaves();
    } else if (targetView === 'publish-marks') {
      initPublishMarksView();
    }
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view');
      switchView(targetView);
    });
  });

  const btnQuickTakeAttendance = document.getElementById('btnQuickTakeAttendance');
  if (btnQuickTakeAttendance) {
    btnQuickTakeAttendance.addEventListener('click', () => switchView('take-attendance'));
  }

  const btnQuickApplyLeave = document.getElementById('btnQuickApplyLeave');
  if (btnQuickApplyLeave) {
    btnQuickApplyLeave.addEventListener('click', () => switchView('apply-leave'));
  }

  const btnQuickPublishMarks = document.getElementById('btnQuickPublishMarks');
  if (btnQuickPublishMarks) {
    btnQuickPublishMarks.addEventListener('click', () => switchView('publish-marks'));
  }

  // --- 3. Sign Out Handler ---
  const btnAdminLogout = document.getElementById('btnAdminLogout');
  if (btnAdminLogout) {
    btnAdminLogout.addEventListener('click', () => {
      localStorage.removeItem('ncs_token');
      localStorage.removeItem('ncs_user');
      localStorage.removeItem('ncs_student');
      localStorage.removeItem('ncs_teacher');
      window.location.href = 'login.html';
    });
  }

  // --- 4. Fetch Live Institutional Statistics from Backend ---
  async function loadDashboardStats() {
    try {
      const res = await fetch(`${API_BASE}/api/admin/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) throw new Error('Failed to fetch admin stats');
      const data = await res.json();
      if (data.success && data.stats) {
        const stats = data.stats;
        document.getElementById('statStudentCount').textContent = stats.totalStudents;
        if (document.getElementById('statTeacherCount')) {
          document.getElementById('statTeacherCount').textContent = stats.totalTeachers || 0;
        }
        document.getElementById('statFeeCollected').textContent = `₹ ${stats.totalFeeCollected.toLocaleString('en-IN')}`;
        document.getElementById('statFeePending').textContent = `₹ ${stats.totalFeePending.toLocaleString('en-IN')}`;

        // Render Recent Payments
        const tbody = document.getElementById('recentPaymentsTableBody');
        if (tbody) {
          if (!stats.recentPayments || stats.recentPayments.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:1.5rem; color:#64748b;">No payment transactions recorded yet.</td></tr>`;
          } else {
            tbody.innerHTML = stats.recentPayments.map(p => `
              <tr>
                <td><code>${p.transaction_id}</code></td>
                <td><strong>${p.student_id}</strong></td>
                <td><strong>₹ ${p.amount.toLocaleString('en-IN')}</strong></td>
                <td>${p.payment_date}</td>
                <td><span style="font-size:0.75rem; color:#526b5e;">${p.method || 'UPI / Cash'}</span></td>
                <td><span class="status-pill status-success"><i class="fa-solid fa-check"></i> ${p.status || 'Success'}</span></td>
              </tr>
            `).join('');
          }
        }
      }
    } catch (err) {
      console.warn('Could not load live stats from API:', err.message);
    }
  }

  // --- 5. Fetch Live Students Directory ---
  async function loadStudents() {
    try {
      const res = await fetch(`${API_BASE}/api/admin/students`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) throw new Error('Failed to fetch students list');
      const data = await res.json();
      if (data.success && data.students) {
        globalStudents = data.students;
        renderAllTables(globalStudents);
      }
    } catch (err) {
      console.warn('Could not load students from API:', err.message);
    }
  }

  // --- 6. Class-Wise Division & Navigation Setup ---
  function getUniqueClassesList() {
    const classSet = new Set(STANDARD_CLASSES);
    globalStudents.forEach(s => {
      if (s.class && !s.class.includes('Grade 9') && !s.class.includes('Grade 10')) {
        classSet.add(s.class);
      }
    });
    return Array.from(classSet).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '')) || 99;
      const numB = parseInt(b.replace(/\D/g, '')) || 99;
      return numA - numB;
    });
  }

  function renderClassDivisionPills() {
    const classesList = getUniqueClassesList();

    // 1. Student Directory Pills
    const studentPillsContainer = document.getElementById('studentClassPills');
    const studentNotice = document.getElementById('studentClassActiveNotice');

    if (studentPillsContainer) {
      const allCount = globalStudents.length;
      let pillsHtml = `
        <button type="button" class="class-pill-btn ${selectedStudentClass === 'ALL' ? 'active' : ''}" data-class="ALL">
          <i class="fa-solid fa-layer-group"></i> All Classes
          <span class="class-pill-badge">${allCount}</span>
        </button>
      `;

      classesList.forEach(cls => {
        const count = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls))).length;
        const isActive = selectedStudentClass === cls;
        pillsHtml += `
          <button type="button" class="class-pill-btn ${isActive ? 'active' : ''}" data-class="${cls}">
            <i class="fa-solid fa-chalkboard"></i> ${cls}
            <span class="class-pill-badge">${count}</span>
          </button>
        `;
      });

      studentPillsContainer.innerHTML = pillsHtml;

      if (studentNotice) {
        studentNotice.textContent = selectedStudentClass === 'ALL'
          ? 'Showing All Classes (Divided Class-Wise)'
          : `Viewing: ${selectedStudentClass} Enrolled Students`;
      }

      studentPillsContainer.querySelectorAll('.class-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedStudentClass = btn.getAttribute('data-class');
          renderClassDivisionPills();
          renderStudentDirectoryTable();
        });
      });
    }

    // 2. Attendance Register Pills
    const attendancePillsContainer = document.getElementById('attendanceClassPills');
    const attendanceNotice = document.getElementById('attendanceClassActiveNotice');

    if (attendancePillsContainer) {
      const allCount = globalStudents.length;
      let pillsHtml = `
        <button type="button" class="class-pill-btn ${selectedAttendanceClass === 'ALL' ? 'active' : ''}" data-class="ALL">
          <i class="fa-solid fa-layer-group"></i> All Classes
          <span class="class-pill-badge">${allCount}</span>
        </button>
      `;

      classesList.forEach(cls => {
        const count = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls))).length;
        const isActive = selectedAttendanceClass === cls;
        pillsHtml += `
          <button type="button" class="class-pill-btn ${isActive ? 'active' : ''}" data-class="${cls}">
            <i class="fa-solid fa-calendar-days"></i> ${cls}
            <span class="class-pill-badge">${count}</span>
          </button>
        `;
      });

      attendancePillsContainer.innerHTML = pillsHtml;

      if (attendanceNotice) {
        attendanceNotice.textContent = selectedAttendanceClass === 'ALL'
          ? 'Showing All Classes (Divided Class-Wise)'
          : `Viewing: ${selectedAttendanceClass} Attendance Register`;
      }

      attendancePillsContainer.querySelectorAll('.class-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedAttendanceClass = btn.getAttribute('data-class');
          renderClassDivisionPills();
          renderAttendanceTable();
        });
      });
    }

    // 3. Academic Results Pills
    const resultsPillsContainer = document.getElementById('resultsClassPills');
    const resultsNotice = document.getElementById('resultsClassActiveNotice');

    if (resultsPillsContainer) {
      const allCount = globalStudents.length;
      let pillsHtml = `
        <button type="button" class="class-pill-btn ${selectedResultsClass === 'ALL' ? 'active' : ''}" data-class="ALL">
          <i class="fa-solid fa-layer-group"></i> All Classes
          <span class="class-pill-badge">${allCount}</span>
        </button>
      `;

      classesList.forEach(cls => {
        const count = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls))).length;
        const isActive = selectedResultsClass === cls;
        pillsHtml += `
          <button type="button" class="class-pill-btn ${isActive ? 'active' : ''}" data-class="${cls}">
            <i class="fa-solid fa-graduation-cap"></i> ${cls}
            <span class="class-pill-badge">${count}</span>
          </button>
        `;
      });

      resultsPillsContainer.innerHTML = pillsHtml;

      if (resultsNotice) {
        resultsNotice.textContent = selectedResultsClass === 'ALL'
          ? 'Showing All Classes (Divided Class-Wise)'
          : `Viewing: ${selectedResultsClass} Marksheet`;
      }

      resultsPillsContainer.querySelectorAll('.class-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedResultsClass = btn.getAttribute('data-class');
          renderClassDivisionPills();
          renderResultsTable();
        });
      });
    }

    // 4. Fee Ledger Pills (Admin Only)
    const feePillsContainer = document.getElementById('feeClassPills');
    const feeNotice = document.getElementById('feeClassActiveNotice');

    if (feePillsContainer && !isTeacher) {
      const allCount = globalStudents.length;
      let pillsHtml = `
        <button type="button" class="class-pill-btn ${selectedFeeClass === 'ALL' ? 'active' : ''}" data-class="ALL">
          <i class="fa-solid fa-layer-group"></i> All Classes
          <span class="class-pill-badge">${allCount}</span>
        </button>
      `;

      classesList.forEach(cls => {
        const count = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls))).length;
        const isActive = selectedFeeClass === cls;
        pillsHtml += `
          <button type="button" class="class-pill-btn ${isActive ? 'active' : ''}" data-class="${cls}">
            <i class="fa-solid fa-file-invoice-dollar"></i> ${cls}
            <span class="class-pill-badge">${count}</span>
          </button>
        `;
      });

      feePillsContainer.innerHTML = pillsHtml;

      if (feeNotice) {
        feeNotice.textContent = selectedFeeClass === 'ALL'
          ? 'Showing All Classes (Divided Class-Wise)'
          : `Viewing: ${selectedFeeClass} Fee Ledger`;
      }

      feePillsContainer.querySelectorAll('.class-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedFeeClass = btn.getAttribute('data-class');
          renderClassDivisionPills();
          renderFeeLedgerTable();
        });
      });
    }
  }

  // --- 7. Render Student Directory Table (Divided Class-Wise) ---
  function renderStudentDirectoryTable() {
    const dirTbody = document.getElementById('studentDirectoryTableBody');
    if (!dirTbody) return;

    const searchTerm = document.getElementById('searchStudentInput')?.value.toLowerCase().trim() || '';
    let filtered = globalStudents;

    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(searchTerm) ||
        s.admission_number.toLowerCase().includes(searchTerm) ||
        (s.class && s.class.toLowerCase().includes(searchTerm))
      );
    }

    const colSpan = isTeacher ? 8 : 9;

    if (filtered.length === 0) {
      dirTbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center; padding:2.5rem; color:#64748b;">No matching student records found.</td></tr>`;
      return;
    }

    const studentRowHtml = (s) => {
      let feeBadge = 'status-pending';
      if (s.feeStatus === 'Paid') feeBadge = 'status-paid';
      else if (s.feeStatus === 'Partially Paid') feeBadge = 'status-partial';

      const feeCol = isTeacher ? '' : `<td class="col-fee-status"><span class="status-pill ${feeBadge}">${s.feeStatus || 'Pending'}</span></td>`;
      const actionCol = isTeacher
        ? `<td class="col-student-action"><span style="color:#0a4d2e; font-weight:700; font-size:0.8rem;"><i class="fa-solid fa-circle-check"></i> Enrolled</span></td>`
        : `<td class="col-student-action">
             <button type="button" class="btn-delete-student" onclick="deleteStudent('${s.admission_number}', '${s.name}')" title="Delete Student Record">
               <i class="fa-solid fa-trash-can"></i> Remove
             </button>
           </td>`;

      return `
        <tr>
          <td><strong>${s.admission_number}</strong></td>
          <td>
            <div style="font-weight:800; color:var(--admin-primary-dark);">${s.name}</div>
            <div style="font-size:0.75rem; color:#64748b;">DOB: ${s.dob || 'N/A'}</div>
          </td>
          <td>${s.class} &bull; ${s.section || 'A'}</td>
          <td>#${s.roll_number || '1'}</td>
          <td>
            <div>${s.parent_details?.father_name || 'Guardian'}</div>
            <div style="font-size:0.75rem; color:#0a4d2e; font-weight:700;">${s.parent_details?.contact_phone || 'N/A'}</div>
          </td>
          ${feeCol}
          <td><strong>${s.attendancePercent || 95}%</strong></td>
          <td><span style="font-weight:800; color:#0a4d2e;">${s.percentage ? s.percentage + '%' : '93.3%'}</span></td>
          ${actionCol}
        </tr>
      `;
    };

    if (selectedStudentClass !== 'ALL') {
      const classFiltered = filtered.filter(s => s.class === selectedStudentClass || (s.class && s.class.startsWith(selectedStudentClass)));
      if (classFiltered.length === 0) {
        dirTbody.innerHTML = `
          <tr>
            <td colspan="${colSpan}" style="text-align:center; padding:3rem 1.5rem; color:#64748b;">
              <div style="font-size:2rem; color:#cbd5e1; margin-bottom:0.5rem;"><i class="fa-solid fa-folder-open"></i></div>
              <strong style="font-size:1.05rem; color:var(--admin-primary-dark);">No students enrolled in ${selectedStudentClass} yet</strong>
              <div style="font-size:0.82rem; margin-top:0.25rem;">Select another class above to view enrolled students.</div>
            </td>
          </tr>
        `;
        return;
      }

      classFiltered.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));

      dirTbody.innerHTML = `
        <tr class="class-group-header-row">
          <td colspan="${colSpan}">
            <div class="class-group-badge">
              <i class="fa-solid fa-graduation-cap"></i>
              <span>${selectedStudentClass}</span>
              <span class="badge-count">${classFiltered.length} Enrolled Students</span>
            </div>
          </td>
        </tr>
        ${classFiltered.map(studentRowHtml).join('')}
      `;
    } else {
      // Divided Class-Wise
      const classesList = getUniqueClassesList();
      let fullHtml = '';

      classesList.forEach(cls => {
        const classStudents = filtered.filter(s => s.class === cls || (s.class && s.class.startsWith(cls)));
        if (classStudents.length > 0) {
          classStudents.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));
          fullHtml += `
            <tr class="class-group-header-row">
              <td colspan="${colSpan}">
                <div class="class-group-badge">
                  <i class="fa-solid fa-school"></i>
                  <span>${cls}</span>
                  <span class="badge-count">${classStudents.length} Students</span>
                </div>
              </td>
            </tr>
            ${classStudents.map(studentRowHtml).join('')}
          `;
        }
      });

      dirTbody.innerHTML = fullHtml || `<tr><td colspan="${colSpan}" style="text-align:center; padding:2rem; color:#64748b;">No enrolled students found.</td></tr>`;
    }
  }

  // --- 8. Render Attendance Table (Divided Class-Wise) ---
  function renderAttendanceTable() {
    const attTbody = document.getElementById('attendanceTableBody');
    if (!attTbody) return;

    if (globalStudents.length === 0) {
      attTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No attendance registers initialized yet.</td></tr>`;
      return;
    }

    const attendanceRowHtml = (s) => `
      <tr>
        <td><strong>${s.admission_number}</strong></td>
        <td><strong>${s.name}</strong></td>
        <td>Session 2026–27</td>
        <td>120 Days</td>
        <td>${Math.round((s.attendancePercent || 95) * 1.2)} Days</td>
        <td>${120 - Math.round((s.attendancePercent || 95) * 1.2)} Days</td>
        <td><strong style="color:var(--admin-primary);">${s.attendancePercent || 95}%</strong></td>
        <td><span class="status-pill status-paid"><i class="fa-solid fa-check"></i> Good Standing</span></td>
      </tr>
    `;

    if (selectedAttendanceClass !== 'ALL') {
      const classFiltered = globalStudents.filter(s => s.class === selectedAttendanceClass || (s.class && s.class.startsWith(selectedAttendanceClass)));
      if (classFiltered.length === 0) {
        attTbody.innerHTML = `
          <tr>
            <td colspan="8" style="text-align:center; padding:3rem 1.5rem; color:#64748b;">
              <div style="font-size:2rem; color:#cbd5e1; margin-bottom:0.5rem;"><i class="fa-solid fa-folder-open"></i></div>
              <strong style="font-size:1.05rem; color:var(--admin-primary-dark);">No attendance records in ${selectedAttendanceClass} yet</strong>
            </td>
          </tr>
        `;
        return;
      }

      classFiltered.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));

      attTbody.innerHTML = `
        <tr class="class-group-header-row">
          <td colspan="8">
            <div class="class-group-badge">
              <i class="fa-solid fa-calendar-check"></i>
              <span>${selectedAttendanceClass} Attendance Register</span>
              <span class="badge-count">${classFiltered.length} Students</span>
            </div>
          </td>
        </tr>
        ${classFiltered.map(attendanceRowHtml).join('')}
      `;
    } else {
      // Divided Class-Wise
      const classesList = getUniqueClassesList();
      let fullHtml = '';

      classesList.forEach(cls => {
        const classStudents = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls)));
        if (classStudents.length > 0) {
          classStudents.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));
          fullHtml += `
            <tr class="class-group-header-row">
              <td colspan="8">
                <div class="class-group-badge">
                  <i class="fa-solid fa-school"></i>
                  <span>${cls}</span>
                  <span class="badge-count">${classStudents.length} Students</span>
                </div>
              </td>
            </tr>
            ${classStudents.map(attendanceRowHtml).join('')}
          `;
        }
      });

      attTbody.innerHTML = fullHtml || `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No attendance records found.</td></tr>`;
    }
  }

  // --- 9. Render Fee Ledger Table (Admin Only - Divided Class-Wise) ---
  function renderFeeLedgerTable() {
    if (isTeacher) return;
    const feeTbody = document.getElementById('feeLedgerTableBody');
    if (!feeTbody) return;

    if (globalStudents.length === 0) {
      feeTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No student fee records found.</td></tr>`;
      return;
    }

    const feeRowHtml = (s) => {
      let feeBadge = 'status-pending';
      if (s.feeStatus === 'Paid') feeBadge = 'status-paid';
      else if (s.feeStatus === 'Partially Paid') feeBadge = 'status-partial';

      return `
        <tr>
          <td><strong>${s.admission_number}</strong></td>
          <td>
            <div style="font-weight:800; color:var(--admin-primary-dark);">${s.name}</div>
            <div style="font-size:0.75rem; color:#64748b;">${s.class} &bull; Roll #${s.roll_number || 1}</div>
          </td>
          <td>₹ 36,000</td>
          <td style="color:#16a34a; font-weight:800;">₹ ${(36000 - (s.pendingAmount || 0)).toLocaleString('en-IN')}</td>
          <td style="color:#dc2626; font-weight:800;">₹ ${(s.pendingAmount || 0).toLocaleString('en-IN')}</td>
          <td>15 Nov 2026</td>
          <td><span class="status-pill ${feeBadge}">${s.feeStatus || 'Pending'}</span></td>
          <td>
            <button type="button" class="btn-table-action" onclick="openPaymentFor('${s.admission_number}')">
              <i class="fa-solid fa-plus"></i> Collect Fee
            </button>
          </td>
        </tr>
      `;
    };

    if (selectedFeeClass !== 'ALL') {
      const classFiltered = globalStudents.filter(s => s.class === selectedFeeClass || (s.class && s.class.startsWith(selectedFeeClass)));
      if (classFiltered.length === 0) {
        feeTbody.innerHTML = `
          <tr>
            <td colspan="8" style="text-align:center; padding:3rem 1.5rem; color:#64748b;">
              <div style="font-size:2rem; color:#cbd5e1; margin-bottom:0.5rem;"><i class="fa-solid fa-folder-open"></i></div>
              <strong style="font-size:1.05rem; color:var(--admin-primary-dark);">No student fee records in ${selectedFeeClass} yet</strong>
            </td>
          </tr>
        `;
        return;
      }

      classFiltered.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));

      feeTbody.innerHTML = `
        <tr class="class-group-header-row">
          <td colspan="8">
            <div class="class-group-badge">
              <i class="fa-solid fa-file-invoice-dollar"></i>
              <span>${selectedFeeClass} Fee Ledger</span>
              <span class="badge-count">${classFiltered.length} Students</span>
            </div>
          </td>
        </tr>
        ${classFiltered.map(feeRowHtml).join('')}
      `;
    } else {
      // Divided Class-Wise
      const classesList = getUniqueClassesList();
      let fullHtml = '';

      classesList.forEach(cls => {
        const classStudents = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls)));
        if (classStudents.length > 0) {
          classStudents.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));
          fullHtml += `
            <tr class="class-group-header-row">
              <td colspan="8">
                <div class="class-group-badge">
                  <i class="fa-solid fa-school"></i>
                  <span>${cls} Fee Ledger</span>
                  <span class="badge-count">${classStudents.length} Students</span>
                </div>
              </td>
            </tr>
            ${classStudents.map(feeRowHtml).join('')}
          `;
        }
      });

      feeTbody.innerHTML = fullHtml || `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No student fee records found.</td></tr>`;
    }
  }

  // --- 10. Render Results Table (Divided Class-Wise) ---
  function renderResultsTable() {
    const resTbody = document.getElementById('resultsTableBody');
    if (!resTbody) return;

    if (globalStudents.length === 0) {
      resTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No examination marks recorded yet.</td></tr>`;
      return;
    }

    const resultRowHtml = (s) => {
      const res = s.resultDetails || {};
      const subjects = (res.subjects && res.subjects.length > 0) ? res.subjects : [
        { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 92, grade: 'A1' },
        { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 90, grade: 'A1' },
        { name: 'English Language & Literature', max_marks: 100, obtained_marks: 86, grade: 'A2' },
        { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 88, grade: 'A2' },
        { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 91, grade: 'A1' },
        { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 95, grade: 'A1' },
      ];
      const totalMarks = res.total_marks || 600;
      const obtainedMarks = res.obtained_marks || (subjects.reduce((sum, sub) => sum + (Number(sub.obtained_marks) || 0), 0) || 542);
      const percentageVal = res.percentage || (totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : (Number(s.percentage) || 90.33));
      const overallGrade = res.overall_grade || (percentageVal >= 90 ? 'A1 (Distinction)' : (percentageVal >= 80 ? 'A2 (Very Good)' : 'B1 (Good)'));

      return `
        <tr class="result-clickable-row" onclick="openStudentResultDetails('${s.admission_number}')" title="Click anywhere on this row to view the full marksheet for ${s.name}">
          <td style="text-align: center;"><span class="roll-badge">#${s.roll_number || 1}</span></td>
          <td><strong>${s.admission_number}</strong></td>
          <td>
            <div style="font-weight:800; color:var(--admin-primary-dark); font-size:0.95rem;">${s.name}</div>
            <div style="font-size:0.75rem; color:#64748b;">DOB: ${s.dob || 'N/A'} &bull; ${s.parent_details?.father_name || 'Guardian'}</div>
          </td>
          <td><span class="grade-pill-tag">${s.class} &bull; ${s.section || 'A'}</span></td>
          <td style="text-align: center;">
            <span style="font-weight: 800; color: #1e293b; font-size: 1rem;">${obtainedMarks}</span>
            <span style="color: #64748b; font-size: 0.8rem; font-weight: 600;"> / ${totalMarks}</span>
          </td>
          <td style="text-align: center;">
            <span class="result-percent-pill">${percentageVal}%</span>
          </td>
          <td style="text-align: center;">
            <span class="result-grade-badge">${overallGrade}</span>
          </td>
          <td style="text-align: center;" onclick="event.stopPropagation();">
            <button type="button" class="btn-view-marksheet" onclick="openStudentResultDetails('${s.admission_number}')" title="View Full Marksheet">
              <i class="fa-solid fa-file-invoice"></i> View Marksheet
            </button>
          </td>
        </tr>
      `;
    };

    if (selectedResultsClass !== 'ALL') {
      const classFiltered = globalStudents.filter(s => s.class === selectedResultsClass || (s.class && s.class.startsWith(selectedResultsClass)));
      if (classFiltered.length === 0) {
        resTbody.innerHTML = `
          <tr>
            <td colspan="8" style="text-align:center; padding:3rem 1.5rem; color:#64748b;">
              <div style="font-size:2rem; color:#cbd5e1; margin-bottom:0.5rem;"><i class="fa-solid fa-folder-open"></i></div>
              <strong style="font-size:1.05rem; color:var(--admin-primary-dark);">No marks recorded for ${selectedResultsClass} yet</strong>
            </td>
          </tr>
        `;
        return;
      }

      classFiltered.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));

      resTbody.innerHTML = `
        <tr class="class-group-header-row">
          <td colspan="8">
            <div class="class-group-badge">
              <i class="fa-solid fa-graduation-cap"></i>
              <span>${selectedResultsClass} Marksheet</span>
              <span class="badge-count">${classFiltered.length} Students</span>
            </div>
          </td>
        </tr>
        ${classFiltered.map(resultRowHtml).join('')}
      `;
    } else {
      // Divided Class-Wise
      const classesList = getUniqueClassesList();
      let fullHtml = '';

      classesList.forEach(cls => {
        const classStudents = globalStudents.filter(s => s.class === cls || (s.class && s.class.startsWith(cls)));
        if (classStudents.length > 0) {
          classStudents.sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));
          fullHtml += `
            <tr class="class-group-header-row">
              <td colspan="8">
                <div class="class-group-badge">
                  <i class="fa-solid fa-school"></i>
                  <span>${cls} Marksheet</span>
                  <span class="badge-count">${classStudents.length} Students</span>
                </div>
              </td>
            </tr>
            ${classStudents.map(resultRowHtml).join('')}
          `;
        }
      });

      resTbody.innerHTML = fullHtml || `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No examination marks recorded yet.</td></tr>`;
    }
  }

  // --- Student Marksheet Modal Implementation ---
  const modalResultDetails = document.getElementById('modalResultDetails');
  const btnCloseResultModal = document.getElementById('btnCloseResultModal');
  const btnCloseResultModal2 = document.getElementById('btnCloseResultModal2');

  function closeResultModal() {
    if (modalResultDetails) {
      modalResultDetails.classList.remove('open');
    }
  }

  if (btnCloseResultModal) btnCloseResultModal.addEventListener('click', closeResultModal);
  if (btnCloseResultModal2) btnCloseResultModal2.addEventListener('click', closeResultModal);

  if (modalResultDetails) {
    modalResultDetails.addEventListener('click', (e) => {
      if (e.target === modalResultDetails) {
        closeResultModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeResultModal();
    }
  });

  window.openStudentResultDetails = function(admNo) {
    const student = globalStudents.find(s => s.admission_number === admNo);
    if (!student) {
      alert('Student record not found for: ' + admNo);
      return;
    }

    if (!modalResultDetails) return;

    // Student Information
    const elName = document.getElementById('marksheetModalStudentName');
    const elAdm = document.getElementById('marksheetModalAdmNo');
    const elClass = document.getElementById('marksheetModalClass');
    const elRoll = document.getElementById('marksheetModalRoll');
    const elDob = document.getElementById('marksheetModalDob');
    const elGuardian = document.getElementById('marksheetModalGuardian');
    const elExam = document.getElementById('marksheetModalExamName');

    if (elName) elName.textContent = student.name || 'N/A';
    if (elAdm) elAdm.textContent = student.admission_number || 'N/A';
    if (elClass) elClass.textContent = `${student.class || 'N/A'} (${student.section || 'Section A'})`;
    if (elRoll) elRoll.textContent = '#' + (student.roll_number || 1);
    if (elDob) elDob.textContent = student.dob || 'N/A';
    if (elGuardian) elGuardian.textContent = student.parent_details?.father_name || 'Guardian';

    const res = student.resultDetails || {};
    if (elExam) elExam.textContent = res.examination || 'Term 1 Conceptual Assessment 2026';

    const subjects = (res.subjects && res.subjects.length > 0) ? res.subjects : [
      { name: 'Mathematics & Vedic Logic', max_marks: 100, obtained_marks: 92, grade: 'A1', remarks: 'Outstanding conceptual mastery' },
      { name: 'Science & Experiential STEM', max_marks: 100, obtained_marks: 90, grade: 'A1', remarks: 'Exceptional scientific inquiry' },
      { name: 'English Language & Literature', max_marks: 100, obtained_marks: 86, grade: 'A2', remarks: 'Excellent expression & vocabulary' },
      { name: 'Social Sciences & Bihar Heritage', max_marks: 100, obtained_marks: 88, grade: 'A2', remarks: 'Strong historical & civic insight' },
      { name: 'Hindi / Classical Sanskrit', max_marks: 100, obtained_marks: 91, grade: 'A1', remarks: 'High proficiency & grammar depth' },
      { name: 'Computer & Robotics Coding', max_marks: 100, obtained_marks: 95, grade: 'A1', remarks: 'Distinction in computational logic' },
    ];

    const totalMarks = res.total_marks || subjects.reduce((sum, s) => sum + (s.max_marks || 100), 0);
    const obtainedMarks = res.obtained_marks || subjects.reduce((sum, s) => sum + (Number(s.obtained_marks) || 0), 0);
    const percentage = res.percentage || (totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : (Number(student.percentage) || 90.33));
    const overallGrade = res.overall_grade || (percentage >= 90 ? 'A1 (Distinction)' : (percentage >= 80 ? 'A2 (Very Good)' : 'B1 (Good)'));

    const tableBody = document.getElementById('marksheetModalTableBody');
    if (tableBody) {
      tableBody.innerHTML = subjects.map((sub, index) => {
        const pct = Math.round(((sub.obtained_marks || 0) / (sub.max_marks || 100)) * 100);
        let gradeClass = 'badge-grade-a';
        if (sub.grade && sub.grade.startsWith('B')) gradeClass = 'badge-grade-b';
        else if (sub.grade && sub.grade.startsWith('C')) gradeClass = 'badge-grade-c';

        const performanceRemarks = sub.remarks || (pct >= 90 ? 'Outstanding Concept Mastery' : (pct >= 80 ? 'Very Good Proficiency' : (pct >= 70 ? 'Good Command' : 'Satisfactory Performance')));

        return `
          <tr>
            <td style="text-align: center; font-weight: 700; color: #64748b;">${index + 1}</td>
            <td>
              <strong style="color: var(--admin-primary-dark); font-size: 0.92rem;">${sub.name}</strong>
            </td>
            <td style="text-align: center; font-weight: 600; color: #475569;">${sub.max_marks || 100}</td>
            <td style="text-align: center; font-weight: 800; color: #0f172a; font-size: 0.95rem;">${sub.obtained_marks}</td>
            <td style="text-align: center;">
              <span class="modal-grade-tag ${gradeClass}">${sub.grade || 'A1'}</span>
            </td>
            <td style="color: #0a4d2e; font-weight: 600; font-size: 0.85rem;">
              <i class="fa-solid fa-circle-check" style="color: #16a34a; margin-right: 4px;"></i> ${performanceRemarks}
            </td>
          </tr>
        `;
      }).join('');
    }

    const elTotal = document.getElementById('marksheetModalTotalScore');
    const elPct = document.getElementById('marksheetModalPercentage');
    const elOvrGrade = document.getElementById('marksheetModalOverallGrade');

    if (elTotal) elTotal.textContent = `${obtainedMarks} / ${totalMarks}`;
    if (elPct) elPct.textContent = `${percentage}%`;
    if (elOvrGrade) elOvrGrade.textContent = overallGrade;

    modalResultDetails.classList.add('open');
  };

  // Render All Tables
  function renderAllTables() {
    renderClassDivisionPills();
    renderStudentDirectoryTable();
    renderAttendanceTable();
    renderResultsTable();
    if (!isTeacher) {
      renderFeeLedgerTable();
    }
  }

  // --- 11. Search Filter in Student Directory ---
  const searchStudentInput = document.getElementById('searchStudentInput');
  if (searchStudentInput) {
    searchStudentInput.addEventListener('input', () => {
      renderStudentDirectoryTable();
    });
  }

  // --- 8. Modals: Add Student ---
  const modalAddStudent = document.getElementById('modalAddStudent');
  const btnOpenAddStudent = document.getElementById('btnOpenAddStudent');
  const btnOpenAddStudent2 = document.getElementById('btnOpenAddStudent2');
  const btnCloseAddStudent = document.getElementById('btnCloseAddStudent');
  const formAddStudent = document.getElementById('formAddStudent');

  function openAddModal() {
    if (modalAddStudent) modalAddStudent.classList.add('open');
  }

  function closeAddModal() {
    if (modalAddStudent) modalAddStudent.classList.remove('open');
  }

  if (btnOpenAddStudent) btnOpenAddStudent.addEventListener('click', openAddModal);
  if (btnOpenAddStudent2) btnOpenAddStudent2.addEventListener('click', openAddModal);
  if (btnCloseAddStudent) btnCloseAddStudent.addEventListener('click', closeAddModal);

  if (formAddStudent) {
    formAddStudent.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formAddStudent.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

      const payload = {
        name: document.getElementById('newStudentName').value.trim(),
        admission_number: document.getElementById('newAdmissionNo').value.trim(),
        class: document.getElementById('newStudentClass').value,
        section: document.getElementById('newStudentSection').value.trim(),
        roll_number: document.getElementById('newStudentRoll').value,
        dob: document.getElementById('newStudentDob').value.trim(),
        father_name: document.getElementById('newFatherName').value.trim(),
        contact_phone: document.getElementById('newContactPhone').value.trim(),
        total_fee: document.getElementById('newTotalFee').value,
        password: document.getElementById('newStudentPassword')?.value.trim() || 'student123',
      };

      try {
        const res = await fetch(`${API_BASE}/api/admin/students`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          alert(`🎉 ${data.message}`);
          closeAddModal();
          formAddStudent.reset();
          loadStudents();
          loadDashboardStats();
        } else {
          alert(`Error: ${data.message || 'Could not create student'}`);
        }
      } catch (err) {
        alert(`Network Error: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  }

  // --- 9. Modals: Record Payment ---
  const modalRecordPayment = document.getElementById('modalRecordPayment');
  const btnOpenRecordPayment = document.getElementById('btnOpenRecordPayment');
  const btnOpenRecordPayment2 = document.getElementById('btnOpenRecordPayment2');
  const btnCloseRecordPayment = document.getElementById('btnCloseRecordPayment');
  const formRecordPayment = document.getElementById('formRecordPayment');

  window.openPaymentFor = function (admissionNo) {
    const payInput = document.getElementById('payAdmissionNo');
    if (payInput) payInput.value = admissionNo;
    if (modalRecordPayment) modalRecordPayment.classList.add('open');
  };

  function openPayModal() {
    if (modalRecordPayment) modalRecordPayment.classList.add('open');
  }

  function closePayModal() {
    if (modalRecordPayment) modalRecordPayment.classList.remove('open');
  }

  if (btnOpenRecordPayment) btnOpenRecordPayment.addEventListener('click', openPayModal);
  if (btnOpenRecordPayment2) btnOpenRecordPayment2.addEventListener('click', openPayModal);
  if (btnCloseRecordPayment) btnCloseRecordPayment.addEventListener('click', closePayModal);

  if (formRecordPayment) {
    formRecordPayment.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formRecordPayment.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

      const payload = {
        student_id: document.getElementById('payAdmissionNo').value.trim(),
        amount: document.getElementById('payAmount').value,
        method: document.getElementById('payMethod').value,
        term: document.getElementById('payTerm').value,
      };

      try {
        const res = await fetch(`${API_BASE}/api/admin/payments`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          alert(`✅ ${data.message}`);
          closePayModal();
          formRecordPayment.reset();
          loadStudents();
          loadDashboardStats();
        } else {
          alert(`Error: ${data.message || 'Payment update failed'}`);
        }
      } catch (err) {
        alert(`Network Error: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  }

  // --- 10. Delete Student Action ---
  window.deleteStudent = async function (admissionNo, studentName) {
    const confirmed = confirm(`Are you sure you want to remove student "${studentName}" (${admissionNo})?\n\nThis will permanently remove their user login, student record, fee ledger, and portal access.`);
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/students/${encodeURIComponent(admissionNo)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`🗑️ ${data.message}`);
        loadStudents();
        loadDashboardStats();
      } else {
        alert(`Error: ${data.message || 'Could not delete student'}`);
      }
    } catch (err) {
      alert(`Network Error: ${err.message}`);
    }
  };

  // ==============================================
  // 11. TEACHER DIRECTORY MANAGEMENT
  // ==============================================
  async function loadTeachers() {
    try {
      const res = await fetch(`${API_BASE}/api/admin/teachers`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) throw new Error('Failed to fetch teachers list');
      const data = await res.json();
      if (data.success && data.teachers) {
        globalTeachers = data.teachers;
        renderTeacherTable(globalTeachers);
      }
    } catch (err) {
      console.warn('Could not load teachers from API:', err.message);
    }
  }

  function renderTeacherTable(teachers) {
    const tbody = document.getElementById('teacherDirectoryTableBody');
    if (!tbody) return;

    if (teachers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">No faculty members registered yet. Click "+ Add New Teacher" to add faculty.</td></tr>`;
      return;
    }

    tbody.innerHTML = teachers.map(t => `
      <tr>
        <td><strong>${t.teacher_id}</strong></td>
        <td>
          <div style="font-weight:800; color:var(--admin-primary-dark);">${t.name}</div>
        </td>
        <td><span style="font-weight:700; color:#0a4d2e;">${t.subject}</span></td>
        <td>${t.designation || 'Faculty Member'}</td>
        <td>${t.assigned_class || 'General'}</td>
        <td><code>${t.email}</code></td>
        <td>${t.contact_phone || 'N/A'}</td>
        <td>
          <button type="button" class="btn-delete-student" onclick="deleteTeacher('${t.teacher_id}', '${t.name}')" title="Delete Faculty Member">
            <i class="fa-solid fa-trash-can"></i> Remove
          </button>
        </td>
      </tr>
    `).join('');
  }

  // Teacher Search Filter
  const searchTeacherInput = document.getElementById('searchTeacherInput');
  if (searchTeacherInput) {
    searchTeacherInput.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase().trim();
      const filtered = globalTeachers.filter(t =>
        t.name.toLowerCase().includes(term) ||
        t.teacher_id.toLowerCase().includes(term) ||
        t.subject.toLowerCase().includes(term) ||
        t.email.toLowerCase().includes(term)
      );
      renderTeacherTable(filtered);
    });
  }

  // Modals: Add Teacher
  const modalAddTeacher = document.getElementById('modalAddTeacher');
  const btnOpenAddTeacher = document.getElementById('btnOpenAddTeacher');
  const btnOpenAddTeacherFromOverview = document.getElementById('btnOpenAddTeacherFromOverview');
  const btnCloseAddTeacher = document.getElementById('btnCloseAddTeacher');
  const formAddTeacher = document.getElementById('formAddTeacher');

  function openTeacherModal() {
    if (modalAddTeacher) modalAddTeacher.classList.add('open');
  }

  function closeTeacherModal() {
    if (modalAddTeacher) modalAddTeacher.classList.remove('open');
  }

  if (btnOpenAddTeacher) btnOpenAddTeacher.addEventListener('click', openTeacherModal);
  if (btnOpenAddTeacherFromOverview) btnOpenAddTeacherFromOverview.addEventListener('click', openTeacherModal);
  if (btnCloseAddTeacher) btnCloseAddTeacher.addEventListener('click', closeTeacherModal);

  if (formAddTeacher) {
    formAddTeacher.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formAddTeacher.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

      const payload = {
        name: document.getElementById('newTeacherName').value.trim(),
        teacher_id: document.getElementById('newTeacherId').value.trim(),
        subject: document.getElementById('newTeacherSubject').value.trim(),
        designation: document.getElementById('newTeacherDesignation').value.trim(),
        assigned_class: document.getElementById('newTeacherClass').value.trim(),
        contact_phone: document.getElementById('newTeacherPhone').value.trim(),
        email: document.getElementById('newTeacherEmail').value.trim(),
        password: document.getElementById('newTeacherPassword').value.trim() || 'teacher123',
      };

      try {
        const res = await fetch(`${API_BASE}/api/admin/teachers`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          alert(`🎉 ${data.message}`);
          closeTeacherModal();
          formAddTeacher.reset();
          loadTeachers();
          loadDashboardStats();
        } else {
          alert(`Error: ${data.message || 'Could not register teacher'}`);
        }
      } catch (err) {
        alert(`Network Error: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  }

  // Delete Teacher Action
  window.deleteTeacher = async function (teacherId, teacherName) {
    const confirmed = confirm(`Are you sure you want to remove faculty member "${teacherName}" (${teacherId})?\n\nThis will permanently delete their teacher profile and administrative portal login access.`);
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/teachers/${encodeURIComponent(teacherId)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`🗑️ ${data.message}`);
        loadTeachers();
        loadDashboardStats();
      } else {
        alert(`Error: ${data.message || 'Could not delete teacher'}`);
      }
    } catch (err) {
      alert(`Network Error: ${err.message}`);
    }
  };

  // ==============================================
  // 12. TAKE DAILY ATTENDANCE SYSTEM
  // ==============================================
  let dailyAttendanceMap = {}; // admission_number -> { status: 'Present'|'Absent', remarks: '' }
  let isCurrentAttendanceClosed = false;
  const attendanceDateInput = document.getElementById('attendanceDateInput');
  const attendanceClassSelect = document.getElementById('attendanceClassSelect');
  const takeAttendanceTableBody = document.getElementById('takeAttendanceTableBody');

  if (attendanceDateInput) {
    const today = new Date().toISOString().split('T')[0];
    attendanceDateInput.value = today;
  }

  function populateAttendanceClassSelect() {
    if (!attendanceClassSelect) return;
    const classes = getUniqueClassesList();
    const currentVal = attendanceClassSelect.value;
    attendanceClassSelect.innerHTML = classes.map(c => `
      <option value="${c}">${c}</option>
    `).join('');

    if (currentVal && classes.includes(currentVal)) {
      attendanceClassSelect.value = currentVal;
    } else if (isTeacher && currentTeacher && currentTeacher.assigned_class) {
      const found = classes.find(c => currentTeacher.assigned_class.toLowerCase().includes(c.toLowerCase()));
      if (found) attendanceClassSelect.value = found;
    }
  }

  function updateAttendanceTallies() {
    const statuses = Object.values(dailyAttendanceMap).map(v => v.status);
    const total = statuses.length;
    const present = statuses.filter(s => s === 'Present').length;
    const absent = statuses.filter(s => s === 'Absent').length;

    const elTotal = document.getElementById('tallyTotal');
    const elP = document.getElementById('tallyPresent');
    const elA = document.getElementById('tallyAbsent');

    if (elTotal) elTotal.textContent = total;
    if (elP) elP.textContent = present;
    if (elA) elA.textContent = absent;
  }

  async function renderTakeAttendanceTable() {
    if (!takeAttendanceTableBody) return;
    const selClass = attendanceClassSelect?.value || 'Grade 5';
    const selDate = attendanceDateInput?.value || new Date().toISOString().split('T')[0];
    const banner = document.getElementById('attendanceLockedBanner');
    const btnSubmit = document.getElementById('btnSubmitDailyAttendance');
    const btnAllP = document.getElementById('btnMarkAllPresent');
    const btnAllA = document.getElementById('btnMarkAllAbsent');

    const studentsInClass = globalStudents
      .filter(s => s.class === selClass || (s.class && s.class.startsWith(selClass)))
      .sort((a, b) => (a.roll_number || 0) - (b.roll_number || 0));

    if (studentsInClass.length === 0) {
      isCurrentAttendanceClosed = false;
      if (banner) banner.style.display = 'none';
      dailyAttendanceMap = {};
      updateAttendanceTallies();
      takeAttendanceTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding:3rem; color:#64748b;">
            <i class="fa-solid fa-folder-open" style="font-size:2rem; color:#cbd5e1; display:block; margin-bottom:0.5rem;"></i>
            <strong>No students registered in ${selClass} yet.</strong>
          </td>
        </tr>
      `;
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Submit Attendance';
        btnSubmit.classList.remove('btn-attendance-locked');
      }
      return;
    }

    // Check if daily attendance is already submitted for date & class to see if closed
    let existingRecords = {};
    let attendanceDoc = null;
    isCurrentAttendanceClosed = false;

    try {
      const res = await fetch(`${API_BASE}/api/admin/attendance/daily?class=${encodeURIComponent(selClass)}&date=${encodeURIComponent(selDate)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.isClosed && data.attendance) {
        isCurrentAttendanceClosed = true;
        attendanceDoc = data.attendance;
        if (data.attendance.records) {
          data.attendance.records.forEach(r => {
            existingRecords[r.student_id] = { status: r.status, remarks: r.remarks || '' };
          });
        }
      }
    } catch (err) {
      console.warn('Could not fetch daily attendance status:', err);
    }

    // Toggle Closed vs Open UI for this class and date
    if (isCurrentAttendanceClosed && attendanceDoc) {
      if (banner) {
        banner.style.display = 'flex';
        const titleEl = document.getElementById('attendanceLockedTitle');
        const descEl = document.getElementById('attendanceLockedDesc');
        const badgeEl = document.getElementById('attendanceLockedBadge');
        if (titleEl) titleEl.textContent = `Attendance Closed for ${selClass} on ${selDate}`;
        if (descEl) descEl.textContent = `Attendance for ${selClass} has already been recorded and submitted on ${selDate} by ${attendanceDoc.marked_by || 'Faculty'} (${attendanceDoc.present_count} Present, ${attendanceDoc.absent_count} Absent). To prevent double-entry, this register is closed for today and will automatically reopen next day.`;
        if (badgeEl) badgeEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Recorded Successfully &bull; ${attendanceDoc.present_count} P / ${attendanceDoc.absent_count} A`;
      }
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<i class="fa-solid fa-lock"></i> Attendance Closed for Today';
        btnSubmit.classList.add('btn-attendance-locked');
      }
      if (btnAllP) btnAllP.disabled = true;
      if (btnAllA) btnAllA.disabled = true;
    } else {
      if (banner) banner.style.display = 'none';
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Submit Attendance';
        btnSubmit.classList.remove('btn-attendance-locked');
      }
      if (btnAllP) btnAllP.disabled = false;
      if (btnAllA) btnAllA.disabled = false;
    }

    dailyAttendanceMap = {};
    studentsInClass.forEach(s => {
      const adm = s.admission_number;
      dailyAttendanceMap[adm] = existingRecords[adm] || { status: 'Present', remarks: '' };
    });

    takeAttendanceTableBody.innerHTML = studentsInClass.map(s => {
      const adm = s.admission_number;
      const cur = dailyAttendanceMap[adm];
      const disabledAttr = isCurrentAttendanceClosed ? 'disabled' : '';

      return `
        <tr data-student-id="${adm}">
          <td><strong>#${s.roll_number || 1}</strong></td>
          <td><code>${adm}</code></td>
          <td>
            <div style="font-weight:800; color:var(--admin-primary-dark);">${s.name}</div>
            <div style="font-size:0.75rem; color:#64748b;">Guardian: ${s.parent_details?.father_name || 'N/A'}</div>
          </td>
          <td>${s.class} &bull; ${s.section || 'A'}</td>
          <td style="text-align: center;">
            <div class="att-btn-group">
              <button type="button" class="att-btn att-p ${cur.status === 'Present' ? 'active' : ''}" onclick="setStudentAttendanceStatus('${adm}', 'Present')" ${disabledAttr}>
                <i class="fa-solid fa-check"></i> Present
              </button>
              <button type="button" class="att-btn att-a ${cur.status === 'Absent' ? 'active' : ''}" onclick="setStudentAttendanceStatus('${adm}', 'Absent')" ${disabledAttr}>
                <i class="fa-solid fa-xmark"></i> Absent
              </button>
            </div>
          </td>
          <td>
            <input type="text" class="admin-input-control" placeholder="${isCurrentAttendanceClosed ? 'No remarks' : 'Optional remark...'}" value="${cur.remarks || ''}" onchange="setStudentAttendanceRemark('${adm}', this.value)" style="padding:0.35rem 0.6rem; font-size:0.8rem;" ${disabledAttr}>
          </td>
        </tr>
      `;
    }).join('');

    updateAttendanceTallies();
  }

  window.setStudentAttendanceStatus = function(adm, status) {
    if (isCurrentAttendanceClosed) return;
    if (!dailyAttendanceMap[adm]) dailyAttendanceMap[adm] = { status: 'Present', remarks: '' };
    dailyAttendanceMap[adm].status = status;

    const row = document.querySelector(`tr[data-student-id="${adm}"]`);
    if (row) {
      row.querySelectorAll('.att-btn').forEach(btn => btn.classList.remove('active'));
      if (status === 'Present') row.querySelector('.att-p')?.classList.add('active');
      if (status === 'Absent') row.querySelector('.att-a')?.classList.add('active');
    }
    updateAttendanceTallies();
  };

  window.setStudentAttendanceRemark = function(adm, remark) {
    if (isCurrentAttendanceClosed) return;
    if (!dailyAttendanceMap[adm]) dailyAttendanceMap[adm] = { status: 'Present', remarks: '' };
    dailyAttendanceMap[adm].remarks = remark;
  };

  if (attendanceDateInput) attendanceDateInput.addEventListener('change', renderTakeAttendanceTable);
  if (attendanceClassSelect) attendanceClassSelect.addEventListener('change', renderTakeAttendanceTable);

  const btnMarkAllPresent = document.getElementById('btnMarkAllPresent');
  if (btnMarkAllPresent) {
    btnMarkAllPresent.addEventListener('click', () => {
      if (isCurrentAttendanceClosed) return;
      Object.keys(dailyAttendanceMap).forEach(adm => {
        setStudentAttendanceStatus(adm, 'Present');
      });
    });
  }

  const btnMarkAllAbsent = document.getElementById('btnMarkAllAbsent');
  if (btnMarkAllAbsent) {
    btnMarkAllAbsent.addEventListener('click', () => {
      if (isCurrentAttendanceClosed) return;
      Object.keys(dailyAttendanceMap).forEach(adm => {
        setStudentAttendanceStatus(adm, 'Absent');
      });
    });
  }

  const btnSubmitDailyAttendance = document.getElementById('btnSubmitDailyAttendance');
  if (btnSubmitDailyAttendance) {
    btnSubmitDailyAttendance.addEventListener('click', async () => {
      if (isCurrentAttendanceClosed) {
        alert('Attendance for this class on this date has already been recorded and is closed for today. It will reopen next day.');
        return;
      }

      const selClass = attendanceClassSelect?.value;
      const selDate = attendanceDateInput?.value;

      if (!selClass || !selDate) {
        alert('Please select both class and attendance date.');
        return;
      }

      const records = Object.entries(dailyAttendanceMap).map(([adm, val]) => {
        const student = globalStudents.find(s => s.admission_number === adm);
        return {
          student_id: adm,
          name: student ? student.name : adm,
          roll_number: student ? student.roll_number : 1,
          status: val.status === 'Absent' ? 'Absent' : 'Present',
          remarks: val.remarks || ''
        };
      });

      if (records.length === 0) {
        alert('No students to mark attendance for.');
        return;
      }

      const originalHtml = btnSubmitDailyAttendance.innerHTML;
      btnSubmitDailyAttendance.disabled = true;
      btnSubmitDailyAttendance.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

      try {
        const res = await fetch(`${API_BASE}/api/admin/attendance/daily`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            class: selClass,
            date: selDate,
            records
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          alert(`✅ ${data.message}`);
          await renderTakeAttendanceTable();
          loadStudents();
          loadDashboardStats();
        } else {
          alert(`Error: ${data.message || 'Could not save attendance'}`);
          if (data.isClosed) {
            await renderTakeAttendanceTable();
          }
        }
      } catch (err) {
        alert(`Network Error: ${err.message}`);
      } finally {
        if (!isCurrentAttendanceClosed) {
          btnSubmitDailyAttendance.disabled = false;
          btnSubmitDailyAttendance.innerHTML = originalHtml;
        }
      }
    });
  }

  // ==============================================
  // 13. FACULTY LEAVE APPLICATION MANAGEMENT
  // ==============================================
  const formApplyLeave = document.getElementById('formApplyLeave');
  const leaveStartDate = document.getElementById('leaveStartDate');
  const leaveEndDate = document.getElementById('leaveEndDate');
  const leaveDaysCount = document.getElementById('leaveDaysCount');
  const leaveHistoryTableBody = document.getElementById('leaveHistoryTableBody');

  if (leaveStartDate && leaveEndDate) {
    const today = new Date().toISOString().split('T')[0];
    leaveStartDate.value = today;
    leaveEndDate.value = today;

    const updateDays = () => {
      const start = new Date(leaveStartDate.value);
      const end = new Date(leaveEndDate.value);
      if (!isNaN(start) && !isNaN(end) && end >= start) {
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        if (leaveDaysCount) leaveDaysCount.value = diffDays;
      }
    };

    leaveStartDate.addEventListener('change', updateDays);
    leaveEndDate.addEventListener('change', updateDays);
  }

  async function loadTeacherLeaves() {
    if (!leaveHistoryTableBody) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/leaves`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success && data.leaves) {
        if (data.leaves.length === 0) {
          leaveHistoryTableBody.innerHTML = `
            <tr>
              <td colspan="7" style="text-align:center; padding:2rem; color:#64748b;">
                No leave applications submitted yet.
              </td>
            </tr>
          `;
          return;
        }

        leaveHistoryTableBody.innerHTML = data.leaves.map(l => {
          let statusBadge = 'status-pending';
          if (l.status === 'Approved') statusBadge = 'status-paid';
          else if (l.status === 'Rejected') statusBadge = 'status-partial';

          return `
            <tr>
              <td><strong>${l.applied_date}</strong></td>
              <td><span style="font-weight:700; color:var(--admin-primary);">${l.leave_type}</span></td>
              <td>${l.start_date} &rarr; ${l.end_date}</td>
              <td><strong>${l.days_count} Day(s)</strong></td>
              <td>${l.reason}</td>
              <td>${l.substitute_teacher || 'Internal'}</td>
              <td><span class="status-pill ${statusBadge}">${l.status}</span></td>
            </tr>
          `;
        }).join('');
      }
    } catch (err) {
      console.warn('Could not load leaves:', err);
    }
  }

  if (formApplyLeave) {
    formApplyLeave.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formApplyLeave.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting to Admin...';

      const payload = {
        leave_type: document.getElementById('leaveTypeSelect').value,
        start_date: leaveStartDate.value,
        end_date: leaveEndDate.value,
        days_count: Number(leaveDaysCount.value) || 1,
        reason: document.getElementById('leaveReason').value.trim(),
        substitute_teacher: document.getElementById('leaveSubstitute')?.value.trim() || ''
      };

      try {
        const res = await fetch(`${API_BASE}/api/admin/leaves`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok && data.success) {
          alert(`🎉 ${data.message}`);
          formApplyLeave.reset();
          const today = new Date().toISOString().split('T')[0];
          if (leaveStartDate) leaveStartDate.value = today;
          if (leaveEndDate) leaveEndDate.value = today;
          if (leaveDaysCount) leaveDaysCount.value = 1;
          loadTeacherLeaves();
        } else {
          alert(`Error: ${data.message || 'Could not submit leave'}`);
        }
      } catch (err) {
        alert(`Network Error: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  }

  // =========================================
  // NOTICE BOARD MANAGEMENT (Admin Only)
  // =========================================
  const formPublishNotice = document.getElementById('formPublishNotice');
  const noticeTitle = document.getElementById('noticeTitle');
  const noticeCategory = document.getElementById('noticeCategory');
  const noticeFileInput = document.getElementById('noticeFileInput');
  const noticeDropZone = document.getElementById('noticeDropZone');
  const noticeFileName = document.getElementById('noticeFileName');
  const noticeUploadStatus = document.getElementById('noticeUploadStatus');
  const btnPublishNotice = document.getElementById('btnPublishNotice');
  const adminNoticesList = document.getElementById('adminNoticesList');
  const btnRefreshNotices = document.getElementById('btnRefreshNotices');

  // Drop zone interactions
  if (noticeDropZone && noticeFileInput) {
    noticeDropZone.addEventListener('click', () => noticeFileInput.click());

    noticeDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      noticeDropZone.style.borderColor = '#0a4d2e';
      noticeDropZone.style.background = '#f0fdf4';
    });

    noticeDropZone.addEventListener('dragleave', () => {
      noticeDropZone.style.borderColor = '#cbd5e1';
      noticeDropZone.style.background = '#f8fafc';
    });

    noticeDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      noticeDropZone.style.borderColor = '#cbd5e1';
      noticeDropZone.style.background = '#f8fafc';
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        noticeFileInput.files = e.dataTransfer.files;
        handleNoticeFileSelect();
      }
    });

    noticeFileInput.addEventListener('change', handleNoticeFileSelect);
  }

  function handleNoticeFileSelect() {
    if (noticeFileInput.files && noticeFileInput.files.length > 0) {
      const file = noticeFileInput.files[0];
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      if (noticeFileName) {
        noticeFileName.textContent = `${file.name} (${sizeMB} MB)`;
        noticeFileName.style.display = 'block';
      }
      noticeDropZone.style.borderColor = '#16a34a';
      noticeDropZone.style.background = '#f0fdf4';
    }
  }

  function showNoticeStatus(msg, type) {
    if (!noticeUploadStatus) return;
    noticeUploadStatus.style.display = 'block';
    noticeUploadStatus.textContent = msg;
    if (type === 'success') {
      noticeUploadStatus.style.background = '#dcfce7';
      noticeUploadStatus.style.color = '#166534';
    } else if (type === 'error') {
      noticeUploadStatus.style.background = '#fee2e2';
      noticeUploadStatus.style.color = '#991b1b';
    } else {
      noticeUploadStatus.style.background = '#dbeafe';
      noticeUploadStatus.style.color = '#1e40af';
    }
  }

  // Publish notice form submit
  if (formPublishNotice) {
    formPublishNotice.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = noticeTitle ? noticeTitle.value.trim() : '';
      const category = noticeCategory ? noticeCategory.value : 'General';

      if (!title) {
        showNoticeStatus('Please enter a notice heading.', 'error');
        return;
      }
      if (!noticeFileInput || !noticeFileInput.files || noticeFileInput.files.length === 0) {
        showNoticeStatus('Please select a document file to upload.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('file', noticeFileInput.files[0]);

      if (btnPublishNotice) {
        btnPublishNotice.disabled = true;
        btnPublishNotice.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading to Google Drive...';
      }
      showNoticeStatus('Uploading document to Google Drive...', 'info');

      try {
        const res = await fetch(`${API_BASE}/api/notices/upload`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData,
        });

        const data = await res.json();

        if (data.success) {
          showNoticeStatus('Notice published successfully!', 'success');
          formPublishNotice.reset();
          if (noticeFileName) { noticeFileName.style.display = 'none'; noticeFileName.textContent = ''; }
          if (noticeDropZone) { noticeDropZone.style.borderColor = '#cbd5e1'; noticeDropZone.style.background = '#f8fafc'; }
          loadAdminNotices();
        } else {
          showNoticeStatus(data.message || 'Failed to publish notice.', 'error');
        }
      } catch (err) {
        console.error('Notice upload error:', err);
        showNoticeStatus('Network error. Please check your connection.', 'error');
      } finally {
        if (btnPublishNotice) {
          btnPublishNotice.disabled = false;
          btnPublishNotice.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Publish Notice';
        }
      }
    });
  }

  // Load all notices for admin panel
  async function loadAdminNotices() {
    if (!adminNoticesList) return;
    adminNoticesList.innerHTML = '<div style="text-align:center; padding:2rem; color:#94a3b8;"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem; display:block; margin-bottom:0.5rem;"></i> Loading notices...</div>';

    try {
      const res = await fetch(`${API_BASE}/api/notices/all`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();

      if (!data.success || !data.notices || data.notices.length === 0) {
        adminNoticesList.innerHTML = '<div style="text-align:center; padding:2rem; color:#94a3b8;"><i class="fa-solid fa-inbox" style="font-size:2rem; display:block; margin-bottom:0.5rem;"></i> No notices published yet.</div>';
        return;
      }

      adminNoticesList.innerHTML = data.notices.map(n => {
        const date = new Date(n.publishDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        const statusBadge = n.isActive
          ? '<span style="background:#dcfce7; color:#166534; padding:2px 8px; border-radius:12px; font-size:0.72rem; font-weight:700;">ACTIVE</span>'
          : '<span style="background:#fee2e2; color:#991b1b; padding:2px 8px; border-radius:12px; font-size:0.72rem; font-weight:700;">HIDDEN</span>';

        const categoryColors = {
          General: '#64748b', Academic: '#2563eb', Examination: '#7c3aed', Holiday: '#16a34a',
          Circular: '#0891b2', Admission: '#d97706', Event: '#db2777', Other: '#6b7280'
        };
        const catColor = categoryColors[n.category] || '#64748b';

        return `
          <div style="display:flex; align-items:flex-start; gap:12px; padding:12px; border-bottom:1px solid #f1f5f9; transition: background 0.2s;" onmouseenter="this.style.background='#f8fafc'" onmouseleave="this.style.background='transparent'">
            <div style="width:42px; height:42px; border-radius:10px; background:linear-gradient(135deg, #0a4d2e, #166534); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <i class="fa-solid fa-file-pdf" style="color:#fff; font-size:1rem;"></i>
            </div>
            <div style="flex:1; min-width:0;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:3px;">
                <a href="${n.driveViewLink}" target="_blank" rel="noopener" style="font-weight:700; font-size:0.88rem; color:#1e293b; text-decoration:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${n.title}">${n.title}</a>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:0.76rem;">
                <span style="color:${catColor}; font-weight:700;">${n.category}</span>
                <span style="color:#94a3b8;">&bull;</span>
                <span style="color:#94a3b8;">${date}</span>
                ${statusBadge}
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-shrink:0;">
              <button type="button" onclick="toggleNotice('${n._id}')" title="${n.isActive ? 'Hide' : 'Show'} Notice" style="width:32px; height:32px; border-radius:8px; border:1px solid #e2e8f0; background:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:0.82rem; color:${n.isActive ? '#d97706' : '#16a34a'}; transition: all 0.2s;">
                <i class="fa-solid fa-${n.isActive ? 'eye-slash' : 'eye'}"></i>
              </button>
              <button type="button" onclick="deleteNotice('${n._id}', '${n.title.replace(/'/g, "\\'")}')" title="Delete Notice" style="width:32px; height:32px; border-radius:8px; border:1px solid #fecaca; background:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:0.82rem; color:#dc2626; transition: all 0.2s;">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');

    } catch (err) {
      console.error('Load notices error:', err);
      adminNoticesList.innerHTML = '<div style="text-align:center; padding:2rem; color:#dc2626;">Failed to load notices.</div>';
    }
  }

  // Toggle notice active/hidden
  window.toggleNotice = async function(id) {
    try {
      const res = await fetch(`${API_BASE}/api/notices/${id}/toggle`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        loadAdminNotices();
      } else {
        alert(data.message || 'Failed to toggle notice.');
      }
    } catch (err) {
      console.error('Toggle notice error:', err);
      alert('Network error.');
    }
  };

  // Delete notice
  window.deleteNotice = async function(id, title) {
    if (!confirm(`Are you sure you want to permanently delete this notice?\n\n"${title}"\n\nThis will also remove the file from Google Drive.`)) return;

    try {
      const res = await fetch(`${API_BASE}/api/notices/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        loadAdminNotices();
      } else {
        alert(data.message || 'Failed to delete notice.');
      }
    } catch (err) {
      console.error('Delete notice error:', err);
      alert('Network error.');
    }
  };

  if (btnRefreshNotices) {
    btnRefreshNotices.addEventListener('click', loadAdminNotices);
  }

  // ==============================================
  // --- 16. Teacher Feature: Publish Subject Marks ---
  // ==============================================
  const publishExamSelect = document.getElementById('publishExamSelect');
  const publishCustomExamInput = document.getElementById('publishCustomExamInput');
  const publishClassSelect = document.getElementById('publishClassSelect');
  const publishSubjectInput = document.getElementById('publishSubjectInput');
  const publishMaxMarks = document.getElementById('publishMaxMarks');
  const btnReloadPublishSheet = document.getElementById('btnReloadPublishSheet');
  const btnPublishSubjectMarks = document.getElementById('btnPublishSubjectMarks');
  const publishMarksTableBody = document.getElementById('publishMarksTableBody');
  const publishStatusBanner = document.getElementById('publishStatusBanner');

  const pubSummaryTotal = document.getElementById('pubSummaryTotal');
  const pubSummaryFilled = document.getElementById('pubSummaryFilled');
  const pubSummaryAvg = document.getElementById('pubSummaryAvg');
  const pubTeacherGreeting = document.getElementById('pubTeacherGreeting');

  let currentPublishRoster = [];

  function getSubjectGradeLabel(obtained, max) {
    if (!max || max <= 0 || obtained === null || obtained === undefined || obtained === '') return '-';
    const num = Number(obtained);
    if (isNaN(num)) return '-';
    const pct = (num / Number(max)) * 100;
    if (pct >= 91) return 'A1';
    if (pct >= 81) return 'A2';
    if (pct >= 71) return 'B1';
    if (pct >= 61) return 'B2';
    if (pct >= 51) return 'C1';
    if (pct >= 41) return 'C2';
    if (pct >= 33) return 'D';
    return 'E';
  }

  function getGradeBg(grade) {
    if (grade === 'A1') return '#ecfdf5';
    if (grade === 'A2') return '#f0fdf4';
    if (grade === 'B1' || grade === 'B2') return '#eff6ff';
    if (grade === 'C1' || grade === 'C2') return '#fefce8';
    if (grade === 'D') return '#fff7ed';
    if (grade === 'E') return '#fef2f2';
    return '#f1f5f9';
  }

  function getGradeColor(grade) {
    if (grade === 'A1') return '#047857';
    if (grade === 'A2') return '#16a34a';
    if (grade === 'B1' || grade === 'B2') return '#2563eb';
    if (grade === 'C1' || grade === 'C2') return '#ca8a04';
    if (grade === 'D') return '#ea580c';
    if (grade === 'E') return '#dc2626';
    return '#64748b';
  }

  function getEffectiveExamName() {
    if (!publishExamSelect) return 'Term 1 Conceptual Assessment 2026';
    if (publishExamSelect.value === '__CUSTOM__') {
      return (publishCustomExamInput && publishCustomExamInput.value.trim()) || 'Custom Examination';
    }
    return publishExamSelect.value;
  }

  function initPublishMarksView() {
    if (!isTeacher) return;

    if (pubTeacherGreeting && currentTeacher) {
      pubTeacherGreeting.textContent = `${currentTeacher.name || 'Faculty Member'} — ${currentTeacher.subject || 'Subject'} Register`;
    }

    // Populate Class select
    if (publishClassSelect) {
      const classes = getUniqueClassesList();
      const currentVal = publishClassSelect.value;
      publishClassSelect.innerHTML = classes.map(c => `<option value="${c}">${c}</option>`).join('');

      if (currentVal && classes.includes(currentVal)) {
        publishClassSelect.value = currentVal;
      } else if (currentTeacher && currentTeacher.assigned_class) {
        const found = classes.find(c => currentTeacher.assigned_class.toLowerCase().includes(c.toLowerCase()));
        if (found) publishClassSelect.value = found;
      }
    }

    // Auto-fill teacher subject if empty
    if (publishSubjectInput && !publishSubjectInput.value && currentTeacher && currentTeacher.subject) {
      const sLower = currentTeacher.subject.toLowerCase();
      if (sLower.includes('math')) {
        publishSubjectInput.value = 'Mathematics & Vedic Logic';
      } else if (sLower.includes('sci') || sLower.includes('stem')) {
        publishSubjectInput.value = 'Science & Experiential STEM';
      } else if (sLower.includes('eng')) {
        publishSubjectInput.value = 'English Language & Literature';
      } else if (sLower.includes('social') || sLower.includes('heritage')) {
        publishSubjectInput.value = 'Social Sciences & Bihar Heritage';
      } else if (sLower.includes('hin') || sLower.includes('sanskrit')) {
        publishSubjectInput.value = 'Hindi / Classical Sanskrit';
      } else if (sLower.includes('comp') || sLower.includes('robot') || sLower.includes('code')) {
        publishSubjectInput.value = 'Computer & Robotics Coding';
      } else {
        publishSubjectInput.value = currentTeacher.subject;
      }
    }

    loadPublishMarksRoster();
  }

  async function loadPublishMarksRoster() {
    if (!publishMarksTableBody) return;
    const selectedClass = publishClassSelect ? publishClassSelect.value : 'Grade 5';
    const selectedExam = getEffectiveExamName();
    const selectedSubject = publishSubjectInput ? publishSubjectInput.value.trim() : '';

    publishMarksTableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 2.5rem; color: #64748b;">
          <i class="fa-solid fa-spinner fa-spin fa-2x" style="color: #0a4d2e; margin-bottom: 0.5rem; display: block;"></i>
          Loading student roster for ${selectedClass}...
        </td>
      </tr>
    `;

    try {
      const url = `${API_BASE}/api/admin/results/class-subject?classGrade=${encodeURIComponent(selectedClass)}&examination=${encodeURIComponent(selectedExam)}&subjectName=${encodeURIComponent(selectedSubject)}`;
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();

      if (!data.success || !Array.isArray(data.students) || data.students.length === 0) {
        publishMarksTableBody.innerHTML = `
          <tr>
            <td colspan="8" style="text-align: center; padding: 2rem; color: #64748b;">
              <i class="fa-solid fa-user-slash" style="font-size: 1.8rem; color: #94a3b8; display: block; margin-bottom: 0.5rem;"></i>
              No students enrolled in ${selectedClass}. Try selecting another grade.
            </td>
          </tr>
        `;
        currentPublishRoster = [];
        updatePublishSummary();
        return;
      }

      currentPublishRoster = data.students;
      renderPublishMarksTable();
    } catch (err) {
      console.error('Error fetching class roster for marks:', err);
      publishMarksTableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 2rem; color: #ef4444;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.8rem; display: block; margin-bottom: 0.5rem;"></i>
            Failed to load student roster: ${err.message}
          </td>
        </tr>
      `;
    }
  }

  function renderPublishMarksTable() {
    if (!publishMarksTableBody) return;
    const maxMarks = Number(publishMaxMarks ? publishMaxMarks.value : 100) || 100;

    publishMarksTableBody.innerHTML = currentPublishRoster.map((st, idx) => {
      const hasExisting = st.obtained_marks !== null && st.obtained_marks !== undefined;
      const initialVal = hasExisting ? st.obtained_marks : '';
      const initialGrade = hasExisting ? getSubjectGradeLabel(st.obtained_marks, maxMarks) : '-';
      const statusBadge = hasExisting
        ? `<span class="badge-status-published" id="statusBadge-${st.admission_number}" style="display:inline-flex; align-items:center; gap:0.25rem; background:#dcfce7; color:#166534; font-size:0.75rem; font-weight:700; padding:0.2rem 0.55rem; border-radius:9999px;"><i class="fa-solid fa-check"></i> Published</span>`
        : `<span class="badge-status-pending" id="statusBadge-${st.admission_number}" style="display:inline-flex; align-items:center; gap:0.25rem; background:#f1f5f9; color:#64748b; font-size:0.75rem; font-weight:700; padding:0.2rem 0.55rem; border-radius:9999px;"><i class="fa-regular fa-clock"></i> Not Entered</span>`;

      return `
        <tr data-adm="${st.admission_number}">
          <td style="text-align: center;"><span class="roll-badge">#${st.roll_number || (idx + 1)}</span></td>
          <td><strong style="color: #0f172a; font-family: monospace; font-size: 0.9rem;">${st.admission_number}</strong></td>
          <td>
            <div style="font-weight: 800; color: #0a4d2e; font-size: 0.95rem;">${st.name}</div>
          </td>
          <td><span class="grade-pill-tag">${st.class} &bull; ${st.section || 'A'}</span></td>
          <td style="text-align: center; font-weight: 700; color: #475569;" class="cell-max-marks">${maxMarks}</td>
          <td style="text-align: center;">
            <input
              type="number"
              class="admin-input-control publish-marks-input"
              data-adm="${st.admission_number}"
              min="0"
              max="${maxMarks}"
              step="0.5"
              placeholder="0–${maxMarks}"
              value="${initialVal}"
              style="width: 120px; text-align: center; font-weight: 800; font-size: 1rem; color: #0f172a; margin: 0 auto; display: block;"
            >
          </td>
          <td style="text-align: center;">
            <span class="grade-badge" id="gradeBadge-${st.admission_number}" style="display:inline-block; font-weight: 800; font-size: 0.95rem; min-width: 32px; padding: 0.2rem 0.5rem; border-radius: 6px; background: ${getGradeBg(initialGrade)}; color: ${getGradeColor(initialGrade)};">
              ${initialGrade}
            </span>
          </td>
          <td style="text-align: center;">${statusBadge}</td>
        </tr>
      `;
    }).join('');

    // Attach real-time input listeners
    const inputs = publishMarksTableBody.querySelectorAll('.publish-marks-input');
    inputs.forEach(inp => {
      inp.addEventListener('input', () => {
        handleMarkInputChange(inp);
      });
    });

    updatePublishSummary();
  }

  function handleMarkInputChange(input) {
    const adm = input.getAttribute('data-adm');
    const maxMarks = Number(publishMaxMarks ? publishMaxMarks.value : 100) || 100;
    const gradeBadge = document.getElementById(`gradeBadge-${adm}`);
    const statusBadge = document.getElementById(`statusBadge-${adm}`);

    const rawVal = input.value.trim();
    if (rawVal === '') {
      if (gradeBadge) {
        gradeBadge.textContent = '-';
        gradeBadge.style.background = '#f1f5f9';
        gradeBadge.style.color = '#64748b';
      }
      if (statusBadge) {
        statusBadge.outerHTML = `<span class="badge-status-pending" id="statusBadge-${adm}" style="display:inline-flex; align-items:center; gap:0.25rem; background:#f1f5f9; color:#64748b; font-size:0.75rem; font-weight:700; padding:0.2rem 0.55rem; border-radius:9999px;"><i class="fa-regular fa-clock"></i> Not Entered</span>`;
      }
      updatePublishSummary();
      return;
    }

    let val = Number(rawVal);
    if (val < 0) {
      val = 0;
      input.value = 0;
    } else if (val > maxMarks) {
      val = maxMarks;
      input.value = maxMarks;
    }

    const effectiveVal = Number(input.value);
    const grade = getSubjectGradeLabel(effectiveVal, maxMarks);
    if (gradeBadge) {
      gradeBadge.textContent = grade;
      gradeBadge.style.background = getGradeBg(grade);
      gradeBadge.style.color = getGradeColor(grade);
    }
    if (statusBadge) {
      statusBadge.outerHTML = `<span class="badge-status-ready" id="statusBadge-${adm}" style="display:inline-flex; align-items:center; gap:0.25rem; background:#fef3c7; color:#92400e; font-size:0.75rem; font-weight:700; padding:0.2rem 0.55rem; border-radius:9999px;"><i class="fa-solid fa-pen"></i> Ready to Save</span>`;
    }

    updatePublishSummary();
  }

  function updatePublishSummary() {
    if (!pubSummaryTotal || !pubSummaryFilled || !pubSummaryAvg) return;
    const inputs = publishMarksTableBody ? Array.from(publishMarksTableBody.querySelectorAll('.publish-marks-input')) : [];
    const total = inputs.length;
    let filled = 0;
    let sum = 0;

    inputs.forEach(inp => {
      const val = inp.value.trim();
      if (val !== '') {
        const num = Number(val);
        if (!isNaN(num)) {
          filled++;
          sum += num;
        }
      }
    });

    pubSummaryTotal.textContent = total;
    pubSummaryFilled.textContent = filled;
    pubSummaryAvg.textContent = filled > 0 ? (sum / filled).toFixed(1) : '0.0';
  }

  async function submitPublishSubjectMarks() {
    if (!isTeacher) {
      alert('Security Guard: Only teacher accounts have access to publish subject marks.');
      return;
    }

    const selectedExam = getEffectiveExamName();
    const selectedClass = publishClassSelect ? publishClassSelect.value.trim() : 'Grade 5';
    const subjectName = publishSubjectInput ? publishSubjectInput.value.trim() : '';
    const maxMarks = Number(publishMaxMarks ? publishMaxMarks.value : 100);

    if (!selectedExam) {
      alert('Please select or specify an examination.');
      return;
    }
    if (!subjectName) {
      alert('Please enter the Subject name (e.g. Mathematics & Vedic Logic).');
      if (publishSubjectInput) publishSubjectInput.focus();
      return;
    }
    if (isNaN(maxMarks) || maxMarks <= 0) {
      alert('Please enter a valid Maximum Marks value greater than 0.');
      return;
    }

    const inputs = publishMarksTableBody ? Array.from(publishMarksTableBody.querySelectorAll('.publish-marks-input')) : [];
    if (inputs.length === 0) {
      alert('No students found in the roster to publish marks for.');
      return;
    }

    const marksData = [];
    inputs.forEach(inp => {
      const adm = inp.getAttribute('data-adm');
      const raw = inp.value.trim();
      if (raw !== '') {
        const num = Number(raw);
        if (!isNaN(num) && num >= 0 && num <= maxMarks) {
          marksData.push({
            admission_number: adm,
            obtained_marks: num,
          });
        }
      }
    });

    if (marksData.length === 0) {
      alert('Please enter marks for at least one student before saving.');
      return;
    }

    const confirmMsg = `Save & Publish Marks for ${marksData.length} students?\n\n` +
      `• Examination: ${selectedExam}\n` +
      `• Class: ${selectedClass}\n` +
      `• Subject: ${subjectName}\n` +
      `• Maximum Marks: ${maxMarks}\n\n` +
      `All entered marks will immediately update in each student's report card.`;

    if (!confirm(confirmMsg)) return;

    if (btnPublishSubjectMarks) {
      btnPublishSubjectMarks.disabled = true;
      btnPublishSubjectMarks.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Publishing to Cloud...';
    }

    try {
      const res = await fetch(`${API_BASE}/api/admin/results/publish-subject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          examination: selectedExam,
          subjectName,
          maxMarks,
          classGrade: selectedClass,
          marksData,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Server error while publishing marks');
      }

      showPublishStatusBanner(
        `✓ ${data.message || 'Subject marks published successfully!'}`,
        'success'
      );

      // Refresh global students to reflect in Academic Results tab
      loadStudents();

      // Reload current roster to show published status and marks
      await loadPublishMarksRoster();
    } catch (err) {
      console.error('Failed to publish marks:', err);
      showPublishStatusBanner(`Error: ${err.message}`, 'error');
      alert(`Publishing Failed: ${err.message}`);
    } finally {
      if (btnPublishSubjectMarks) {
        btnPublishSubjectMarks.disabled = false;
        btnPublishSubjectMarks.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save &amp; Publish Subject Marks';
      }
    }
  }

  function showPublishStatusBanner(msg, type) {
    if (!publishStatusBanner) return;
    publishStatusBanner.style.display = 'block';
    if (type === 'success') {
      publishStatusBanner.style.background = '#dcfce7';
      publishStatusBanner.style.color = '#166534';
      publishStatusBanner.style.border = '1.5px solid #86efac';
    } else {
      publishStatusBanner.style.background = '#fee2e2';
      publishStatusBanner.style.color = '#991b1b';
      publishStatusBanner.style.border = '1.5px solid #fca5a5';
    }
    publishStatusBanner.innerHTML = msg;
    setTimeout(() => {
      publishStatusBanner.style.display = 'none';
    }, 6000);
  }

  // Publish marks event wiring
  if (publishExamSelect) {
    publishExamSelect.addEventListener('change', () => {
      if (publishExamSelect.value === '__CUSTOM__') {
        if (publishCustomExamInput) {
          publishCustomExamInput.style.display = 'block';
          publishCustomExamInput.focus();
        }
      } else {
        if (publishCustomExamInput) publishCustomExamInput.style.display = 'none';
        loadPublishMarksRoster();
      }
    });
  }

  if (publishCustomExamInput) {
    publishCustomExamInput.addEventListener('change', () => {
      loadPublishMarksRoster();
    });
  }

  if (publishClassSelect) {
    publishClassSelect.addEventListener('change', () => {
      loadPublishMarksRoster();
    });
  }

  if (publishSubjectInput) {
    publishSubjectInput.addEventListener('change', () => {
      loadPublishMarksRoster();
    });
  }

  if (publishMaxMarks) {
    publishMaxMarks.addEventListener('change', () => {
      const newMax = Number(publishMaxMarks.value) || 100;
      if (publishMarksTableBody) {
        const cells = publishMarksTableBody.querySelectorAll('.cell-max-marks');
        cells.forEach(c => c.textContent = newMax);
        const inputs = publishMarksTableBody.querySelectorAll('.publish-marks-input');
        inputs.forEach(inp => {
          inp.max = newMax;
          inp.placeholder = `0–${newMax}`;
          handleMarkInputChange(inp);
        });
      }
    });
  }

  if (btnReloadPublishSheet) {
    btnReloadPublishSheet.addEventListener('click', () => {
      loadPublishMarksRoster();
    });
  }

  if (btnPublishSubjectMarks) {
    btnPublishSubjectMarks.addEventListener('click', () => {
      submitPublishSubjectMarks();
    });
  }

  // Initial Load
  loadDashboardStats();
  loadStudents();
  populateAttendanceClassSelect();
  loadTeacherLeaves();
  if (!isTeacher) {
    loadTeachers();
    loadAdminNotices();
  }
});
