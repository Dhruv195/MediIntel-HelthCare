import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated, selectUser } from '../store/slices/authSlice';

const ProtectedRoute = ({ children, requiredRole = null, requireOrgAdmin = false }) => {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectUser);
  const location = useLocation();

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user is not verified, redirect to verification page
  if (user && !user.verified) {
    return <Navigate to="/verify-email" state={{ email: user.email }} replace />;
  }

  // If user needs to change password, redirect to change password page
  if (user && user.requirePasswordChange && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  // Check if user is organization admin
  const isOrgAdmin = user?.organizationInfo?.organizationRole === 'super_admin' || 
                    user?.organizationInfo?.organizationRole === 'admin';

  // If organization admin access required and user is not org admin, deny access
  if (requireOrgAdmin && !isOrgAdmin && user?.role !== 'admin') {
    return <Navigate to={getDashboardRoute(user?.role, user)} replace />;
  }

  // If specific role required and user doesn't have it, show access denied
  if (requiredRole) {
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    
    // Check for direct role match
    let userHasAccess = allowedRoles.includes(user?.role);
    
    // Check for organization_admin special case
    if (!userHasAccess && allowedRoles.includes('organization_admin') && isOrgAdmin) {
      userHasAccess = true;
    }
    
    // Admin role has access to everything except specific org admin only routes
    if (!userHasAccess && user?.role === 'admin') {
      userHasAccess = true;
    }

    if (!userHasAccess) {
      return <Navigate to={getDashboardRoute(user?.role, user)} replace />;
    }
  }

  return children;
};

// Helper function to get dashboard route based on role
const getDashboardRoute = (role, user) => {
  if (!user) return '/';
  
  // Check if user is organization admin
  const isOrgAdmin = user.organizationInfo?.organizationRole === 'super_admin' || 
                    user.organizationInfo?.organizationRole === 'admin';
  
  switch (role) {
    case 'admin':
      // If admin is organization admin, show organization dashboard
      if (isOrgAdmin && user.organizationInfo?.type === 'organization') {
        return '/organization/dashboard';
      }
      return '/admin/dashboard';
    case 'doctor':
      // If doctor is organization admin, show organization dashboard
      if (isOrgAdmin && user.organizationInfo?.type === 'organization') {
        return '/organization/dashboard';
      }
      return '/doctor/dashboard';
    case 'patient':
      return '/patient/dashboard';
    default:
      return '/';
  }
};

export default ProtectedRoute;