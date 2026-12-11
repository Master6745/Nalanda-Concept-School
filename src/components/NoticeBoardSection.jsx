import React from 'react';

const CATEGORY_COLORS = {
  General: { bg: '#f1f5f9', text: '#475569' },
  Academic: { bg: '#dbeafe', text: '#1d4ed8' },
  Examination: { bg: '#f3e8ff', text: '#6d28d9' },
  Holiday: { bg: '#dcfce7', text: '#15803d' },
  Circular: { bg: '#cffafe', text: '#0e7490' },
  Admission: { bg: '#fef3c7', text: '#b45309' },
  Event: { bg: '#fce7f3', text: '#be185d' },
  Other: { bg: '#f3f4f6', text: '#374151' },
};

export default function NoticeBoardSection({ notices, loading, error }) {
  const now = Date.now();

  return (
    <section className="notices-section" id="notices">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">
            <i className="fa-solid fa-bullhorn"></i> Official Announcements
          </span>
          <h2 className="section-title">Notice Board &amp; Circulars</h2>
          <p className="section-subtitle">
            Important academic notifications, examination schedules, and official circulars published by the administration.
          </p>
        </div>

        <div className="notices-board-wrapper">
          <div className="notices-board-header">
            <div className="notices-board-title">
              <i className="fa-solid fa-clipboard-list"></i>
              <span>Official Announcements</span>
            </div>
            <span className="notices-live-badge">
              <span className="pulse-dot"></span> Live Feed
            </span>
          </div>

          <div id="homeNoticesList" className="notices-list-container">
            {loading ? (
              <div className="notices-loading">
                <i className="fa-solid fa-spinner fa-spin"></i>
                <span>Loading official notices...</span>
              </div>
            ) : error ? (
              <div className="notices-empty">
                <i className="fa-solid fa-triangle-exclamation" style={{ color: '#d97706' }}></i>
                <span>Notice board is currently updating. Please check back shortly.</span>
              </div>
            ) : !notices || notices.length === 0 ? (
              <div className="notices-empty">
                <i className="fa-regular fa-folder-open"></i>
                <span>No notices or circulars published at the moment. Please check back later.</span>
              </div>
            ) : (
              notices.map((notice) => {
                const publishDate = new Date(notice.publishDate);
                const formattedDate = publishDate.toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
                const diffDays = Math.floor((now - publishDate.getTime()) / (1000 * 60 * 60 * 24));
                const isNew = diffDays <= 7;
                const cat = CATEGORY_COLORS[notice.category] || CATEGORY_COLORS.General;

                return (
                  <a
                    key={notice._id || notice.title}
                    href={notice.driveViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="notice-item-card"
                    title={`Click to view document: ${notice.title}`}
                  >
                    <div className="notice-left-col">
                      <div className="notice-icon-box">
                        <i className="fa-solid fa-file-pdf"></i>
                      </div>
                      <div className="notice-details">
                        <div className="notice-meta-row">
                          <span
                            className="notice-category-badge"
                            style={{ background: cat.bg, color: cat.text }}
                          >
                            {notice.category}
                          </span>
                          <span className="notice-date-badge">
                            <i className="fa-regular fa-calendar"></i> {formattedDate}
                          </span>
                          {isNew && <span className="notice-new-tag">NEW</span>}
                        </div>
                        <h3 className="notice-heading-text">{notice.title}</h3>
                      </div>
                    </div>
                    <div className="notice-action-btn">
                      <span>View Document</span>
                      <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    </div>
                  </a>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
