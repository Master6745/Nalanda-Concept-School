import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../api/client';

export default function NoticeBoardAdminView({ active, token }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notices, setNotices] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const fileInputRef = useRef(null);

  const loadNotices = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await apiRequest('/api/notices/all', { token });
      setNotices(data.notices || []);
    } catch {
      setNotices([]);
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  useEffect(() => {
    if (active) {
      loadNotices();
    }
  }, [active, loadNotices]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !selectedFile) {
      setStatusMsg({
        type: 'error',
        text: 'Please provide both a Notice Heading and a Document file.',
      });
      return;
    }

    setUploading(true);
    setStatusMsg({
      type: 'info',
      text: 'Uploading notice to Google Drive... please wait.',
    });

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('category', category);
    formData.append('file', selectedFile);

    try {
      const data = await apiRequest('/api/notices/upload', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });
      setStatusMsg({ type: 'success', text: data.message || 'Notice published!' });
      setTitle('');
      setCategory('General');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadNotices();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await apiRequest(`/api/notices/${id}/toggle`, {
        method: 'PATCH',
        token,
      });
      loadNotices();
    } catch (err) {
      alert(err.message || 'Failed to update notice status');
    }
  };

  const handleDelete = async (id, noticeTitle) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${noticeTitle}"?`)) {
      return;
    }
    try {
      await apiRequest(`/api/notices/${id}`, {
        method: 'DELETE',
        token,
      });
      loadNotices();
    } catch (err) {
      alert(err.message || 'Failed to delete notice');
    }
  };

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-notices">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>
            <i className="fa-solid fa-bullhorn" style={{ color: 'var(--admin-gold)' }}></i> Notice
            Board Management
          </h2>
          <p>
            Publish, manage, and remove school notices &amp; circulars. Uploaded documents are stored securely on Google Drive.
          </p>
        </div>
      </div>

      <div className="admin-grid-2col" style={{ gap: '1.5rem' }}>
        <div className="admin-card-container">
          <div className="admin-card-header">
            <h3>
              <i className="fa-solid fa-cloud-arrow-up" style={{ color: '#16a34a' }}></i> Publish
              New Notice
            </h3>
          </div>
          <form onSubmit={handleUpload} style={{ padding: '1.25rem' }}>
            <div className="admin-form-group">
              <label className="admin-form-label">Notice Heading *</label>
              <input
                type="text"
                className="admin-input-control"
                placeholder="e.g. Half-Yearly Examination Schedule 2026-27"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Category</label>
              <select
                className="admin-input-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {[
                  'General',
                  'Academic',
                  'Examination',
                  'Holiday',
                  'Circular',
                  'Admission',
                  'Event',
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
                Upload Document (PDF, Image, or Word) *
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) setSelectedFile(file);
                }}
                style={{
                  border: `2px dashed ${isDragging ? '#0a4d2e' : '#cbd5e1'}`,
                  borderRadius: '12px',
                  padding: '2rem 1rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  background: isDragging ? '#f0fdf4' : '#f8fafc',
                }}
              >
                <i
                  className="fa-solid fa-file-arrow-up"
                  style={{
                    fontSize: '2rem',
                    color: '#94a3b8',
                    marginBottom: '0.5rem',
                    display: 'block',
                  }}
                ></i>
                <p style={{ color: '#64748b', margin: 0, fontSize: '0.9rem' }}>
                  Click or drag &amp; drop your file here
                </p>
                {selectedFile && (
                  <p
                    style={{
                      color: '#0a4d2e',
                      fontWeight: 700,
                      margin: '0.5rem 0 0',
                      fontSize: '0.88rem',
                    }}
                  >
                    {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                  style={{ display: 'none' }}
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {statusMsg && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  background:
                    statusMsg.type === 'success'
                      ? '#dcfce7'
                      : statusMsg.type === 'error'
                        ? '#fee2e2'
                        : '#e0f2fe',
                  color:
                    statusMsg.type === 'success'
                      ? '#166534'
                      : statusMsg.type === 'error'
                        ? '#991b1b'
                        : '#0369a1',
                }}
              >
                {statusMsg.text}
              </div>
            )}

            <button
              type="submit"
              className="btn-admin-primary"
              disabled={uploading}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem',
                fontSize: '1rem',
              }}
            >
              {uploading ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Publishing...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-paper-plane"></i> Publish Notice
                </>
              )}
            </button>
          </form>
        </div>

        <div className="admin-card-container">
          <div className="admin-card-header">
            <h3>
              <i className="fa-solid fa-list-check" style={{ color: 'var(--admin-gold)' }}></i>{' '}
              Published Notices
            </h3>
            <button
              type="button"
              className="btn-admin-outline-sm"
              title="Refresh list"
              onClick={loadNotices}
            >
              <i className="fa-solid fa-arrows-rotate"></i>
            </button>
          </div>
          <div style={{ padding: '1rem', maxHeight: '520px', overflowY: 'auto' }}>
            {loadingList ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                <i
                  className="fa-solid fa-spinner fa-spin"
                  style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.5rem' }}
                ></i>
                Loading notices...
              </div>
            ) : notices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                No notices published yet.
              </div>
            ) : (
              notices.map((n) => (
                <div
                  key={n._id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '0.9rem 1rem',
                    marginBottom: '0.75rem',
                    background: n.isActive ? '#ffffff' : '#f8fafc',
                    opacity: n.isActive ? 1 : 0.72,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <span className="status-pill status-paid">{n.category}</span>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {new Date(n.publishDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                    {n.title}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <a
                      href={n.driveViewLink}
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
                        background: n.isActive
                          ? 'linear-gradient(135deg, #d97706, #f59e0b)'
                          : 'linear-gradient(135deg, #059669, #10b981)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.4rem 0.8rem',
                        fontWeight: 700,
                      }}
                      onClick={() => handleToggle(n._id)}
                    >
                      {n.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="btn-delete-student"
                      onClick={() => handleDelete(n._id, n.title)}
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
