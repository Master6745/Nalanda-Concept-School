import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../api/client';

export default function PublishedResultsAdminView({ active, token }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('All Classes');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const loadAdminResults = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiRequest('/api/published-results/admin', { token });
      setResults(data.results || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not load published results.' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (active && token) {
      loadAdminResults();
    }
  }, [active, token, loadAdminResults]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file) return;
    setUploading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('file', file);

      const data = await apiRequest('/api/published-results', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });

      setFeedback({ type: 'success', text: data.message || 'Result published!' });
      setTitle('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadAdminResults();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await apiRequest(`/api/published-results/${id}/toggle`, {
        method: 'PATCH',
        token,
      });
      await loadAdminResults();
    } catch (err) {
      alert(err.message || 'Failed to update result status.');
    }
  };

  const handleDelete = async (id, itemTitle) => {
    if (!window.confirm(`Delete published result "${itemTitle}"?`)) return;
    try {
      await apiRequest(`/api/published-results/${id}`, {
        method: 'DELETE',
        token,
      });
      await loadAdminResults();
    } catch (err) {
      alert(err.message || 'Failed to delete result.');
    }
  };

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-result-board">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>Result Board Publishing</h2>
          <p>
            Upload official exam result sheets (PDF, Image, or Word) directly to the public Home
            Page Result Board
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(300px, 420px) 1fr',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        <div className="admin-card-container">
          <div className="admin-card-header">
            <h3>
              <i className="fa-solid fa-cloud-arrow-up" style={{ color: '#0a4d2e' }}></i> Upload
              New Result
            </h3>
          </div>
          <form onSubmit={handleUpload} style={{ padding: '1.25rem' }}>
            <div className="admin-form-group">
              <label className="admin-form-label">Result Heading *</label>
              <input
                type="text"
                className="admin-input-control"
                placeholder="e.g. Term 1 Examination Result 2026-27"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Class / Category</label>
              <select
                className="admin-input-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {[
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
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">
                Upload Result Document (PDF, Image, or Word) *
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                className="admin-input-control"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
              {file && (
                <div style={{ marginTop: '0.4rem', fontSize: '0.78rem', color: '#0a4d2e', fontWeight: 700 }}>
                  Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>

            {feedback && (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  background: feedback.type === 'success' ? '#dcfce7' : '#fee2e2',
                  color: feedback.type === 'success' ? '#166534' : '#991b1b',
                }}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              className="btn-admin-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Publish Result'}
            </button>
          </form>
        </div>

        <div className="admin-card-container">
          <div className="admin-card-header">
            <h3>
              <i className="fa-solid fa-award" style={{ color: '#d97706' }}></i> Published Results (
              {results.length})
            </h3>
          </div>
          <div style={{ padding: '1rem' }}>
            {loading ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '1.5rem' }}>
                Loading published results...
              </p>
            ) : results.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '1.5rem' }}>
                No results published yet. Upload a result sheet on the left to display it on the Home Page.
              </p>
            ) : (
              results.map((r) => (
                <div
                  key={r._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '0.9rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    marginBottom: '0.75rem',
                    opacity: r.isActive ? 1 : 0.65,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{r.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                      <span>{r.category}</span> &bull; <span>{r.fileName}</span> &bull;{' '}
                      <span>{r.isActive ? 'Active on Home Page' : 'Hidden'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <a
                      href={r.driveViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-admin-outline-sm"
                      style={{
                        textDecoration: 'none',
                        background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.4rem 0.8rem',
                        fontWeight: 700,
                      }}
                    >
                      <i className="fa-solid fa-arrow-up-right-from-square"></i> View
                    </a>
                    <button
                      type="button"
                      className="btn-admin-outline-sm"
                      style={{
                        background: r.isActive
                          ? 'linear-gradient(135deg, #d97706, #f59e0b)'
                          : 'linear-gradient(135deg, #059669, #10b981)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.4rem 0.8rem',
                        fontWeight: 700,
                      }}
                      onClick={() => handleToggle(r._id)}
                    >
                      {r.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="btn-delete-student"
                      onClick={() => handleDelete(r._id, r.title)}
                    >
                      <i className="fa-solid fa-trash-can"></i> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
