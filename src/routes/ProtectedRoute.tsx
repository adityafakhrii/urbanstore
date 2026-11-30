import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { user, loading, openLoginModal } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      openLoginModal(location.pathname + location.search);
    }
  }, [loading, user, openLoginModal, location.pathname, location.search]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-text-muted">
        Memeriksa sesi akun...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};
