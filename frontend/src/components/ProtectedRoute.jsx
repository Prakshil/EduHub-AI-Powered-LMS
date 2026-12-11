import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const ProtectedRoute = ({ children, roles, allowIncomplete = false }) => {
  const { user, loading, isSignedIn, authError, refreshUser, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }

  // If signed in but local user not loaded yet, show loader / error
  if (!user) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          {authError ? (
            <>
              <p className="text-red-600 font-medium mb-2">Could not load your account</p>
              <p className="text-slate-500 text-sm mb-4">{authError}</p>
              <div className="flex gap-2 justify-center">
                <button onClick={() => refreshUser?.()} className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm hover:bg-slate-800">Retry</button>
                <button onClick={() => logout?.()} className="px-4 py-2 rounded-md border border-slate-300 text-slate-700 text-sm hover:bg-slate-100">Sign out</button>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin" />
              <p className="text-sm font-medium text-slate-500 mt-4">Setting up your account...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!allowIncomplete && user.profileCompleted === false && location.pathname !== '/complete-profile') {
    return <Navigate to="/complete-profile" replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    // Redirect to the correct dashboard for their role
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
};

export default ProtectedRoute;
