import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function AnnouncementBar({ notices = [], badgeText = 'Announcement' }) {
  const [dismissed, setDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const tickerItems = [
    {
      id: 'admissions',
      isNotice: false,
      text: 'Admissions Open for Session 2026-27!',
      linkText: 'Apply Now',
      to: '/admissions#apply',
    },
    ...(notices || []).slice(0, 2).map((n) => ({
      id: n._id || n.title,
      isNotice: true,
      text: n.title,
      linkText: 'View Notice',
      href: n.driveViewLink,
    })),
  ];

  useEffect(() => {
    if (dismissed || tickerItems.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % tickerItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [dismissed, tickerItems.length]);

  useEffect(() => {
    if (activeIndex >= tickerItems.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, tickerItems.length]);

  return (
    <header className={`announcement-bar${dismissed ? ' closed' : ''}`} id="announcementBar">
      <div className="container announcement-container">
        <div className="announcement-left">
          <span className="badge">
            <i className="fa-solid fa-bullhorn"></i> {badgeText}
          </span>
          <div className="ticker-wrapper" id="announcementTickerWrapper">
            {tickerItems.map((item, idx) => (
              <div
                key={item.id}
                className={`ticker-item${idx === activeIndex ? ' active' : ''}`}
              >
                {item.isNotice ? (
                  <>
                    <span>
                      <strong style={{ color: 'var(--secondary)', fontWeight: 800 }}>[Notice]</strong>{' '}
                      {item.text}
                    </span>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ticker-link"
                    >
                      {item.linkText} <i className="fa-solid fa-arrow-right"></i>
                    </a>
                  </>
                ) : (
                  <>
                    <span>{item.text}</span>
                    <Link to={item.to} className="ticker-link">
                      {item.linkText} <i className="fa-solid fa-arrow-right"></i>
                    </Link>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="announcement-right">
          <div className="quick-contact">
            <a href="tel:+917834911251">
              <i className="fa-solid fa-phone"></i> +91 78349 11251
            </a>
            <span className="divider">/</span>
            <a href="tel:+917488091648">+91 74880 91648</a>
            <span className="divider">|</span>
            <a href="mailto:sdeducation024@gmail.com">
              <i className="fa-solid fa-envelope"></i> sdeducation024@gmail.com
            </a>
          </div>
          <button
            type="button"
            className="announcement-close"
            id="closeAnnouncement"
            title="Dismiss banner"
            aria-label="Close Announcement"
            onClick={() => setDismissed(true)}
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>
    </header>
  );
}
