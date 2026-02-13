import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';

// Import store actions
import { checkAuthStatus } from './store/slices/authSlice';
import authService from './services/authService';

// Import components
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Import pages
import Login from './pages/Auth/Login';
import DoctorRegistration from './pages/Auth/DoctorRegistration';
import EmailVerification from './pages/Auth/EmailVerification';
import ChangePassword from './pages/Auth/ChangePassword';
import DoctorDashboard from './pages/Dashboard/DoctorDashboard';
import AdminDashboard from './pages/Dashboard/AdminDashboard';
import OrganizationDashboard from './pages/Dashboard/OrganizationDashboard';
import Profile from './pages/Profile/Profile';
import UnifiedAppointments from './pages/Appointments/UnifiedAppointments';
import AppointmentDetails from './pages/Appointments/AppointmentDetails';
import PublicBooking from './pages/Booking/PublicBooking';
import DiagnosticReports from './pages/Diagnostics/DiagnosticReports';
import ReportDetails from './pages/Diagnostics/ReportDetails';
import Analytics from './pages/Analytics/Analytics';
import Settings from './pages/Settings/Settings';
import TeamManagement from './pages/Settings/TeamManagement';
import SystemSettings from './pages/Settings/SystemSettings';
import Pricing from './pages/Pricing/Pricing';
import HomePage from './pages/Home/HomePage';
import PatientRegistration from './pages/Reception/PatientRegistration';
import QueueDashboard from './pages/Queue/QueueDashboard';
import ReceptionistQueueManager from './pages/Queue/ReceptionistQueueManager';

