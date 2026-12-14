import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { prepareAadharCopyDataUrl, prepareAvatarDataUrl } from '../utils/imageResize';
import {
  ADMISSION_STEPS,
  ADMISSIONS_FAQS,
  FEE_SCHEDULE,
  REQUIRED_DOCS,
  SCHOLARSHIPS,
} from '../data/schoolData';
import AnnouncementBar from '../components/AnnouncementBar';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';

const INITIAL_FORM = {
  studentFullName: '',
  studentDob: '',
  studentGender: '',
  appliedGrade: '',
  bloodGroup: 'Unknown',
  studentAadhar: '',
  prevSchool: '',
  fatherName: '',
  fatherOccupation: '',
  motherName: '',
  motherOccupation: '',
  primaryContact: '',
  parentEmail: '',
  resAddress: '',
  cityTown: '',
  pinCode: '',
  photoFileName: '',
  photoData: '',
  aadharCopyFileName: '',
  aadharCopyData: '',
  declarationCheck: true,
};

function getTimelineSteps(application) {
  const status = application?.status || 'Submitted';
  const interactionNote =
    application?.interaction_date || 'Saturday at 10:30 AM at Nalanda Concept School Rajgir Campus.';

  if (status === 'Rejected') {
    return [
      {
        state: 'done',
        icon: 'fa-solid fa-circle-check text-success',
        title: 'Application Submitted Online',
        desc: 'Application details received by the admissions desk.',
      },
      {
        state: 'done',
        icon: 'fa-solid fa-circle-xmark',
        title: 'Application Not Approved',
        desc:
          application?.admin_remarks ||
          'Please contact the school admissions office for further clarification.',
      },
    ];
  }

  const stepOrder = ['Submitted', 'Document Review', 'Interaction Scheduled', 'Enrolled'];
  const currentIdx = Math.max(0, stepOrder.indexOf(status));

  return [
    {
      state: currentIdx >= 0 ? 'done' : '',
      icon: 'fa-solid fa-circle-check text-success',
      title: 'Application Submitted Online',
      desc: 'Application details received and recorded in the admissions system.',
    },
    {
      state: currentIdx > 1 ? 'done' : currentIdx === 1 ? 'active' : '',
      icon:
        currentIdx > 1
          ? 'fa-solid fa-circle-check text-success'
          : currentIdx === 1
            ? 'fa-solid fa-magnifying-glass text-warning'
            : 'fa-regular fa-circle',
      title: 'Preliminary Document Review',
      desc: 'Age eligibility and submitted records are reviewed as per school norms.',
    },
    {
      state: currentIdx > 2 ? 'done' : currentIdx === 2 ? 'active' : '',
      icon:
        currentIdx > 2
          ? 'fa-solid fa-circle-check text-success'
          : currentIdx === 2
            ? 'fa-solid fa-calendar-day text-warning'
            : 'fa-regular fa-circle',
      title: 'Campus Interaction & Assessment',
      desc: interactionNote,
    },
    {
      state: currentIdx === 3 ? 'done' : '',
      icon:
        currentIdx === 3
          ? 'fa-solid fa-circle-check text-success'
          : 'fa-regular fa-circle',
      title: 'Final Provisional Enrollment & Welcome',
      desc: 'Fee deposit, student ID generation, and textbook allocation.',
    },
  ];
}

