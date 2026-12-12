import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const CLASS_OPTIONS = [
  'All Classes',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Other',
];

export default function ResultBoardSection({ results, loading, error }) {
  const [searchParams] = useSearchParams();
  const paramClass = searchParams.get('class') || 'All Classes';
  const selectedClass = CLASS_OPTIONS.includes(paramClass) ? paramClass : 'All Classes';

  const filteredResults = (results || []).filter((item) =>
    selectedClass === 'All Classes' ? true : item.category === selectedClass
  );
  return (
    <section
      id="results"
      aria-label="Published Examination Results"
      style={{
        padding: '3rem 0 4rem',
        background: 'linear-gradient(180deg, #f8fafc 0%, #f0fdf4 100%)',
      }}
    >
      <div className="container" style={{ maxWidth: '960px', margin: '0 auto', padding: '0 1rem' }}>
        <div className="section-header" style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span
            className="section-subtitle"
            style={{
              display: 'inline-block',
              color: '#b45309',
              fontWeight: 700,
              fontSize: '0.82rem',
              letterSpacing: '1.5px',
              textTransform: 'uppercase',
            }}
          >
            Academic Outcomes
          </span>
          <h2
            className="section-title"
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              color: '#0a4d2e',
              margin: '0.35rem 0 0.5rem',
            }}
          >
            {selectedClass === 'All Classes'
              ? 'Published Result Board'
              : `${selectedClass} — Published Results`}
          </h2>
          <p className="section-desc" style={{ color: '#475569', margin: 0 }}>
            Official examination result sheets and merit lists published by Nalanda Concept School.
          </p>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #d1fae5',
            boxShadow: '0 10px 30px rgba(10, 77, 46, 0.08)',
            padding: '1.5rem',
          }}
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }}></i>
              Loading published results...
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#dc2626' }}>
              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.5rem' }}></i>
              Could not load published results right now.
            </div>
          ) : filteredResults.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
              <i
                className="fa-solid fa-award"
                style={{ fontSize: '2rem', color: '#cbd5e1', display: 'block', marginBottom: '0.6rem' }}
              ></i>
              {selectedClass === 'All Classes'
                ? 'No examination results published yet.'
                : `No examination results published for ${selectedClass} yet.`}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {filteredResults.map((item) => (
                <div
                  key={item._id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1.1rem 1.25rem',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                  }}
                >
                  <div style={{ minWidth: '220px', flex: '1 1 auto' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        background: '#dcfce7',
                        color: '#0a4d2e',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.65rem',
                        borderRadius: '9999px',
                        marginBottom: '0.45rem',
                      }}
                    >
                      {item.category}
                    </span>
                    <div
                      style={{
                        fontSize: '1.08rem',
                        fontWeight: 800,
                        color: '#0f172a',
                        marginBottom: '0.35rem',
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '1rem',
                        fontSize: '0.82rem',
                        color: '#64748b',
                      }}
                    >
                      <span>
                        <i className="fa-regular fa-calendar" style={{ marginRight: '0.35rem' }}></i>
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span>
                        <i className="fa-regular fa-file-lines" style={{ marginRight: '0.35rem' }}></i>
                        {item.fileName}
                      </span>
                    </div>
                  </div>
                  <div>
                    <a
                      href={item.driveViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        background: 'linear-gradient(135deg, #0a4d2e, #15803d)',
                        color: '#ffffff',
                        textDecoration: 'none',
                        padding: '0.55rem 1.1rem',
                        borderRadius: '8px',
                        fontSize: '0.86rem',
                        fontWeight: 700,
                        boxShadow: '0 4px 12px rgba(10, 77, 46, 0.2)',
                      }}
                    >
                      <i className="fa-solid fa-eye"></i> View Result
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
