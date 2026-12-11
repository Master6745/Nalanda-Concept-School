import React from 'react';
import { SALIENT_FEATURES, TARGET_ENTRANCE_EXAMS } from '../data/schoolData';

export default function SalientFeaturesSection() {
  return (
    <section className="features-section" id="features">
      <div id="about" style={{ position: 'relative', top: '-90px', visibility: 'hidden' }}></div>
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">
            <i className="fa-solid fa-certificate"></i> Official Administration Highlights
          </span>
          <h2 className="section-title">Salient Features That Set Us Apart</h2>
          <p className="section-subtitle">
            Empowering young scholars from <strong>Class I to VI<sup>th</sup></strong> with holistic residential care, modern concept-driven pedagogy, and specialized foundation coaching for India’s premier entrance examinations.
          </p>
        </div>

        <div className="poster-hero-card">
          <div className="poster-top-badges">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span className="badge-class-range">
                <i className="fa-solid fa-graduation-cap"></i> Class :- I to VI<sup>th</sup>
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'rgba(255,255,255,0.18)',
                  padding: '0.45rem 1rem',
                  borderRadius: '9999px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  color: '#fef08a',
                }}
              >
                <i className="fa-solid fa-sparkles"></i> Shaping Bright Future
              </span>
            </div>

            <span className="badge-seats-limited">
              <i className="fa-solid fa-circle-exclamation"></i> Limited Seats Available &bull; Enroll Now
            </span>
          </div>

          <div className="poster-main-banner-title">
            <span className="tag-school">SD EDUCATION &bull; NALANDA CONCEPT SCHOOL</span>
            <h3>
              RESIDENTIAL <span className="gold">&amp; DAY BOARDING</span>
            </h3>
            <p>
              A safe, disciplined, and nurturing environment where classroom excellence meets round-the-clock mentorship, balanced nutrition, daily physical fitness, and focused evening study hours.
            </p>
          </div>

          <div className="exam-prep-container">
            <div className="exam-prep-header">
              <div>
                <h4>
                  <i className="fa-solid fa-trophy"></i> Specialized Preparation For Premier Entrance Exams
                </h4>
                <p>Targeted Foundation Coaching &bull; Daily OMR Practice &bull; Mental Ability &bull; Speed Mathematics</p>
              </div>
              <span
                style={{
                  background: 'rgba(245, 158, 11, 0.25)',
                  border: '1px solid #f59e0b',
                  padding: '0.3rem 0.8rem',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#fef08a',
                  textTransform: 'uppercase',
                }}
              >
                Preparation For
              </span>
            </div>

            <div className="exam-prep-grid">
              {TARGET_ENTRANCE_EXAMS.map((exam) => (
                <div key={exam.name} className="exam-prep-card">
                  <div className={`exam-badge-icon ${exam.iconClass}`}>
                    <i className={exam.icon}></i>
                  </div>
                  <div className="exam-name">{exam.name}</div>
                  <p className="exam-subtext">{exam.subtext}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="features-grid">
          {SALIENT_FEATURES.map((feat) => (
            <div key={feat.title} className={`feature-card ${feat.theme}`}>
              <div className="card-watermark">
                <i className={feat.icon}></i>
              </div>
              <div className="feature-header-row">
                <div className="feature-icon">
                  <i className={feat.icon}></i>
                </div>
                <span className={`theme-badge ${feat.badgeClass}`}>
                  <i className={feat.badgeIcon}></i> {feat.badgeText}
                </span>
              </div>
              <h3 className="feature-title">{feat.title}</h3>
              <p className="feature-desc">{feat.desc}</p>
              <ul className="feature-highlights">
                {feat.highlights.map((hl) => (
                  <li key={hl}>
                    <i className="fa-solid fa-check"></i> {hl}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="features-cta">
          <div className="cta-text">
            <h3>Ready to experience our campus in person?</h3>
            <p>Book a guided family campus tour with our admissions counselor today.</p>
          </div>
          <a
            href="https://wa.me/916203066267?text=Hello%20Sir%2C%20I%20would%20like%20to%20schedule%20a%20campus%20tour%20at%20Nalanda%20Concept%20School."
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-light btn-lg"
          >
            Schedule Campus Tour <i className="fa-brands fa-whatsapp"></i>
          </a>
        </div>
      </div>
    </section>
  );
}
