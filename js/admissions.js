/**
 * NALANDA CONCEPT SCHOOL - ADMISSIONS PORTAL JAVASCRIPT
 * Multi-step Application Wizard, Live Status Tracker & Interactive FAQs
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- 1. Multi-Step Form Wizard ---
  const wizardForm = document.getElementById('admissionWizardForm');
  const wizardBullets = document.querySelectorAll('.wizard-step-bullet');
  const wizardPanes = document.querySelectorAll('.wizard-pane');
  const btnNext = document.getElementById('wizardNext');
  const btnPrev = document.getElementById('wizardPrev');
  const btnSubmit = document.getElementById('wizardSubmit');
  
  let currentStep = 1;
  const totalSteps = 3;

  const updateWizardUI = (step) => {
    // Update panes
    wizardPanes.forEach(pane => {
      pane.classList.remove('active');
      if (parseInt(pane.getAttribute('data-step')) === step) {
        pane.classList.add('active');
      }
    });

    // Update bullets
    wizardBullets.forEach(bullet => {
      const bStep = parseInt(bullet.getAttribute('data-step'));
      bullet.classList.remove('active', 'completed');
      if (bStep === step) {
        bullet.classList.add('active');
      } else if (bStep < step) {
        bullet.classList.add('completed');
      }
    });

    // Update buttons
    if (btnPrev) {
      btnPrev.style.display = step === 1 ? 'none' : 'inline-flex';
    }
    if (btnNext) {
      btnNext.style.display = step === totalSteps ? 'none' : 'inline-flex';
    }
    if (btnSubmit) {
      btnSubmit.style.display = step === totalSteps ? 'inline-flex' : 'none';
    }

    // Scroll to wizard top smoothly
    const wizardContainer = document.getElementById('apply');
    if (wizardContainer) {
      wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const validateStep = (step) => {
    const currentPane = document.querySelector(`.wizard-pane[data-step="${step}"]`);
    if (!currentPane) return true;

    const requiredInputs = currentPane.querySelectorAll('[required]');
    let isValid = true;

    requiredInputs.forEach(input => {
      if (!input.value.trim()) {
        isValid = false;
        input.style.borderColor = '#e11d48';
        input.addEventListener('input', () => {
          input.style.borderColor = '';
        }, { once: true });
      } else {
        input.style.borderColor = '';
      }
    });

    if (!isValid) {
      alert('Please fill in all mandatory fields (marked with *) before proceeding.');
    }
    return isValid;
  };

  const populateReviewStep = () => {
    const studentName = document.getElementById('studentFullName')?.value || '—';
    const dob = document.getElementById('studentDob')?.value || '—';
    const grade = document.getElementById('appliedGrade')?.value || '—';
    const fatherName = document.getElementById('fatherName')?.value || '—';
    const contact = document.getElementById('primaryContact')?.value || '—';
    const city = document.getElementById('cityTown')?.value || '—';

    const revName = document.getElementById('revStudentName');
    const revDob = document.getElementById('revDob');
    const revGrade = document.getElementById('revGrade');
    const revFather = document.getElementById('revFather');
    const revContact = document.getElementById('revContact');
    const revCity = document.getElementById('revCity');

    if (revName) revName.textContent = studentName;
    if (revDob) revDob.textContent = dob;
    if (revGrade) revGrade.textContent = grade;
    if (revFather) revFather.textContent = fatherName;
    if (revContact) revContact.textContent = contact;
    if (revCity) revCity.textContent = city;
  };

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      if (validateStep(currentStep)) {
        if (currentStep < totalSteps) {
          currentStep++;
          if (currentStep === 3) {
            populateReviewStep();
          }
          updateWizardUI(currentStep);
        }
      }
    });
  }

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        updateWizardUI(currentStep);
      }
    });
  }

  // Allow clicking on previous completed step bullets
  wizardBullets.forEach(bullet => {
    bullet.addEventListener('click', () => {
      const targetStep = parseInt(bullet.getAttribute('data-step'));
      if (targetStep < currentStep) {
        currentStep = targetStep;
        updateWizardUI(currentStep);
      }
    });
  });

  // --- 2. Form Submission & Success Modal ---
  const successModal = document.getElementById('successModal');
  const modalAppId = document.getElementById('modalAppId');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const btnCopyAppId = document.getElementById('btnCopyAppId');

  if (wizardForm) {
    wizardForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const declarationCheck = document.getElementById('declarationCheck');
      if (declarationCheck && !declarationCheck.checked) {
        alert('Please accept the declaration terms before submitting.');
        return;
      }

      // Generate random Application Reference ID
      const randomId = 'NCS-2026-' + Math.floor(1000 + Math.random() * 9000);
      if (modalAppId) modalAppId.textContent = randomId;

      // Save into localStorage for tracker mock lookups
      const studentName = document.getElementById('studentFullName')?.value || 'Applicant';
      const grade = document.getElementById('appliedGrade')?.value || 'Grade';
      try {
        localStorage.setItem('ncs_last_app_id', randomId);
        localStorage.setItem('ncs_last_app_name', studentName);
        localStorage.setItem('ncs_last_app_grade', grade);
      } catch (err) {}

      // Open Modal
      if (successModal) {
        successModal.classList.add('open');
      }
    });
  }

  if (btnCloseModal) {
    btnCloseModal.addEventListener('click', () => {
      if (successModal) successModal.classList.remove('open');
      window.location.hash = '#track';
    });
  }

  if (btnCopyAppId) {
    btnCopyAppId.addEventListener('click', () => {
      if (modalAppId) {
        navigator.clipboard.writeText(modalAppId.textContent).then(() => {
          btnCopyAppId.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
          setTimeout(() => {
            btnCopyAppId.innerHTML = '<i class="fa-regular fa-copy"></i> Copy ID';
          }, 2000);
        });
      }
    });
  }

  // --- 3. Track Application Status Widget ---
  const trackerForm = document.getElementById('statusTrackerForm');
  const trackerResult = document.getElementById('trackerResult');
  const resultAppId = document.getElementById('resultAppId');
  const resultCandidateName = document.getElementById('resultCandidateName');

  if (trackerForm) {
    trackerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inputAppId = document.getElementById('trackAppId')?.value.trim();

      if (!inputAppId) {
        alert('Please enter your Application Reference ID (e.g. NCS-2026-4891).');
        return;
      }

      if (trackerResult) {
        trackerResult.classList.add('active');
        if (resultAppId) resultAppId.textContent = inputAppId.toUpperCase();
        
        let storedName = localStorage.getItem('ncs_last_app_name') || 'Aarav Kumar';
        if (resultCandidateName) resultCandidateName.textContent = storedName;

        trackerResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // --- 4. FAQ Accordion ---
  const accordionHeaders = document.querySelectorAll('.accordion-header');
  accordionHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const parentItem = header.parentElement;
      const isOpen = parentItem.classList.contains('active');

      // Close all accordion items
      document.querySelectorAll('.accordion-item').forEach(item => {
        item.classList.remove('active');
      });

      // Toggle current
      if (!isOpen) {
        parentItem.classList.add('active');
      }
    });
  });

  // --- 5. Mobile Menu Toggle ---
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

  // Initialize UI on load
  updateWizardUI(1);

  // Auto-fill last submitted ID into tracker if available
  const lastId = localStorage.getItem('ncs_last_app_id');
  const trackerInput = document.getElementById('trackAppId');
  if (lastId && trackerInput && !trackerInput.value) {
    trackerInput.value = lastId;
  }
});
