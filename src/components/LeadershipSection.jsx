import React from 'react';

export default function LeadershipSection() {
  return (
    <section className="leadership-section" id="inspiration">
      <div id="faculties" style={{ position: 'relative', top: '-90px', visibility: 'hidden' }}></div>
      <div className="container">
        <div className="section-header text-center compact-header">
          <span className="section-tag">Words of Inspiration</span>
          <h2 className="section-title">Words of Inspiration</h2>
          <p className="section-subtitle">
            Guiding vision and inspiring thoughts from our Director and Principal.
          </p>
        </div>

        <div className="leadership-grid">
          <article className="leadership-card director-card">
            <div className="leader-profile-bar">
              <div className="leader-avatar-wrap">
                <img
                  src="/images/director.jpg"
                  alt="Akhilesh Kumar, Director"
                  loading="lazy"
                  style={{ objectPosition: 'center 15%' }}
                />
              </div>
              <div className="leader-info">
                <div className="leader-badge-row">
                  <span className="leadership-badge director-badge">
                    <i className="fa-solid fa-user-tie"></i> Director
                  </span>
                  <span className="leader-tenure-pill">
                    <i className="fa-solid fa-award"></i> 26+ Yrs Exp.
                  </span>
                </div>
                <h3 className="leader-name">Akhilesh Kumar</h3>
                <span className="leader-credentials-sub">Educational Leadership &bull; Founder</span>
              </div>
            </div>

            <div className="torn-paper-wrapper">
              <div className="paper-tape"></div>
              <div className="torn-paper-sheet">
                <div className="quote-watermark">
                  <i className="fa-solid fa-quote-left"></i>
                </div>

                <blockquote className="lead-quote">
                  “At Nalanda Concept School, when conceptual clarity joins hands with compassionate mentorship, a child&apos;s intellect shines like the rising sun.”
                </blockquote>

                <p className="leader-paragraphs-compact">
                  Drawing inspiration from ancient Nalanda, our mission is to move beyond rote learning to cultivate genuine critical curiosity, strong moral values, and academic excellence in every young learner.
                </p>

                <div className="leader-footer-compact">
                  <div className="signature-box">
                    <div className="signature-stylized">Akhilesh Kumar</div>
                    <span className="signature-caption">Director, Nalanda Concept School</span>
                  </div>
                  <a href="tel:+916203066267" className="leader-contact-link-compact" title="Call Director">
                    <i className="fa-solid fa-phone"></i> +91 62030 66267
                  </a>
                </div>
              </div>
            </div>
          </article>

          <article className="leadership-card principal-card">
            <div className="leader-profile-bar">
              <div className="leader-avatar-wrap">
                <img src="/images/principal-suman-kumar.jpg" alt="Suman Kumar, Principal" loading="lazy" />
              </div>
              <div className="leader-info">
                <div className="leader-badge-row">
                  <span className="leadership-badge principal-badge">
                    <i className="fa-solid fa-graduation-cap"></i> Principal
                  </span>
                  <span className="leader-tenure-pill">
                    <i className="fa-solid fa-book-bookmark"></i> Curriculum Specialist
                  </span>
                </div>
                <h3 className="leader-name">Suman Kumar</h3>
                <span className="leader-credentials-sub">Curriculum Design &bull; Educational Administration</span>
              </div>
            </div>

            <div className="torn-paper-wrapper">
              <div className="paper-tape"></div>
              <div className="torn-paper-sheet">
                <div className="quote-watermark">
                  <i className="fa-solid fa-quote-left"></i>
                </div>

                <blockquote className="lead-quote">
                  “When learning is rooted in conceptual understanding rather than anxiety, curiosity blossoms and success follows naturally.”
                </blockquote>

                <p className="leader-paragraphs-compact">
                  Every child carries a unique spark of brilliance. Through concept-first pedagogy, low student-teacher ratios, and personalized mentoring, we empower each student to realize their highest potential.
                </p>

                <div className="leader-footer-compact">
                  <div className="signature-box">
                    <div className="signature-stylized">Suman Kumar</div>
                    <span className="signature-caption">Principal, Nalanda Concept School</span>
                  </div>
                  <a href="tel:+917488091648" className="leader-contact-link-compact" title="Call Principal">
                    <i className="fa-solid fa-phone"></i> +91 7488 091 648
                  </a>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
