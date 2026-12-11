import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="container footer-main">
        <div className="footer-grid">
          <div className="footer-col footer-about" id="about">
            <div className="footer-brand">
              <img src="/images/logo.jpg" alt="Nalanda Concept School" className="footer-logo-img" />
              <div className="footer-brand-text">
                <span className="footer-school-trust">SD EDUCATION</span>
                <span className="footer-school-name">NALANDA CONCEPT SCHOOL</span>
                <span className="footer-school-tagline">SHAPING BRIGHT FUTURE</span>
              </div>
            </div>
            <p className="footer-about-text">
              Inspired by the timeless spirit of scholarship and guided by modern concept-driven pedagogy, Nalanda Concept School is committed to shaping bright futures by fostering intellectual curiosity, moral fortitude, and global competence.
            </p>
            <div className="accreditation-tags">
              <span className="acc-tag">
                <i className="fa-solid fa-certificate"></i> CBSE &amp; Concept Board Affiliated
              </span>
              <span className="acc-tag">
                <i className="fa-solid fa-award"></i> ISO 9001:2015 Certified Campus
              </span>
            </div>
            <div className="footer-socials">
              <a href="#contact" aria-label="Facebook">
                <i className="fa-brands fa-facebook-f"></i>
              </a>
              <a href="#contact" aria-label="Instagram">
                <i className="fa-brands fa-instagram"></i>
              </a>
              <a href="#contact" aria-label="Twitter / X">
                <i className="fa-brands fa-x-twitter"></i>
              </a>
              <a href="#contact" aria-label="LinkedIn">
                <i className="fa-brands fa-linkedin-in"></i>
              </a>
              <a href="#contact" aria-label="YouTube">
                <i className="fa-brands fa-youtube"></i>
              </a>
            </div>
          </div>

          <div className="footer-col footer-links">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-link-list">
              <li>
                <Link to="/#inspiration">
                  <i className="fa-solid fa-angle-right"></i> Words of Inspiration
                </Link>
              </li>
              <li>
                <Link to="/gallery">
                  <i className="fa-solid fa-angle-right"></i> Photo &amp; Media Gallery
                </Link>
              </li>
              <li>
                <Link to="/#features">
                  <i className="fa-solid fa-angle-right"></i> Salient Features &amp; Labs
                </Link>
              </li>
              <li>
                <Link to="/#about">
                  <i className="fa-solid fa-angle-right"></i> Vision &amp; Heritage
                </Link>
              </li>
              <li>
                <Link to="/admissions">
                  <i className="fa-solid fa-angle-right"></i> Online Admissions Portal 2026-27
                </Link>
              </li>
              <li>
                <Link to="/login">
                  <i className="fa-solid fa-angle-right"></i> Student &amp; Staff Portal
                </Link>
              </li>
              <li>
                <Link to="/#notices">
                  <i className="fa-solid fa-angle-right"></i> Official Notice Board
                </Link>
              </li>
            </ul>

            <div className="office-hours">
              <h5>
                <i className="fa-regular fa-clock"></i> Administrative Hours
              </h5>
              <p>
                All Days (Mon – Sun): <strong>9:00 AM – 5:00 PM</strong>
              </p>
              <p className="text-muted">Admissions &amp; Campus Enquiries Open Daily</p>
            </div>
          </div>

          <div className="footer-col footer-contact">
            <h4 className="footer-heading">Contact Information</h4>

            <ul className="contact-details">
              <li>
                <div className="contact-icon">
                  <i className="fa-solid fa-location-dot"></i>
                </div>
                <div className="contact-body">
                  <strong>Main Campus Address:</strong>
                  <span>
                    Four Lane Bypass, Nonhi More to Rajgir Railway Station Road, Rajgir (Nalanda), Bihar 803116
                  </span>
                </div>
              </li>
              <li>
                <div className="contact-icon">
                  <i className="fa-solid fa-phone"></i>
                </div>
                <div className="contact-body">
                  <strong>Admissions &amp; General Enquiries:</strong>
                  <a href="tel:+917834911251">+91 78349 11251</a> /{' '}
                  <a href="tel:+917488091648">+91 74880 91648</a>
                </div>
              </li>
              <li>
                <div className="contact-icon">
                  <i className="fa-solid fa-envelope"></i>
                </div>
                <div className="contact-body">
                  <strong>Email Address:</strong>
                  <a href="mailto:sdeducation024@gmail.com">sdeducation024@gmail.com</a>
                </div>
              </li>
              <li>
                <div className="contact-icon">
                  <i className="fa-solid fa-bed"></i>
                </div>
                <div className="contact-body">
                  <strong>Residential &amp; Boarding Desk:</strong>
                  <a href="tel:+916203066267">+91 62030 66267</a> /{' '}
                  <a href="tel:+917834911251">+91 78349 11251</a>
                </div>
              </li>
            </ul>
          </div>

          <div className="footer-col footer-map-col">
            <h4 className="footer-heading">Find Our Campus</h4>
            <p className="map-helper-text">
              Situated near the Four Lane Bypass &amp; Railway Station Road in Rajgir, easily accessible from across Nalanda and Bihar.
            </p>
            <div className="map-viewer-wrapper">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d232.62807057734474!2d85.41465424072685!3d25.04653494156088!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1sen!2sin!4v1793688988677!5m2!1sen!2sin"
                width="100%"
                height="230"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                title="Nalanda Concept School Exact Campus Map Location"
              ></iframe>
              <div className="map-action-bar">
                <a
                  href="https://maps.google.com/?q=25.0465349,85.4146542"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="map-directions-btn"
                >
                  <i className="fa-solid fa-diamond-turn-right"></i> Get Driving Directions
                </a>
                <span className="visitor-parking-badge">
                  <i className="fa-solid fa-square-parking"></i> Visitor Parking Available
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-content">
          <p>&copy; 2026 Nalanda Concept School. All Rights Reserved. Shaping Bright Future.</p>
          <div className="footer-legal-links">
            <a href="#contact">Privacy Policy</a>
            <span>&bull;</span>
            <a href="#contact">Terms of Use</a>
            <span>&bull;</span>
            <a href="#contact">Mandatory Public Disclosure</a>
            <span>&bull;</span>
            <a href="#contact">Safety &amp; Child Protection</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
