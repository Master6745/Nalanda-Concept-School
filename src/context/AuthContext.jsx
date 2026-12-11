import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

const STORAGE_KEYS = ['ncs_token', 'ncs_user', 'ncs_student', 'ncs_teacher'];

function getStoredToken() {
  return sessionStorage.getItem('ncs_token') || localStorage.getItem('ncs_token') || '';
}

function readJsonFromStorages(key) {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore corrupted JSON
    }
  }
  return null;
}

function clearAllAuthStorage() {
  for (const key of STORAGE_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => (getStoredToken() ? readJsonFromStorages('ncs_user') : null));
  const [student, setStudent] = useState(() =>
    getStoredToken() ? readJsonFromStorages('ncs_student') : null
  );
  const [teacher, setTeacher] = useState(() =>
    getStoredToken() ? readJsonFromStorages('ncs_teacher') : null
  );
  const [authStatus, setAuthStatus] = useState(() =>
    getStoredToken() ? 'checking' : 'unauthenticated'
  );

  const logout = useCallback(() => {
    clearAllAuthStorage();
    setToken('');
    setUser(null);
    setStudent(null);
    setTeacher(null);
    setAuthStatus('unauthenticated');
  }, []);

  const setSession = useCallback(
    ({ token: newToken, user: newUser, student: newStudent, teacher: newTeacher, rememberMe = true }) => {
      clearAllAuthStorage();
      const targetStore = rememberMe ? localStorage : sessionStorage;

      if (newToken) {
        targetStore.setItem('ncs_token', newToken);
        setToken(newToken);
      }
      if (newUser) {
        targetStore.setItem('ncs_user', JSON.stringify(newUser));
        setUser(newUser);
      }
      if (newStudent) {
        targetStore.setItem('ncs_student', JSON.stringify(newStudent));
        setStudent(newStudent);
      } else {
        setStudent(null);
      }
      if (newTeacher) {
        targetStore.setItem('ncs_teacher', JSON.stringify(newTeacher));
        setTeacher(newTeacher);
      } else {
        setTeacher(null);
      }

      setAuthStatus(newToken && newUser ? 'authenticated' : 'unauthenticated');
    },
    []
  );

  // Verify any persisted token against /api/auth/me before granting route access
  useEffect(() => {
    if (!token) {
      setAuthStatus('unauthenticated');
      return;
    }

    let cancelled = false;
    setAuthStatus('checking');

    apiRequest('/api/auth/me', { token })
      .then((data) => {
        if (cancelled) return;
        if (!data?.user?.role) {
          logout();
          return;
        }
        const activeStore = sessionStorage.getItem('ncs_token') ? sessionStorage : localStorage;
        const verifiedUser = {
          _id: data.user.id || data.user._id,
          username: data.user.username,
          role: data.user.role,
        };
        activeStore.setItem('ncs_user', JSON.stringify(verifiedUser));
        setUser(verifiedUser);

        if (data.student) {
          activeStore.setItem('ncs_student', JSON.stringify(data.student));
          setStudent(data.student);
        }
        if (data.teacher) {
          activeStore.setItem('ncs_teacher', JSON.stringify(data.teacher));
          setTeacher(data.teacher);
        }

        setAuthStatus('authenticated');
      })
      .catch(() => {
        if (!cancelled) {
          logout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const updateStudentPhoto = useCallback((photoUrl) => {
    setStudent((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, profile_photo: photoUrl };
      const activeStore = sessionStorage.getItem('ncs_token') ? sessionStorage : localStorage;
      activeStore.setItem('ncs_student', JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        student,
        teacher,
        authStatus,
        setSession,
        logout,
        updateStudentPhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
