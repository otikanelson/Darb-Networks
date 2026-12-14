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
      // Send non-admins home, not to /dashboard: /dashboard sends admin accounts back to /admin,
      // so an account marked admin in the database but missing the Firebase admin flag
      // bounced between the two pages forever.
      return <Navigate to="/" replace />;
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