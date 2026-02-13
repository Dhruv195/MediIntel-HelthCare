import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { Heart, CheckCircle, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

import { googleLogin } from '../../store/slices/authSlice';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const GoogleCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [status, setStatus] = React.useState('processing'); // processing, success, error

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check if this is an error callback
        const errorMessage = searchParams.get('message');
        if (errorMessage) {
          setStatus('error');
          toast.error('Google login failed: ' + errorMessage);
          setTimeout(() => navigate('/login'), 3000);
          return;
        }

        // Process successful callback
        const result = await dispatch(googleLogin(searchParams)).unwrap();
        
        if (result.user) {
          setStatus('success');
          toast.success('Google login successful!');
          
          // Redirect based on user role
          const dashboardRoute = getDashboardRoute(result.user.role);
          setTimeout(() => navigate(dashboardRoute, { replace: true }), 2000);
        }
      } catch (error) {
        setStatus('error');
        toast.error('Google login failed: ' + (error || 'Unknown error'));
        setTimeout(() => navigate('/login'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, dispatch, navigate]);

  const getDashboardRoute = (role) => {
    switch (role) {
      case 'admin':
        return '/admin/dashboard';
      case 'doctor':
        return '/doctor/dashboard';
      case 'patient':
        return '/patient/dashboard';
      default:
        return '/';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        className="max-w-md w-full space-y-8 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header */}
        <div className="text-center">
          <Heart className="h-12 w-12 text-primary-600 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">MediIntel</h1>
        </div>

        {/* Status Content */}
        <motion.div
          className="bg-white rounded-lg shadow-lg p-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {status === 'processing' && (
            <>
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                <LoadingSpinner size="lg" color="blue" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Processing Google Login
              </h2>
              <p className="text-gray-600">
                Please wait while we complete your authentication...
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Login Successful!
              </h2>
              <p className="text-gray-600">
                Redirecting you to your dashboard...
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Login Failed
              </h2>
              <p className="text-gray-600 mb-4">
                Something went wrong with Google authentication.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="btn-primary"
              >
                Back to Login
              </button>
            </>
          )}
        </motion.div>

        {status === 'processing' && (
          <p className="text-sm text-gray-500">
            This usually takes just a few seconds...
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default GoogleCallback;
