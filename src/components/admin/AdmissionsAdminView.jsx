import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest, getApiUrl } from '../../api/client';

const STATUS_OPTIONS = [
  'Submitted',
  'Document Review',
  'Interaction Scheduled',
  'Enrolled',
  'Rejected',
];

export default function AdmissionsAdminView({ active, token }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingApp, setEditingApp] = useState(null);
  const [newStatus, setNewStatus] = useState('Submitted');
  const [interactionDate, setInteractionDate] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [deleteOnFinalize, setDeleteOnFinalize] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch(getApiUrl('/api/admissions/export'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Failed to export admissions spreadsheet.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nalanda-admissions-2026.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      alert(err.message || 'Could not download spreadsheet.');
    } finally {
      setExporting(false);
    }
  };

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/admissions', { token });
      setApplications(data.applications || []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (active) {
      loadApplications();
    }
  }, [active, loadApplications]);

  const openEditor = (app) => {
    setEditingApp(app);
    setNewStatus(app.status || 'Submitted');
    setInteractionDate(
      app.interaction_date || 'Saturday at 10:30 AM at Nalanda Concept School Rajgir Campus'
    );
    setAdminRemarks(app.admin_remarks || '');
    setDeleteOnFinalize(true);
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!editingApp) return;
    setSaving(true);
    const isFinalized = newStatus === 'Enrolled' || newStatus === 'Rejected';
    try {
      const data = await apiRequest(`/api/admissions/${editingApp._id}`, {
        method: 'PATCH',
        token,
        body: {
          status: newStatus,
          interaction_date: interactionDate,
          admin_remarks: adminRemarks,
          deleteFromDb: isFinalized ? deleteOnFinalize : false,
        },
      });
      alert(`✅ ${data.message}`);
      setEditingApp(null);
      loadApplications();
    } catch (err) {
      alert(`Error: ${err.message || 'Could not update application'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFromDb = async (app) => {
    const confirmed = window.confirm(
      `Remove application ${app.application_id} (${app.student_name}) from MongoDB to free storage space?\n\nIts record remains preserved in your Google Sheet.`
    );
    if (!confirmed) return;

    try {
      const data = await apiRequest(`/api/admissions/${app._id}`, {
        method: 'DELETE',
        token,
      });
      alert(`🗑️ ${data.message}`);
      loadApplications();
    } catch (err) {
      alert(`Error: ${err.message || 'Could not delete application'}`);
    }
  };

  const filtered =
    statusFilter === 'ALL'
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  return (
    <section className={`admin-view-panel${active ? ' active' : ''}`} id="view-admissions">
      <div className="admin-view-header">
        <div className="admin-view-title">
          <h2>
            <i className="fa-solid fa-file-signature" style={{ color: 'var(--admin-gold)' }}></i>{' '}
            Online Admission Applications
          </h2>
          <p>
            Review submitted applications, schedule campus interactions, and update admission status
          </p>
        </div>
        <div className="admin-actions-bar">
          <button
            type="button"
            className="btn-admin-primary"
            style={{ background: '#059669' }}
            disabled={exporting}
            onClick={handleExportCsv}
          >
            <i className="fa-solid fa-file-excel"></i>{' '}
            {exporting ? 'Exporting...' : 'Download Spreadsheet (.csv)'}
          </button>
          <button type="button" className="btn-admin-outline-sm" onClick={loadApplications}>
            <i className="fa-solid fa-arrows-rotate"></i> Refresh
          </button>
        </div>
      </div>

      <div className="class-division-container">
        <div className="class-division-pills">
          <button
            type="button"
            className={`class-pill-btn${statusFilter === 'ALL' ? ' active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All Applications
            <span className="class-pill-badge">{applications.length}</span>
          </button>
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              className={`class-pill-btn${statusFilter === st ? ' active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
              <span className="class-pill-badge">
                {applications.filter((a) => a.status === st).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="admin-card-container">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>App ID</th>
              <th>Applicant Name</th>
              <th>Applied Grade</th>
              <th>Parents &amp; Contact</th>
              <th>City / PIN</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                  Loading admission applications...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                  No admission applications found.
                </td>
              </tr>
            ) : (
              filtered.map((app) => {
                const statusClass =
                  app.status === 'Enrolled'
                    ? 'status-paid'
                    : app.status === 'Rejected'
                      ? 'status-partial'
                      : 'status-pending';

                return (
                  <tr key={app._id || app.application_id}>
                    <td>
                      <code>{app.application_id}</code>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        {app.photo_data && (
                          <img
                            src={app.photo_data}
                            alt={app.student_name}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '6px',
                              objectFit: 'cover',
                            }}
                          />
                        )}
                        <div>
                          <strong>{app.student_name}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            DOB: {app.dob} &bull; {app.gender}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{app.applied_grade}</strong>
                    </td>
                    <td>
                      <div>{app.father_name}</div>
                      <small style={{ color: '#64748b' }}>
                        {app.contact_phone} &bull; {app.email}
                      </small>
                    </td>
                    <td>
                      {app.city} - {app.pin_code}
                    </td>
                    <td>
                      <span className={`status-pill ${statusClass}`}>{app.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-admin-outline-sm"
                          onClick={() => openEditor(app)}
                        >
                          Review / Update
                        </button>
                        <button
                          type="button"
                          className="btn-delete-student"
                          title="Delete from MongoDB to free space"
                          onClick={() => handleDeleteFromDb(app)}
                        >
                          <i className="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {editingApp && (
        <div className="admin-modal-backdrop open">
          <div className="admin-modal-card" style={{ maxWidth: '560px' }}>
            <div className="admin-modal-header">
              <h3>
                <i className="fa-solid fa-file-signature" style={{ color: 'var(--admin-gold)' }}></i>{' '}
                Review Application ({editingApp.application_id})
              </h3>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setEditingApp(null)}
              >
                &times;
              </button>
            </div>
            <div className="admin-modal-body">
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.86rem',
                }}
              >
                <div>
                  <strong>Student:</strong> {editingApp.student_name} ({editingApp.applied_grade})
                </div>
                <div>
                  <strong>Aadhar Number:</strong>{' '}
                  <code>{editingApp.aadhar_number || 'Not provided'}</code>
                </div>
                <div>
                  <strong>Parents:</strong> {editingApp.father_name} &amp; {editingApp.mother_name}
                </div>
                <div>
                  <strong>Contact:</strong> {editingApp.contact_phone} &bull; {editingApp.email}
                </div>
                <div>
                  <strong>Address:</strong> {editingApp.address}, {editingApp.city} -{' '}
                  {editingApp.pin_code}
                </div>
                {editingApp.previous_school && (
                  <div>
                    <strong>Previous School:</strong> {editingApp.previous_school}
                  </div>
                )}

                {(editingApp.photo_data || editingApp.aadhar_copy_data) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '0.85rem',
                      marginTop: '0.75rem',
                      paddingTop: '0.75rem',
                      borderTop: '1px dashed #cbd5e1',
                      flexWrap: 'wrap',
                    }}
                  >
                    {editingApp.photo_data && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <img
                          src={editingApp.photo_data}
                          alt="Student photo"
                          style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            border: '1px solid #cbd5e1',
                          }}
                        />
                        <a
                          href={editingApp.photo_data}
                          download={`${editingApp.application_id}_photo.jpg`}
                          className="btn-admin-outline-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          <i className="fa-solid fa-download"></i> Photo
                        </a>
                      </div>
                    )}

                    {editingApp.aadhar_copy_data && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {!editingApp.aadhar_copy_data.startsWith('data:application/pdf') && (
                          <img
                            src={editingApp.aadhar_copy_data}
                            alt="Aadhar copy"
                            style={{
                              width: '74px',
                              height: '52px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '1px solid #cbd5e1',
                            }}
                          />
                        )}
                        <a
                          href={editingApp.aadhar_copy_data}
                          download={`${editingApp.application_id}_${editingApp.aadhar_copy_name || 'aadhar'}`}
                          className="btn-admin-outline-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          <i className="fa-solid fa-id-card"></i> Aadhar Copy
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveStatus}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Application Status *</label>
                  <select
                    className="admin-input-control"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Interaction / Assessment Schedule</label>
                  <input
                    type="text"
                    className="admin-input-control"
                    value={interactionDate}
                    onChange={(e) => setInteractionDate(e.target.value)}
                    placeholder="e.g. Saturday at 10:30 AM at Rajgir Campus"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Counselor / Admin Remarks</label>
                  <textarea
                    className="admin-input-control"
                    rows={3}
                    value={adminRemarks}
                    onChange={(e) => setAdminRemarks(e.target.value)}
                    placeholder="Optional notes for parent or office records..."
                  />
                </div>

                {(newStatus === 'Enrolled' || newStatus === 'Rejected') && (
                  <div
                    style={{
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      borderRadius: '8px',
                      padding: '0.75rem 0.9rem',
                      marginBottom: '1rem',
                      fontSize: '0.84rem',
                      color: '#065f46',
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={deleteOnFinalize}
                        onChange={(e) => setDeleteOnFinalize(e.target.checked)}
                        style={{ marginTop: '3px' }}
                      />
                      <span>
                        <strong>Free MongoDB space on finalize:</strong> Remove this record from MongoDB after syncing &quot;{newStatus}&quot; to Google Sheet.
                      </span>
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-admin-primary"
                  disabled={saving}
                  style={{ width: '100%', justifyContent: 'center', padding: '0.8rem' }}
                >
                  {saving ? 'Updating...' : 'Save Application Status'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
