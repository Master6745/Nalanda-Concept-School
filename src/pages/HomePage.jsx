import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import AnnouncementBar from '../components/AnnouncementBar';
import Navbar from '../components/Navbar';
import CampusGlimpseSlideshow from '../components/CampusGlimpseSlideshow';
import NoticeBoardSection from '../components/NoticeBoardSection';
import SalientFeaturesSection from '../components/SalientFeaturesSection';
import LeadershipSection from '../components/LeadershipSection';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';
import AdmissionPopup from '../components/AdmissionPopup';

export default function HomePage() {
  const [notices, setNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesError, setNoticesError] = useState(false);

  useEffect(() => {
    document.title = 'Nalanda Concept School | Shaping Bright Future';
    let cancelled = false;

    apiRequest('/api/notices')
      .then((data) => {
        if (!cancelled) {
          setNotices(data.notices || []);
          setNoticesLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNoticesError(true);
          setNoticesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <AnnouncementBar notices={notices} />
      <Navbar />

      <section className="hero-section">
        <div className="hero-bg-overlay"></div>
        <div className="container hero-content">
          <span className="hero-pill">
            <i className="fa-solid fa-sun"></i> Nalanda Concept School &bull; Shaping Bright Future
          </span>
          <h1 className="hero-title">Nurturing Young Minds, Shaping Bright Future</h1>
          <p className="hero-desc">
            Rooted in deep conceptual understanding and holistic mentorship, Nalanda Concept School empowers students from Pre-Primary to High School with critical inquiry, experiential STEM labs, sports excellence, and moral integrity.
          </p>
          <div className="hero-buttons">
            <Link to="/gallery" className="btn btn-primary btn-lg">
              <i className="fa-solid fa-images"></i> Explore Gallery
            </Link>
            <a href="#features" className="btn btn-outline btn-lg">
              <i className="fa-solid fa-compass"></i> Discover Salient Features
            </a>
          </div>

          <div className="stats-ribbon">
            <div className="stat-card">
              <span className="stat-number">25+</span>
              <span className="stat-label">Years of Excellence</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-number">100%</span>
              <span className="stat-label">CCTV Secured Campus</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-number">12:1</span>
              <span className="stat-label">Student-Teacher Ratio</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-number">10+</span>
              <span className="stat-label">Olympiad &amp; Exam Selections</span>
            </div>
          </div>
        </div>
      </section>

      <CampusGlimpseSlideshow />
      <NoticeBoardSection notices={notices} loading={noticesLoading} error={noticesError} />
      <SalientFeaturesSection />
      <LeadershipSection />
      <Footer />
      <ScrollToTop />
      <AdmissionPopup />
    </>
  );
}
