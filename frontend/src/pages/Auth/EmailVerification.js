import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Heart, Mail, AlertCircle, CheckCircle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

import { verifyEmail, sendVerificationCode, clearError } from '../../store/slices/authSlice';
import { selectAuthLoading, selectAuthError } from '../../store/slices/authSlice';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const EmailVerification = () => {
  const [resendCooldown, setResendCooldown] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isLoading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);

  // Get email from route state or ask user to provide it
  const emailFromState = location.state?.email;
  const [email, setEmail] = useState(emailFromState || '');

  const { 
    register, 
    handleSubmit,
    watch,
    formState: { errors } 
  } = useForm();

  const code = watch('code');

  React.useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  React.useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const onSubmit = async (data) => {
    if (!email) {
      toast.error('Email address is required');
      return;
    }

    try {
      const result = await dispatch(verifyEmail({ 
        email, 
        code: data.code 
      })).unwrap();
      
      toast.success('Email verified successfully!');
      
      // Redirect to login page
      navigate('/login', { 
        replace: true,
        state: { message: 'Email verified! Please log in to continue.' }
      });
    } catch (error) {
      toast.error(error || 'Verification failed');
    }
  };

  const handleResendCode = async () => {
    if (!email) {
      toast.error('Email address is required');
      return;
    }

    if (resendCooldown > 0) {
      return;
    }

    try {
      await dispatch(sendVerificationCode(email)).unwrap();
      toast.success('Verification code sent!');
      setResendCooldown(60); // 60 second cooldown
    } catch (error) {
      toast.error(error || 'Failed to send verification code');
    }
  };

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
        className="max-w-md w-full space-y-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center mb-6">
            <Heart className="h-12 w-12 text-primary-600 mr-2" />
            <span className="text-3xl font-bold text-gray-900">MediIntel</span>
          </Link>
          <div className="mb-4">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-primary-100 mb-4">
              <Mail className="h-8 w-8 text-primary-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900">
              Verify Your Email
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              We've sent a 6-digit verification code to
            </p>
            {email ? (
              <p className="font-medium text-primary-600">{email}</p>
            ) : (
              <div className="mt-4">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="auth-input"
                  required
                />
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        <motion.form
          className="auth-card space-y-6"
          onSubmit={handleSubmit(onSubmit)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="space-y-4">
            {/* Verification Code */}
            <div>
              <label htmlFor="code" className="form-label">
                Verification Code
              </label>
              <input
                {...register('code', {
                  required: 'Verification code is required',
                  pattern: {
                    value: /^\d{6}$/,
                    message: 'Code must be exactly 6 digits'
                  }
                })}
                type="text"
                maxLength="6"
                className={`auth-input text-center text-2xl font-mono tracking-widest ${errors.code ? 'error border-red-400 bg-red-50' : ''}`}
                placeholder="000000"
                autoComplete="one-time-code"
              />
              {errors.code && (
                <p className="form-error">{errors.code.message}</p>
              )}
            </div>
          </div>

          {/* Error message */}
          {error && (
            <motion.div
              className="alert-error flex items-center"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle className="h-5 w-5 mr-2" />
              {error}
            </motion.div>
          )}

          {/* Submit button */}
          <div>
            <button
              type="submit"
              disabled={isLoading || !code || code.length !== 6}
              className="auth-button disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" color="white" className="mr-2" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Verify Email
                </>
              )}
            </button>
          </div>

          {/* Resend code */}
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">
              Didn't receive the code?
            </p>
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resendCooldown > 0 || isLoading}
              className="text-primary-600 hover:text-primary-500 font-medium text-sm disabled:text-gray-400 disabled:cursor-not-allowed inline-flex items-center"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              {resendCooldown > 0 ? (
                `Resend in ${resendCooldown}s`
              ) : (
                'Resend Code'
              )}
            </button>
          </div>

          {/* Back to login */}
          <div className="text-center">
            <Link
              to="/login"
              className="text-sm text-gray-600 hover:text-gray-500"
            >
              ← Back to login
            </Link>
          </div>
        </motion.form>

        {/* Info box */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">Code expires in 10 minutes</p>
              <p>If you don't see the email, check your spam folder or request a new code.</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EmailVerification;
