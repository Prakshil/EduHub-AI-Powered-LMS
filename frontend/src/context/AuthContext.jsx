import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/react';
import api from '@/services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { isLoaded: clerkLoaded, isSignedIn, signOut, getToken } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const [user, setUser] = useState(null); // local DB user
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const fetchMe = useCallback(async () => {
    if (!isSignedIn) {
      setUser(null);
      setAuthError(null);
      setLoading(false);
      return;
    }
    try {
      setAuthError(null);
      const token = await getToken();
      const res = await api.get('/auth/me', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setUser(res.data?.data || null);
    } catch (err) {
      console.error('Failed to load local user profile:', err);
      // Don't guess role on failure (could downgrade admin/teacher).
      setUser(null);
      setAuthError(err?.response?.data?.message || 'Failed to load your profile. Please refresh or sign in again.');
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, getToken]);

  useEffect(() => {
    if (!clerkLoaded) return;
    setLoading(true);
    fetchMe();
  }, [clerkLoaded, isSignedIn, fetchMe]);

  const logout = async () => {
    setUser(null);
    await signOut({ redirectUrl: '/' });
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