import PatientHistory from './pages/Patients/PatientHistory';
import PatientsList from './pages/Patients/PatientsList';
import NotFound from './pages/NotFound';

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 }
};

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.3
};

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, isLoading } = useSelector((state) => state.auth);


  useEffect(() => {
    // Only check authentication status if there are tokens
    const checkAuthIfNeeded = () => {
      const savedTokens = authService.getTokens();
      if (savedTokens?.accessToken) {
        console.log('Found access token, checking auth status');
        dispatch(checkAuthStatus());
      } else {
        console.log('No access token found, skipping auth check');
      }
    };
    
    checkAuthIfNeeded();
    
    // Register callback to handle backend status changes  
    window.backendStatusCallback = (isOnline) => {
      if (isOnline) {
        console.log('Backend is back online');
      } else {
        console.log('Backend is offline');
      }
    };
    
    // Import the health check function
    const checkBackendStatus = async () => {
      const { checkBackendHealth } = await import('./services/api');
      const isHealthy = await checkBackendHealth();
      
      if (!isHealthy) {
        console.log('Initial health check failed');
      } else {
        console.log('Initial health check passed');
      }
    };
    
    checkBackendStatus();
    
    // Disabled periodic health check to avoid rate limiting
    // const healthCheckInterval = setInterval(checkBackendStatus, 30000);
    
    // Cleanup callback on unmount
    return () => {
      delete window.backendStatusCallback;
      // clearInterval(healthCheckInterval);
    };
  }, [dispatch]);

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Dashboard redirect logic based on user role
  const getDashboardRoute = () => {
    if (!user) return '/';
    
    // Check if user needs to change password first
    if (user.requirePasswordChange) {
      return '/change-password';
    }
    
    // Check if user is organization admin
    const isOrgAdmin = user.organizationInfo?.organizationRole === 'super_admin' || 
                      user.organizationInfo?.organizationRole === 'admin';
    
    switch (user.role) {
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
      case 'nurse':
      case 'receptionist':
        // Nurses and receptionists use doctor dashboard
        return '/doctor/dashboard';
      default:
        return '/';
    }
  };

  return (
    <div className="App">

      
      <AnimatePresence mode="wait">
        <Routes>
          {/* Public routes */}
          <Route 
            path="/" 
            element={
              isAuthenticated ? (
                <Navigate to={getDashboardRoute()} replace />
              ) : (
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <HomePage />
                </motion.div>
              )
            } 
          />
          
          <Route 
            path="/login" 
            element={
              isAuthenticated ? (
                <Navigate to={getDashboardRoute()} replace />
              ) : (
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <Login />
                </motion.div>
              )
            } 
          />
          
          <Route 
            path="/doctor/register" 
            element={
              isAuthenticated ? (
                <Navigate to={getDashboardRoute()} replace />
              ) : (
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <DoctorRegistration />
                </motion.div>
              )
            } 
          />
          
          <Route 
            path="/register" 
            element={
              isAuthenticated ? (
                <Navigate to={getDashboardRoute()} replace />
              ) : (
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <DoctorRegistration />
                </motion.div>
              )
            } 
          />

          <Route 
            path="/book-appointment" 
            element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <PublicBooking />
              </motion.div>
            } 
          />

          <Route 
            path="/verify-email" 
            element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <EmailVerification />
              </motion.div>
            } 
          />

          <Route 
            path="/change-password" 
            element={
              isAuthenticated ? (
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <ChangePassword />
                </motion.div>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />

          <Route 
            path="/pricing" 
            element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <Pricing />
              </motion.div>
            } 
          />

          <Route 
            path="/settings/billing" 
            element={
              isAuthenticated ? (
                <ProtectedRoute>
                  <Layout>
                    <motion.div
                      initial="initial"
                      animate="in"
                      exit="out"
                      variants={pageVariants}
                      transition={pageTransition}
                    >
                      <Pricing />
                    </motion.div>
                  </Layout>
                </ProtectedRoute>
              ) : (
                <Navigate to="/pricing" replace />
              )
            } 
          />

          {/* Protected routes with Layout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout>
                  <AnimatePresence mode="wait">
                    <Routes>
                      {/* Dashboard routes */}
                      <Route 
                        path="/doctor/dashboard" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "nurse", "receptionist"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <DoctorDashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/admin/dashboard" 
                        element={
                          <ProtectedRoute requiredRole="admin">
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <AdminDashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      <Route 
                        path="/organization/dashboard" 
                        element={
                          <ProtectedRoute requireOrgAdmin={true}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <OrganizationDashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Admin routes */}
                      <Route 
                        path="/admin/users" 
                        element={
                          <ProtectedRoute requiredRole="admin">
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <TeamManagement />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      <Route 
                        path="/admin/system" 
                        element={
                          <ProtectedRoute requiredRole="admin">
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <SystemSettings />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Queue Management route - unified */}
                      <Route 
                        path="/queue" 
                        element={
                          <ProtectedRoute requiredRole={["nurse", "receptionist", "staff", "admin", "doctor"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <QueueDashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Receptionist Queue Manager - Enhanced view for receptionists */}
                      <Route 
                        path="/receptionist/queue" 
                        element={
                          <ProtectedRoute requiredRole={["receptionist", "nurse", "admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <ReceptionistQueueManager />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Patients List route */}
                      <Route 
                        path="/patients" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "nurse", "receptionist", "staff", "organization_admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <PatientsList />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Patient Registration route */}
                      <Route 
                        path="/patient/register" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "nurse", "receptionist", "staff", "organization_admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <PatientRegistration />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Patient History route */}
                      <Route 
                        path="/patient/:patientId" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "nurse", "receptionist", "staff", "organization_admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <PatientHistory />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Profile routes */}
                      <Route 
                        path="/profile" 
                        element={
                          <motion.div
                            initial="initial"
                            animate="in"
                            exit="out"
                            variants={pageVariants}
                            transition={pageTransition}
                          >
                            <Profile />
                          </motion.div>
                        } 
                      />

                      {/* Appointment routes */}
                      <Route 
                        path="/appointments" 
                        element={
                          <motion.div
                            initial="initial"
                            animate="in"
                            exit="out"
                            variants={pageVariants}
                            transition={pageTransition}
                          >
                            <UnifiedAppointments />
                          </motion.div>
                        } 
                      />
                      
                      <Route 
                        path="/appointments/:id" 
                        element={
                          <motion.div
                            initial="initial"
                            animate="in"
                            exit="out"
                            variants={pageVariants}
                            transition={pageTransition}
                          >
                            <AppointmentDetails />
                          </motion.div>
                        } 
                      />

                      {/* Diagnostic routes */}
                      <Route 
                        path="/diagnostics/reports" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <DiagnosticReports />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/diagnostics/reports/:id" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <ReportDetails />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Analytics route */}
                      <Route 
                        path="/analytics" 
                        element={
                          <ProtectedRoute requiredRole={["doctor", "admin"]}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <Analytics />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Settings routes */}
                      <Route 
                        path="/settings" 
                        element={
                          <motion.div
                            initial="initial"
                            animate="in"
                            exit="out"
                            variants={pageVariants}
                            transition={pageTransition}
                          >
                            <Settings />
                          </motion.div>
                        } 
                      />

                      <Route 
                        path="/settings/team" 
                        element={
                          <ProtectedRoute requireOrgAdmin={true}>
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <TeamManagement />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      <Route 
                        path="/settings/system" 
                        element={
                          <ProtectedRoute requiredRole="admin">
                            <motion.div
                              initial="initial"
                              animate="in"
                              exit="out"
                              variants={pageVariants}
                              transition={pageTransition}
                            >
                              <SystemSettings />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />

                      {/* Catch-all route for 404 */}
                      <Route 
                        path="*" 
                        element={
                          <motion.div
                            initial="initial"
                            animate="in"
                            exit="out"
                            variants={pageVariants}
                            transition={pageTransition}
                          >
                            <NotFound />
                          </motion.div>
                        } 
                      />
                    </Routes>
                  </AnimatePresence>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AnimatePresence>
    </div>
  );
}

export default App;