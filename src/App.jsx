import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import ResultsPage from './pages/ResultsPage';
import AdmissionsPage from './pages/AdmissionsPage';
import GalleryPage from './pages/GalleryPage';
import LoginPage from './pages/LoginPage';
import StudentPortalPage from './pages/StudentPortalPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        const navbar = document.getElementById('mainNavbar');
        const navHeight = navbar ? navbar.offsetHeight : 70;
        const pos = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
        window.scrollTo({ top: pos, behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToHash />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/admissions" element={<AdmissionsPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/portal" element={<StudentPortalPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Backward-compatible redirects for legacy static HTML links */}
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="/admissions.html" element={<Navigate to="/admissions" replace />} />
          <Route path="/gallery.html" element={<Navigate to="/gallery" replace />} />
          <Route path="/login.html" element={<Navigate to="/login" replace />} />
          <Route path="/portal.html" element={<Navigate to="/portal" replace />} />
          <Route path="/admin.html" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
