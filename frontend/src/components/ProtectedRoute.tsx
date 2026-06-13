import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';

interface ProtectedRouteProps {
  requiredRole?: UserRole | UserRole[];
  unauthorizedPath?: string;
  loginPath?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requiredRole,
  unauthorizedPath = '/unauthorized',
  loginPath = '/login',
}) => {
  const auth = useAuth();
  const location = useLocation();

  if (!auth.isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (requiredRole && !auth.hasRole(requiredRole)) {
    return <Navigate to={unauthorizedPath} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
