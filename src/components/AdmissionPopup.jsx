import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function AdmissionPopup() {
  const [visible, setVisible] = useState(
    () => sessionStorage.getItem('ncs_admission_popup_dismissed') !== 'true'
  );
  const [dismissing, setDismissing] = useState(false);

  useEffect(() => {
    if (visible && !dismissing) {
      document.body.classList.add('has-admission-popup');
    } else {
      document.body.classList.remove('has-admission-popup');
    }
    return () => document.body.classList.remove('has-admission-popup');
  }, [visible, dismissing]);

  if (!visible) return null;

  const handleClose = () => {
    setDismissing(true);
    sessionStorage.setItem('ncs_admission_popup_dismissed', 'true');
    setTimeout(() => setVisible(false), 400);
  };

  return (
    <aside
      className={`admission-box-popup${dismissing ? ' dismissed' : ''}`}
      id="admissionBoxPopup"
      aria-label="Admissions Open Notice"
    >
      <div className="admission-popup-card">
        <button
          type="button"
          className="admission-popup-close"
          id="closeAdmissionPopup"
          aria-label="Close Admissions Notice"
          title="Dismiss notice"
          onClick={handleClose}
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        <div className="admission-popup-header">
          <span className="admission-popup-badge">
            <span className="live-dot"></span> ADMISSIONS OPEN 2026-27
          </span>
        </div>

        <div className="admission-popup-body">
          <h3 className="admission-popup-title">Admissions Open 2026-27</h3>
          <p className="admission-popup-desc">
            Enroll your child at Nalanda Concept School. <strong>Class I to VI<sup>th</sup></strong> &bull; Residential &amp; Day Boarding with dedicated preparation for Navodaya, Simultala, Sainik &amp; R.K. Mission.
          </p>

          <ul className="admission-popup-features">
            <li>
              <i className="fa-solid fa-circle-check"></i> Class I to VI<sup>th</sup> Admissions Open
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i> Residential &amp; Day-Boarding Campus
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i> Navodaya, Simultala &amp; Sainik Prep
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i> Fully A/C Classrooms &amp; Safe Transport
            </li>
          </ul>
        </div>

        <div className="admission-popup-actions">
          <Link to="/admissions#apply" className="btn btn-primary admission-popup-btn">
            <span>Enroll Now (Limited Seats)</span>
            <i className="fa-solid fa-arrow-right"></i>
          </Link>
          <div className="admission-popup-contact">
            <i className="fa-solid fa-phone"></i> Helpline:{' '}
            <a href="tel:+917834911251">+91 78349 11251</a> /{' '}
            <a href="tel:+917488091648">+91 74880 91648</a>
          </div>
        </div>
      </div>
    </aside>
  );
}
