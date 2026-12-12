import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [resultSubmenuOpen, setResultSubmenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMobileOpen(false);
        setOpenDropdown(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.hash]);

  const isHome = location.pathname === '/';
  const isGallery = location.pathname === '/gallery';
  const isAdmissions = location.pathname === '/admissions';

  const toggleDropdown = (e, name) => {
    if (window.innerWidth <= 992) {
      e.preventDefault();
      setOpenDropdown((prev) => (prev === name ? null : name));
    } else if (name === 'more') {
      e.preventDefault();
    }
  };

  return (
    <nav
      ref={navRef}
      className="navbar"
      id="mainNavbar"
      style={{
        boxShadow: scrolled
          ? '0 10px 25px -5px rgba(0, 0, 0, 0.1)'
          : '0 2px 10px rgba(0, 0, 0, 0.05)',
      }}
    >
      <div className="container nav-container">
        <Link to="/" className="brand-logo">
          <img src="/images/logo.jpg" alt="Nalanda Concept School Logo" className="brand-logo-img" />
          <div className="logo-text">
            <span className="school-trust">SD EDUCATION</span>
            <span className="school-name">NALANDA CONCEPT SCHOOL</span>
            <span className="school-tagline">SHAPING BRIGHT FUTURE</span>
          </div>
        </Link>

        <ul className={`nav-links${mobileOpen ? ' open' : ''}`} id="navLinks">
          <li>
            <Link to="/" className={`nav-item${isHome ? ' active' : ''}`}>
              Home
            </Link>
          </li>

          <li className={`nav-dropdown-item${openDropdown === 'school' ? ' open' : ''}`}>
            <Link
              to="/#about"
              className="nav-item nav-dropdown-toggle"
              id="schoolDropdownToggle"
              role="button"
              aria-haspopup="true"
              aria-expanded={openDropdown === 'school'}
              onClick={(e) => toggleDropdown(e, 'school')}
            >
              <span>School</span>
              <i className="fa-solid fa-chevron-down dropdown-arrow"></i>
            </Link>
            <ul className="dropdown-menu" aria-labelledby="schoolDropdownToggle">
              <li>
                <Link to="/#about" className="dropdown-link">
                  <i className="fa-solid fa-school"></i>
                  <span>About School</span>
                </Link>
              </li>
              <li>
                <Link to="/#notices" className="dropdown-link">
                  <i className="fa-solid fa-bullhorn"></i>
                  <span>Notice Board</span>
                </Link>
              </li>
              <li
                style={{ position: 'relative' }}
                onMouseEnter={() => setResultSubmenuOpen(true)}
                onMouseLeave={() => setResultSubmenuOpen(false)}
              >
                <div
                  className="dropdown-link"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => setResultSubmenuOpen((prev) => !prev)}
                >
                  <span>
                    <i className="fa-solid fa-square-poll-vertical"></i>{' '}
                    <span>Result</span>
                  </span>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.7rem', opacity: 0.7 }}></i>
                </div>
                {resultSubmenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '100%',
                      minWidth: '170px',
                      background: '#ffffff',
                      borderRadius: '10px',
                      boxShadow: '0 10px 25px rgba(0, 0, 0, 0.12)',
                      border: '1px solid #e2e8f0',
                      padding: '0.4rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.15rem',
                      zIndex: 1000,
                    }}
                  >
                    {['All Classes', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((cls) => (
                      <Link
                        key={cls}
                        to={cls === 'All Classes' ? '/results' : `/results?class=${encodeURIComponent(cls)}`}
                        className="dropdown-link"
                        style={{ padding: '0.4rem 0.75rem', fontSize: '0.84rem', borderRadius: '6px' }}
                      >
                        <span>{cls}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </li>
              <li>
                <Link to="/admissions#fees" className="dropdown-link">
                  <i className="fa-solid fa-receipt"></i>
                  <span>Fee Structure</span>
                </Link>
              </li>
              <li>
                <Link to="/#faculties" className="dropdown-link">
                  <i className="fa-solid fa-chalkboard-user"></i>
                  <span>Faculties</span>
                </Link>
              </li>
            </ul>
          </li>

          <li>
            <Link to="/gallery" className={`nav-item${isGallery ? ' active' : ''}`}>
              Gallery
            </Link>
          </li>
          <li>
            <Link to="/#features" className="nav-item">
              Why Choose Us
            </Link>
          </li>
          <li>
            <Link to="/#contact" className="nav-item">
              Contacts
            </Link>
          </li>

          <li className={`nav-dropdown-item${openDropdown === 'more' ? ' open' : ''}`}>
            <Link
              to="/admissions"
              className={`nav-item nav-dropdown-toggle${isAdmissions ? ' active' : ''}`}
              id="moreDropdownToggle"
              role="button"
              aria-haspopup="true"
              aria-expanded={openDropdown === 'more'}
              onClick={(e) => toggleDropdown(e, 'more')}
            >
              <span>More</span>
              <i className="fa-solid fa-chevron-down dropdown-arrow"></i>
            </Link>
            <ul className="dropdown-menu dropdown-menu-right" aria-labelledby="moreDropdownToggle">
              <li>
                <Link to="/admissions#apply" className="dropdown-link dropdown-highlight">
                  <i className="fa-solid fa-file-signature"></i>
                  <span>Apply for Admission</span>
                </Link>
              </li>
              <li>
                <Link to="/admissions#process" className="dropdown-link">
                  <i className="fa-solid fa-list-check"></i>
                  <span>Admission Steps</span>
                </Link>
              </li>
              <li>
                <Link to="/admissions#track" className="dropdown-link">
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <span>Track Status</span>
                </Link>
              </li>
            </ul>
          </li>

          <li className="mobile-only-action">
            <Link to="/login" className="btn btn-primary btn-block">
              <i className="fa-solid fa-graduation-cap"></i> Student Portal
            </Link>
          </li>
        </ul>

        <div className="nav-actions">
          <Link to="/login" className="btn btn-primary nav-cta" title="Student Portal Sign In">
            <i className="fa-solid fa-graduation-cap"></i>
            <span>Student Portal</span>
          </Link>
          <button
            type="button"
            className="mobile-toggle"
            id="mobileToggle"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <i className={`fa-solid ${mobileOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
          </button>
        </div>
      </div>
    </nav>
  );
}
