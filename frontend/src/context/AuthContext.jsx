import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/react';
import api from '@/services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { isLoaded: clerkLoaded, isSignedIn, signOut, getToken } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const [user, setUser] = useState(null); // local DB user
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const fetchMe = useCallback(async () => {
    if (!isSignedIn) {
      setUser(null);
      setAuthError(null);
      setLoading(false);
      return;
    }
    try {
      setAuthError(null);
      const token = await Promise.race([
        getTokenRef.current(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Auth token request timed out.')), 10000)),
      ]);
      const res = await api.get('/auth/me', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15000,
      });
      const me = res.data?.data ?? res.data?.user ?? null;
      if (!me || !me._id) {
        throw new Error('Profile response was missing user data.');
      }
      setUser(me);
    } catch (err) {
      console.error('Failed to load local user profile:', err);
      // Don't guess role on failure (could downgrade admin/teacher).
      setUser(null);
      const msg = err?.response?.data?.message
        || (err?.code === 'ECONNABORTED' ? 'Backend is taking too long to respond. Please retry.' : '')
        || err?.message
        || 'Failed to load your profile. Please refresh or sign in again.';
      setAuthError(msg);
    } finally {
      setLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (!clerkLoaded) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      await fetchMe();
      if (cancelled) return;
    })();
    return () => { cancelled = true; };
  }, [clerkLoaded, isSignedIn, fetchMe]);

  const logout = async () => {
    setUser(null);
    setAuthError(null);
    try {
      await signOut();
    } finally {
      // Always land on the public home page after sign-out.
      window.location.assign('/');
    }
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  // Legacy compatibility (no-op; Clerk manages sessions)
  const login = () => {};

  return (
    <AuthContext.Provider value={{ user, token: null, login, logout, updateUser, loading, clerkUser, isSignedIn, getToken, authError, refreshUser: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
