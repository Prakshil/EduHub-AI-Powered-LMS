import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LoaderTwo } from '@/components/ui/loader';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading, isSignedIn, authError, refreshUser, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="scale-150"><LoaderTwo /></div>
          <p className="text-neutral-400 mt-4">Loading...</p>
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
      <div className="min-h-screen w-full bg-white flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          {authError ? (
            <>
              <p className="text-red-600 font-medium mb-2">Could not load your account</p>
              <p className="text-neutral-500 text-sm mb-4">{authError}</p>
              <div className="flex gap-2 justify-center">
                <button onClick={() => refreshUser?.()} className="px-4 py-2 rounded-lg bg-black text-white text-sm">Retry</button>
                <button onClick={() => logout?.()} className="px-4 py-2 rounded-lg border text-sm">Sign out</button>
              </div>
            </>
          ) : (
            <>
              <div className="scale-150"><LoaderTwo /></div>
              <p className="text-neutral-400 mt-4">Setting up your account...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    // Redirect to the correct dashboard for their role
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
};

export default ProtectedRoute;
