import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { authStatus, token, user } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (authStatus === 'checking') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.85rem',
          background: '#f8faf8',
          color: '#0a4d2e',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <i className="fa-solid fa-shield-halved fa-spin" style={{ fontSize: '2.2rem' }}></i>
        <div style={{ fontWeight: 700, fontSize: '1rem' }}>
          Verifying authorized credentials...
        </div>
      </div>
    );
  }

  if (authStatus !== 'authenticated' || !user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