export default function AdmissionsPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [invalidFields, setInvalidFields] = useState({});
  const [wizardError, setWizardError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [submittedApplication, setSubmittedApplication] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [trackAppId, setTrackAppId] = useState(
    () => localStorage.getItem('ncs_last_app_id') || ''
  );
  const [trackPhone, setTrackPhone] = useState(
    () => localStorage.getItem('ncs_last_app_verify') || ''
  );
  const [trackerLoading, setTrackerLoading] = useState(false);
  const [trackerError, setTrackerError] = useState('');
  const [trackerResult, setTrackerResult] = useState(null);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const wizardTopRef = useRef(null);
  const trackerResultRef = useRef(null);

  useEffect(() => {
    document.title = 'Admissions Portal 2026-27 | Nalanda Concept School - SD EDUCATION';
  }, []);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (wizardError) setWizardError('');
    if (invalidFields[field]) {
      setInvalidFields((prev) => ({ ...prev, [field]: false }));
    }
  };

  const validateStep = (step) => {
    const nextInvalid = {};
    let message = '';

    if (step === 1) {
      for (const f of ['studentFullName', 'studentDob', 'studentGender', 'appliedGrade']) {
        if (!String(formData[f] || '').trim()) {
          nextInvalid[f] = true;
        }
      }
      const aadharDigits = formData.studentAadhar.replace(/\D/g, '');
      if (aadharDigits.length !== 12) {
        nextInvalid.studentAadhar = true;
        message = 'Please enter a valid 12-digit Student Aadhar Card number.';
      }
    } else if (step === 2) {
      for (const f of [
        'fatherName',
        'motherName',
        'primaryContact',
        'parentEmail',
        'resAddress',
        'cityTown',
        'pinCode',
      ]) {
        if (!String(formData[f] || '').trim()) {
          nextInvalid[f] = true;
        }
      }
      const phoneDigits = formData.primaryContact.replace(/\D/g, '');
      if (formData.primaryContact.trim() && phoneDigits.length < 10) {
        nextInvalid.primaryContact = true;
        message = 'Please enter a valid 10-digit mobile number.';
      } else if (
        formData.parentEmail.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.parentEmail.trim())
      ) {
        nextInvalid.parentEmail = true;
        message = 'Please enter a valid email address.';
      } else if (
        formData.pinCode.trim() &&
        formData.pinCode.replace(/\D/g, '').length !== 6
      ) {
        nextInvalid.pinCode = true;
        message = 'PIN code must be 6 digits.';
      }
    }

    if (Object.keys(nextInvalid).length > 0) {
      setInvalidFields(nextInvalid);
      setWizardError(
        message || 'Please fill in all mandatory fields (marked with *) accurately before proceeding.'
      );
      return false;
    }

    setInvalidFields({});
    setWizardError('');
    return true;
  };

  const scrollToWizard = () => {
    wizardTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNext = () => {
    if (validateStep(currentStep) && currentStep < 3) {
      setCurrentStep((prev) => prev + 1);
      scrollToWizard();
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setWizardError('');
      setCurrentStep((prev) => prev - 1);
      scrollToWizard();
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      updateField('photoFileName', '');
      updateField('photoData', '');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setWizardError('Please select a JPEG, PNG, or WebP photograph (or leave optional photo empty).');
      e.target.value = '';
      return;
    }

    try {
      const resized = await prepareAvatarDataUrl(file, 120 * 1024);
      setFormData((prev) => ({
        ...prev,
        photoFileName: file.name,
        photoData: resized,
      }));
      setWizardError('');
    } catch {
      setWizardError('Could not process photograph. Please choose another image.');
    }
  };

  const handleAadharCopyChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      updateField('aadharCopyFileName', '');
      updateField('aadharCopyData', '');
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setWizardError('Please upload Aadhar copy as a JPEG, PNG, WebP image, or PDF.');
      e.target.value = '';
      return;
    }

    try {
      const encoded = await prepareAadharCopyDataUrl(file);
      setFormData((prev) => ({
        ...prev,
        aadharCopyFileName: file.name,
        aadharCopyData: encoded,
      }));
      setWizardError('');
    } catch (err) {
      setWizardError(err.message || 'Could not process Aadhar copy file.');
      e.target.value = '';
    }
  };

  const handleWizardSubmit = async (e) => {
    e.preventDefault();
    if (!formData.declarationCheck) {
      setWizardError('Please accept the declaration terms before submitting.');
      return;
    }

    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }
    if (!validateStep(2)) {
      setCurrentStep(2);
      return;
    }
    if (!formData.photoData) {
      setWizardError('Please upload the student photograph before submitting.');
      return;
    }
    if (!formData.aadharCopyData) {
      setWizardError('Please upload a clear copy of the Student Aadhar Card before submitting.');
      return;
    }

    setSubmitting(true);
    setWizardError('');

    try {
      const data = await apiRequest('/api/admissions', {
        method: 'POST',
        body: {
          student_name: formData.studentFullName.trim(),
          dob: formData.studentDob,
          gender: formData.studentGender,
          applied_grade: formData.appliedGrade,
          blood_group: formData.bloodGroup,
          aadhar_number: formData.studentAadhar.replace(/\D/g, ''),
          previous_school: formData.prevSchool.trim(),
          father_name: formData.fatherName.trim(),
          father_occupation: formData.fatherOccupation.trim(),
          mother_name: formData.motherName.trim(),
          mother_occupation: formData.motherOccupation.trim(),
          contact_phone: formData.primaryContact.replace(/\D/g, ''),
          email: formData.parentEmail.trim(),
          address: formData.resAddress.trim(),
          city: formData.cityTown.trim(),
          pin_code: formData.pinCode.replace(/\D/g, ''),
          photo_data: formData.photoData,
          aadhar_copy_data: formData.aadharCopyData,
          aadhar_copy_name: formData.aadharCopyFileName || 'aadhar-copy',
          declaration_accepted: formData.declarationCheck,
        },
      });

      const app = data.application;
      setSubmittedApplication(app);
      setTrackAppId(app.application_id);
      setTrackPhone(formData.primaryContact.replace(/\D/g, '').slice(-10));
      setTrackerResult(app);
      setTrackerError('');

      try {
        localStorage.setItem('ncs_last_app_id', app.application_id);
        localStorage.setItem(
          'ncs_last_app_verify',
          formData.primaryContact.replace(/\D/g, '').slice(-10)
        );
      } catch {
        // ignore storage quota errors
      }

      setFormData(INITIAL_FORM);
      setCurrentStep(1);
      setModalOpen(true);
    } catch (err) {
      setWizardError(
        err.message || 'Could not submit application right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAppId = async () => {
    if (!submittedApplication?.application_id) return;
    try {
      await navigator.clipboard.writeText(submittedApplication.application_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCloseModalToTrack = () => {
    setModalOpen(false);
    document.getElementById('track')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTrackerSubmit = async (e) => {
    e.preventDefault();
    const cleanedId = trackAppId.trim();
    const cleanedVerify = trackPhone.trim();
    if (!cleanedId || !cleanedVerify) {
      setTrackerError('Please enter both your Application Reference ID and Registered Mobile / DOB.');
      return;
    }

    setTrackerLoading(true);
    setTrackerError('');

    try {
      const data = await apiRequest('/api/admissions/track', {
        method: 'POST',
        body: {
          application_id: cleanedId,
          verification: cleanedVerify,
        },
      });

      setTrackerResult(data.application);
      setTimeout(() => {
        trackerResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    } catch (err) {
      setTrackerResult(null);
      setTrackerError(
        err.message || 'No application found matching this Application ID and Mobile/DOB.'
      );
    } finally {
      setTrackerLoading(false);
    }
  };

  const inputBorderStyle = (field) =>
    invalidFields[field] ? { borderColor: '#e11d48' } : undefined;

  return (
    <>
      <AnnouncementBar badgeText="Admissions 2026-27" />
      <Navbar />

      <section className="portal-hero">
        <div className="container portal-hero-content">
          <span className="portal-pill">
            <i className="fa-solid fa-calendar-check"></i> Session 2026–27 Enrollment Now Live
          </span>
          <h1 className="portal-hero-title">Admissions Portal &amp; Student Registration</h1>
          <p className="portal-hero-subtitle">
            Welcome to Nalanda Concept School, managed by SD EDUCATION. Experience concept-first pedagogy, experiential science labs, and compassionate mentoring. Begin your child’s transformative journey today.
          </p>

          <div className="portal-actions-grid">
            <a href="#apply" className="portal-action-card">
              <div className="portal-action-icon">
                <i className="fa-solid fa-pen-to-square"></i>
              </div>
              <span className="portal-action-title">Apply Online</span>
              <span className="portal-action-desc">Grades 1st to 8th</span>
            </a>

            <a href="#track" className="portal-action-card">
              <div className="portal-action-icon">
                <i className="fa-solid fa-magnifying-glass-chart"></i>
              </div>
              <span className="portal-action-title">Track Application</span>
              <span className="portal-action-desc">Check live verification status</span>
            </a>

            <a href="#fees" className="portal-action-card">
              <div className="portal-action-icon">
                <i className="fa-solid fa-calculator"></i>
              </div>
              <span className="portal-action-title">Fees &amp; Age Criteria</span>
              <span className="portal-action-desc">Transparent fee structure</span>
            </a>

            <a href="#docs" className="portal-action-card">
              <div className="portal-action-icon">
                <i className="fa-solid fa-file-shield"></i>
              </div>
              <span className="portal-action-title">Document Checklist</span>
              <span className="portal-action-desc">Required certificates</span>
            </a>
          </div>
        </div>
      </section>

      <section className="portal-section portal-section-alt" id="process">
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Simple &amp; Transparent</span>
            <h2 className="section-title">4-Step Admission Journey</h2>
            <p className="section-subtitle">
              We have designed a friendly, stress-free admission process centered around your child&apos;s innate curiosity and potential.
            </p>
          </div>

          <div className="process-grid">
            {ADMISSION_STEPS.map((item) => (
              <div key={item.step} className="process-step-card">
                <span className="step-number-tag">{item.step}</span>
                <div className="step-icon-wrap">
                  <i className={item.icon}></i>
                </div>
                <h3 className="step-title">{item.title}</h3>
                <p className="step-desc">{item.desc}</p>
                <div className="step-meta-note">
                  <i className={item.metaIcon}></i> {item.meta}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="portal-section" id="apply" ref={wizardTopRef}>
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Direct Registration</span>
            <h2 className="section-title">Online Application Form 2026–27</h2>
            <p className="section-subtitle">
              Please fill in the information accurately. All fields marked with (
              <span className="text-danger">*</span>) are mandatory.
            </p>
          </div>

          <div className="wizard-container">
            <div className="wizard-header">
              <h3>Student Enrollment Application</h3>
              <p>SD EDUCATION &bull; Nalanda Concept School (CBSE &amp; Concept Curriculum)</p>
            </div>

            <div className="wizard-progress">
              {[
                { step: 1, label: 'Student Info' },
                { step: 2, label: 'Parent Details' },
                { step: 3, label: 'Review & Submit' },
              ].map((b) => (
                <div
                  key={b.step}
                  className={`wizard-step-bullet${
                    currentStep === b.step
                      ? ' active'
                      : b.step < currentStep
                        ? ' completed'
                        : ''
                  }`}
                  onClick={() => {
                    if (b.step < currentStep) {
                      setWizardError('');
                      setCurrentStep(b.step);
                      scrollToWizard();
                    }
                  }}
                >
                  <div className="step-circle">{b.step}</div>
                  <span>{b.label}</span>
                </div>
              ))}
            </div>

            <div className="wizard-body">
              {wizardError && (
                <div
                  role="alert"
                  style={{
                    background: '#fee2e2',
                    border: '1.5px solid #f87171',
                    color: '#991b1b',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    marginBottom: '1.25rem',
                  }}
                >
                  <i className="fa-solid fa-circle-exclamation"></i>{' '}
                  <span style={{ marginLeft: '0.35rem' }}>{wizardError}</span>
                </div>
              )}

              <form id="admissionWizardForm" onSubmit={handleWizardSubmit} noValidate>
                <div className={`wizard-pane${currentStep === 1 ? ' active' : ''}`}>
                  <h4 className="form-section-title">
                    <i className="fa-solid fa-user"></i> Student Personal Details
                  </h4>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Full Name of Student <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Aarav Sharma"
                        value={formData.studentFullName}
                        onChange={(e) => updateField('studentFullName', e.target.value)}
                        style={inputBorderStyle('studentFullName')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        Date of Birth <span className="required">*</span>
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.studentDob}
                        onChange={(e) => updateField('studentDob', e.target.value)}
                        style={inputBorderStyle('studentDob')}
                      />
                      <span className="form-hint">Age is calculated as on 31st March 2026</span>
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="form-group">
                      <label className="form-label">
                        Gender <span className="required">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={formData.studentGender}
                        onChange={(e) => updateField('studentGender', e.target.value)}
                        style={inputBorderStyle('studentGender')}
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        Applying for Grade <span className="required">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={formData.appliedGrade}
                        onChange={(e) => updateField('appliedGrade', e.target.value)}
                        style={inputBorderStyle('appliedGrade')}
                      >
                        <option value="">Select Grade</option>
                        <option value="Grade 1">Grade 1 (Age 6+)</option>
                        <option value="Grade 2">Grade 2</option>
                        <option value="Grade 3">Grade 3</option>
                        <option value="Grade 4">Grade 4</option>
                        <option value="Grade 5">Grade 5</option>
                        <option value="Grade 6">Grade 6</option>
                        <option value="Grade 7">Grade 7</option>
                        <option value="Grade 8">Grade 8</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Blood Group</label>
                      <select
                        className="form-select"
                        value={formData.bloodGroup}
                        onChange={(e) => updateField('bloodGroup', e.target.value)}
                      >
                        <option value="Unknown">Select (Optional)</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Student Aadhar Card No. <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="12-digit UIDAI Number"
                        maxLength={12}
                        inputMode="numeric"
                        value={formData.studentAadhar}
                        onChange={(e) =>
                          updateField('studentAadhar', e.target.value.replace(/\D/g, '').slice(0, 12))
                        }
                        style={inputBorderStyle('studentAadhar')}
                        required
                      />
                      <span className="form-hint">Mandatory 12-digit Aadhar number of student</span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Previous School Name (if applicable)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Name of previous school & city"
                        value={formData.prevSchool}
                        onChange={(e) => updateField('prevSchool', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className={`wizard-pane${currentStep === 2 ? ' active' : ''}`}>
                  <h4 className="form-section-title">
                    <i className="fa-solid fa-users"></i> Parents &amp; Residential Information
                  </h4>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Father&apos;s / Guardian&apos;s Full Name <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Sri Ramesh Sharma"
                        value={formData.fatherName}
                        onChange={(e) => updateField('fatherName', e.target.value)}
                        style={inputBorderStyle('fatherName')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Father&apos;s Occupation</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Government Service, Business, Doctor"
                        value={formData.fatherOccupation}
                        onChange={(e) => updateField('fatherOccupation', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Mother&apos;s Full Name <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Smt. Sunita Sharma"
                        value={formData.motherName}
                        onChange={(e) => updateField('motherName', e.target.value)}
                        style={inputBorderStyle('motherName')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Mother&apos;s Occupation</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Teacher, Professional, Homemaker"
                        value={formData.motherOccupation}
                        onChange={(e) => updateField('motherOccupation', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Primary Mobile Number for SMS / WhatsApp <span className="required">*</span>
                      </label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="10-digit mobile number"
                        maxLength={10}
                        value={formData.primaryContact}
                        onChange={(e) => updateField('primaryContact', e.target.value)}
                        style={inputBorderStyle('primaryContact')}
                      />
                      <span className="form-hint">
                        Admissions notices and assessment schedule will be sent here
                      </span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        Email Address <span className="required">*</span>
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="parent@example.com"
                        value={formData.parentEmail}
                        onChange={(e) => updateField('parentEmail', e.target.value)}
                        style={inputBorderStyle('parentEmail')}
                      />
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="form-group">
                      <label className="form-label">
                        Residential Address <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="House / Flat / Street"
                        value={formData.resAddress}
                        onChange={(e) => updateField('resAddress', e.target.value)}
                        style={inputBorderStyle('resAddress')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        City / Town / District <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Rajgir, Nalanda, Bihar Sharif"
                        value={formData.cityTown}
                        onChange={(e) => updateField('cityTown', e.target.value)}
                        style={inputBorderStyle('cityTown')}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        PIN Code <span className="required">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 803116"
                        maxLength={6}
                        value={formData.pinCode}
                        onChange={(e) => updateField('pinCode', e.target.value)}
                        style={inputBorderStyle('pinCode')}
                      />
                    </div>
                  </div>
                </div>

                <div className={`wizard-pane${currentStep === 3 ? ' active' : ''}`}>
                  <h4 className="form-section-title">
                    <i className="fa-solid fa-clipboard-check"></i> Review &amp; Application Confirmation
                  </h4>

                  <div className="review-summary-card">
                    <div className="review-row">
                      <span className="review-label">Candidate Name:</span>
                      <span className="review-value">{formData.studentFullName || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Date of Birth:</span>
                      <span className="review-value">{formData.studentDob || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Applying for Grade:</span>
                      <span className="review-value text-primary">{formData.appliedGrade || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Student Aadhar No:</span>
                      <span className="review-value">{formData.studentAadhar || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Father&apos;s Name:</span>
                      <span className="review-value">{formData.fatherName || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Contact Mobile:</span>
                      <span className="review-value">{formData.primaryContact || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">City / District:</span>
                      <span className="review-value">{formData.cityTown || '—'}</span>
                    </div>
                    <div className="review-row">
                      <span className="review-label">Campus Type:</span>
                      <span className="review-value text-success">
                        <i className="fa-solid fa-hotel"></i> Fully Residential (Boarding &amp; Meals Included)
                      </span>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">
                        Upload Student Photograph <span className="required">*</span>
                      </label>
                      <label className="file-dropzone" style={{ display: 'block', cursor: 'pointer' }}>
                        {formData.photoData ? (
                          <div style={{ marginBottom: '0.5rem' }}>
                            <img
                              src={formData.photoData}
                              alt="Student preview"
                              style={{
                                width: '76px',
                                height: '76px',
                                objectFit: 'cover',
                                borderRadius: '10px',
                                border: '2px solid #0a4d2e',
                              }}
                            />
                          </div>
                        ) : (
                          <i className="fa-solid fa-cloud-arrow-up file-dropzone-icon"></i>
                        )}
                        <div className="file-dropzone-text">
                          {formData.photoFileName
                            ? `Selected: ${formData.photoFileName}`
                            : 'Click to upload passport size photo'}
                        </div>
                        <div className="file-dropzone-sub">
                          Required &bull; JPG, PNG, or WebP (Auto-optimized)
                        </div>
                        <input
                          type="file"
                          className="file-input-hidden"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                        />
                      </label>
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        Upload Student Aadhar Card Copy <span className="required">*</span>
                      </label>
                      <label className="file-dropzone" style={{ display: 'block', cursor: 'pointer' }}>
                        {formData.aadharCopyData ? (
                          formData.aadharCopyData.startsWith('data:application/pdf') ? (
                            <div style={{ marginBottom: '0.5rem', color: '#0a4d2e', fontSize: '2rem' }}>
                              <i className="fa-solid fa-file-pdf"></i>
                            </div>
                          ) : (
                            <div style={{ marginBottom: '0.5rem' }}>
                              <img
                                src={formData.aadharCopyData}
                                alt="Aadhar copy preview"
                                style={{
                                  width: '112px',
                                  height: '76px',
                                  objectFit: 'cover',
                                  borderRadius: '10px',
                                  border: '2px solid #0a4d2e',
                                }}
                              />
                            </div>
                          )
                        ) : (
                          <i className="fa-solid fa-id-card file-dropzone-icon"></i>
                        )}
                        <div className="file-dropzone-text">
                          {formData.aadharCopyFileName
                            ? `Selected: ${formData.aadharCopyFileName}`
                            : 'Click to upload Aadhar Card copy'}
                        </div>
                        <div className="file-dropzone-sub">
                          Required &bull; JPG, PNG, WebP, or PDF (Max 400 KB PDF)
                        </div>
                        <input
                          type="file"
                          className="file-input-hidden"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          onChange={handleAadharCopyChange}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="form-group full-width" style={{ marginTop: '1rem' }}>
                    <label
                      className="radio-card-label"
                      style={{ alignItems: 'flex-start', gap: '0.85rem' }}
                    >
                      <input
                        type="checkbox"
                        checked={formData.declarationCheck}
                        onChange={(e) => updateField('declarationCheck', e.target.checked)}
                        style={{ marginTop: '4px' }}
                      />
                      <span
                        style={{
                          fontSize: '0.85rem',
                          fontWeight: 500,
                          color: 'var(--text-main)',
                          lineHeight: 1.5,
                        }}
                      >
                        I hereby declare that the information provided above is true and accurate to the best of my knowledge. I understand that admission is subject to verification of original records and completion of the conceptual interaction.
                      </span>
                    </label>
                  </div>
                </div>

                <div className="wizard-footer">
                  {currentStep > 1 && (
                    <button type="button" className="btn btn-outline" onClick={handlePrev}>
                      <i className="fa-solid fa-arrow-left"></i> Previous Step
                    </button>
                  )}

                  <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.75rem' }}>
                    {currentStep < 3 ? (
                      <button type="button" className="btn btn-primary" onClick={handleNext}>
                        Next Step <i className="fa-solid fa-arrow-right"></i>
                      </button>
                    ) : (
                      <button type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
                        {submitting ? (
                          <>
                            <i className="fa-solid fa-spinner fa-spin"></i> Submitting...
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-paper-plane"></i> Submit Application Form
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="portal-section portal-section-alt" id="track">
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Instant Verification</span>
            <h2 className="section-title">Track Application Status</h2>
            <p className="section-subtitle">
              Already registered? Enter your Application Reference Number and Registered Mobile or DOB to check real-time admission progress.
            </p>
          </div>

          <div className="tracker-box">
            <form className="tracker-form" id="statusTrackerForm" onSubmit={handleTrackerSubmit}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Application ID <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. NCS-2026-4891"
                  value={trackAppId}
                  onChange={(e) => {
                    setTrackAppId(e.target.value);
                    if (trackerError) setTrackerError('');
                  }}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Registered Mobile / DOB <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Mobile Number or YYYY-MM-DD"
                  value={trackPhone}
                  onChange={(e) => {
                    setTrackPhone(e.target.value);
                    if (trackerError) setTrackerError('');
                  }}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ height: '48px' }}
                disabled={trackerLoading}
              >
                {trackerLoading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Checking...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-search"></i> Check Status
                  </>
                )}
              </button>
            </form>

            {trackerError && (
              <div
                role="alert"
                style={{
                  marginTop: '1rem',
                  background: '#fee2e2',
                  border: '1.5px solid #f87171',
                  color: '#991b1b',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                <i className="fa-solid fa-circle-exclamation"></i>{' '}
                <span style={{ marginLeft: '0.35rem' }}>{trackerError}</span>
              </div>
            )}

            {trackerResult && (
              <div className="status-result-wrap active" id="trackerResult" ref={trackerResultRef}>
                <div className="status-header-badge">
                  <div>
                    <span className="status-id-label">Application Reference:</span>
                    <div className="status-id-number">{trackerResult.application_id}</div>
                    <div
                      style={{
                        fontSize: '0.85rem',
                        color: 'var(--primary)',
                        fontWeight: 700,
                        marginTop: '2px',
                      }}
                    >
                      Student: <span>{trackerResult.student_name}</span> &bull;{' '}
                      <span>{trackerResult.applied_grade}</span>
                    </div>
                  </div>
                  <div>
                    <span className="status-state-pill in-progress">
                      <i className="fa-solid fa-circle-dot"></i> {trackerResult.status}
                    </span>
                  </div>
                </div>

                <div className="status-timeline">
                  {getTimelineSteps(trackerResult).map((item) => (
                    <div key={item.title} className={`timeline-step ${item.state}`.trim()}>
                      <span className="timeline-step-title">
                        <i className={item.icon}></i> {item.title}
                      </span>
                      <span className="timeline-step-desc">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="portal-section" id="fees">
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Transparency First</span>
            <h2 className="section-title">Age Eligibility &amp; Fee Schedule (2026–27)</h2>
            <p className="section-subtitle">
              Affordable, high-value education with no hidden development levies. Scholarships available for meritorious Bihar students.
            </p>
          </div>

          <div className="table-responsive">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Class / Grade</th>
                  <th>Age as on 31 March 2026</th>
                  <th>Composite Tuition Fee</th>
                </tr>
              </thead>
              <tbody>
                {FEE_SCHEDULE.map((row) => (
                  <tr key={row.grade}>
                    <td>
                      <strong>{row.grade}</strong>
                    </td>
                    <td>
                      <span className="badge-age">{row.age}</span>
                    </td>
                    <td>{row.fee}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              marginTop: '1rem',
              padding: '0.85rem 1.25rem',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '10px',
              color: '#065f46',
              fontWeight: 600,
              fontSize: '0.95rem',
              textAlign: 'center',
            }}
          >
            <i className="fa-solid fa-tags" style={{ marginRight: '0.5rem' }}></i>
            Payment Discounts: <strong>5% discount</strong> on Quarterly payment &amp;{' '}
            <strong>10% discount</strong> on Yearly payment.
          </div>

          <div className="scholarship-grid">
            {SCHOLARSHIPS.map((sc) => (
              <div key={sc.title} className="scholarship-card">
                <span className="scholarship-badge">{sc.badge}</span>
                <h3 className="scholarship-title">{sc.title}</h3>
                <p className="scholarship-desc">{sc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="portal-section portal-section-alt" id="docs">
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Preparation Guide</span>
            <h2 className="section-title">Documents Required For Enrollment</h2>
            <p className="section-subtitle">
              Please keep self-attested copies ready for verification upon receipt of your interaction invite.
            </p>
          </div>

          <div className="docs-checklist-grid">
            {REQUIRED_DOCS.map((doc) => (
              <div key={doc.title} className="doc-check-card">
                <div className="doc-check-icon">
                  <i className={doc.icon}></i>
                </div>
                <div className="doc-check-info">
                  <h4>{doc.title}</h4>
                  <p>{doc.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="portal-section" id="faqs">
        <div className="container">
          <div className="section-header text-center compact-header">
            <span className="section-tag">Got Questions?</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">
              Everything you need to know about admissions, syllabus, residential campus life, and student boarding.
            </p>
          </div>

          <div className="accordion-wrapper">
            {ADMISSIONS_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question} className={`accordion-item${isOpen ? ' active' : ''}`}>
                  <div
                    className="accordion-header"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span>{faq.question}</span>
                    <i className="fa-solid fa-chevron-down accordion-icon"></i>
                  </div>
                  <div className="accordion-body">{faq.answer}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className={`portal-modal-backdrop${modalOpen ? ' open' : ''}`} id="successModal">
        <div className="portal-modal-box">
          <div className="modal-success-icon">
            <i className="fa-solid fa-check"></i>
          </div>
          <h3 className="modal-title">Application Submitted!</h3>
          <p className="modal-desc">
            Thank you for choosing Nalanda Concept School. Your online registration for{' '}
            <strong>{submittedApplication?.student_name || 'your child'}</strong> (
            {submittedApplication?.applied_grade || 'Session 2026–27'}) has been officially saved.
          </p>

          <div className="app-id-display-card">
            <span className="app-id-label">Your Application Reference ID:</span>
            <div className="app-id-code">{submittedApplication?.application_id || '—'}</div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Please save this ID for tracking assessment dates and document verification.
            </p>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={handleCopyAppId}>
              {copied ? (
                <>
                  <i className="fa-solid fa-check"></i> Copied!
                </>
              ) : (
                <>
                  <i className="fa-regular fa-copy"></i> Copy ID
                </>
              )}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <i className="fa-solid fa-print"></i> Print Slip
            </button>
            <button type="button" className="btn btn-dark" onClick={handleCloseModalToTrack}>
              <i className="fa-solid fa-magnifying-glass"></i> Track Status
            </button>
          </div>
        </div>
      </div>

      <Footer />
      <ScrollToTop />
    </>
  );
}
