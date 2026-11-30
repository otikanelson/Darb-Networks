// src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requireAuth = true, requireAdmin = false }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // For admin routes, check admin role
  if (requireAdmin) {
    if (!isAuthenticated()) {
      localStorage.setItem('redirectPath', location.pathname);
      return <Navigate to="/login" />;
    }
    
    // Check if user has admin role (from Firebase claim and MySQL userType)
    if (!user?.isAdmin) {
      console.log('⛔ Non-admin user attempting to access /admin');
      return <Navigate to="/dashboard" />;
    }
    
    return children;
  }

  // Special case for dashboard - always allow access
  if (location.pathname === '/dashboard') {
    return children;
  }

  // For protected routes, redirect to login if not authenticated
  if (requireAuth && !isAuthenticated()) {
    // Save the attempted path to redirect back after login
    localStorage.setItem('redirectPath', location.pathname);
    return <Navigate to="/login" />;
  }

  return children;
};

export default ProtectedRoute;