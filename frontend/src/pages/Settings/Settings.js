import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  User,
  Lock,
  Bell,
  Globe,
  CreditCard,
  Shield,
  Building,
  ChevronRight,
  Save,
  Check,
  Info,
  AlertCircle
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import authService from '../../services/authService';
import { updateProfile } from '../../store/slices/authSlice';

const Settings = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState(location.state?.activeTab || 'personal');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Tabs configuration
  const isOrgAdmin = user?.organizationInfo?.organizationRole === 'super_admin' || 
                    user?.organizationInfo?.organizationRole === 'admin';
  const isInOrganization = user?.organizationInfo?.type === 'organization';
  
  const tabs = [
    { id: 'personal', label: 'Personal Information', icon: User },
    { id: 'password', label: 'Password', icon: Lock },
    { 
      id: 'practice', 
      label: isOrgAdmin ? 'Practice Management' : (isInOrganization ? 'Consultation Settings' : 'Practice Settings'), 
      icon: Building, 
      doctorOnly: true 
    },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'preferences', label: 'Preferences', icon: Globe },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'security', label: 'Security', icon: Shield }
  ];

  // Filter tabs based on user role
  const availableTabs = tabs.filter(tab => 
    !tab.doctorOnly || (tab.doctorOnly && (user?.role === 'doctor' || user?.role === 'admin'))
  );

  // Personal Information Form
  const PersonalInformationForm = () => {
    const { register, handleSubmit, formState: { errors }, reset } = useForm({
      defaultValues: {
        name: user?.name || '',
        phone: user?.phone || '',
        age: user?.age || '',
        gender: user?.gender || '',
        address: user?.address || '',
        // Practice info for doctors
        clinicName: user?.practiceInfo?.clinicName || '',
        practiceAddress: user?.practiceInfo?.address?.street || '',
        practiceCity: user?.practiceInfo?.address?.city || '',
        practiceState: user?.practiceInfo?.address?.state || '',
        practicePincode: user?.practiceInfo?.address?.pincode || '',
        medicalLicenseNumber: user?.professionalInfo?.medicalLicenseNumber || '',
        primarySpecialization: user?.professionalInfo?.specializations?.primary || '',
        experience: user?.professionalInfo?.experience || ''
      }
    });

    useEffect(() => {
      // Fetch latest user data
      authService.getCurrentUser().then(response => {
        if (response.user) {
          reset({
            name: response.user.name || '',
            phone: response.user.phone || '',
            age: response.user.age || '',
            gender: response.user.gender || '',
            address: response.user.address || '',
            // Practice info for doctors
            clinicName: response.user.practiceInfo?.clinicName || '',
            practiceAddress: response.user.practiceInfo?.address?.street || '',
            practiceCity: response.user.practiceInfo?.address?.city || '',
            practiceState: response.user.practiceInfo?.address?.state || '',
            practicePincode: response.user.practiceInfo?.address?.pincode || '',
            medicalLicenseNumber: response.user.professionalInfo?.medicalLicenseNumber || '',
            primarySpecialization: response.user.professionalInfo?.specializations?.primary || '',
            experience: response.user.professionalInfo?.experience || ''
          });
        }
      });
    }, [reset]);

    const onSubmit = async (data) => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');
        
        const response = await authService.updateProfile(data);
        if (response.user) {
          dispatch(updateProfile(response.user));
          setSuccess('Personal information updated successfully!');
          toast.success('Profile updated successfully!');
        }
      } catch (err) {
        setError(err.message || 'Failed to update personal information');
        toast.error(err.message || 'Failed to update profile');
      } finally {
        setLoading(false);
      }
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              {...register('name', { required: 'Name is required' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              {...register('phone', {
                pattern: {
                  value: /^[6-9]\d{9}$/,
                  message: 'Invalid Indian mobile number'
                }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {errors.phone && (
              <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Age
            </label>
            <input
              type="number"
              {...register('age', {
                min: { value: 1, message: 'Age must be at least 1' },
                max: { value: 120, message: 'Age cannot exceed 120' }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {errors.age && (
              <p className="mt-1 text-sm text-red-600">{errors.age.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gender
            </label>
            <select
              {...register('gender')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select gender...</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Personal Address
            </label>
            <textarea
              {...register('address')}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Practice Information for Doctors */}
        {(user?.role === 'doctor' || user?.role === 'admin') && (
          <>
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Practice Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Clinic/Practice Name
                  </label>
                  <input
                    type="text"
                    {...register('clinicName')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Practice Address
                  </label>
                  <input
                    type="text"
                    {...register('practiceAddress')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    {...register('practiceCity')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State
                  </label>
                  <input
                    type="text"
                    {...register('practiceState')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pincode
                  </label>
                  <input
                    type="text"
                    {...register('practicePincode', {
                      pattern: {
                        value: /^[1-9][0-9]{5}$/,
                        message: 'Invalid pincode format'
                      }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {errors.practicePincode && (
                    <p className="mt-1 text-sm text-red-600">{errors.practicePincode.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Medical License Number
                  </label>
                  <input
                    type="text"
                    {...register('medicalLicenseNumber')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly={user?.organizationInfo?.type === 'organization'}
                  />
                  {user?.organizationInfo?.type === 'organization' && (
                    <p className="mt-1 text-xs text-gray-500">Contact your organization admin to update this field</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Primary Specialization
                  </label>
                  <input
                    type="text"
                    {...register('primarySpecialization')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    {...register('experience', {
                      min: { value: 0, message: 'Experience cannot be negative' },
                      max: { value: 60, message: 'Experience cannot exceed 60 years' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {errors.experience && (
                    <p className="mt-1 text-sm text-red-600">{errors.experience.message}</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    );
  };

  // Password Change Form
  const PasswordForm = () => {
    const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
    const newPassword = watch('newPassword');

    const onSubmit = async (data) => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');
        
        await authService.changePassword(data.currentPassword, data.newPassword);
        setSuccess('Password changed successfully! Redirecting to login...');
        toast.success('Password changed successfully! Please login with your new password.');
        reset();
        
        // Clear all tokens and redirect immediately
        authService.clearTokens();
        
        // Redirect to login after 1 second
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
      } catch (err) {
        const errorMessage = err.message || err.error || 'Failed to change password';
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-md">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Current Password
          </label>
          <input
            type="password"
            {...register('currentPassword', { required: 'Current password is required' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {errors.currentPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.currentPassword.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            New Password
          </label>
          <input
            type="password"
            {...register('newPassword', { 
              required: 'New password is required',
              minLength: { value: 6, message: 'Password must be at least 6 characters' }
            })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {errors.newPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.newPassword.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Confirm New Password
          </label>
          <input
            type="password"
            {...register('confirmPassword', { 
              required: 'Please confirm your password',
              validate: value => value === newPassword || 'Passwords do not match'
            })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Changing...' : 'Change Password'}
          </button>
        </div>
      </form>
    );
  };

  // Practice Settings (for doctors)
  const PracticeSettings = () => {
    const { register, handleSubmit, reset } = useForm();
    // const [practiceData, setPracticeData] = useState(null); // Future feature

    useEffect(() => {
      // Fetch practice settings
      authService.getCurrentUser().then(response => {
        if (response.user?.practiceInfo) {
          // setPracticeData(response.user.practiceInfo); // Future feature
          reset({
            slotDuration: response.user.practiceInfo.appointmentSettings?.slotDuration || 30,
            bufferTime: response.user.practiceInfo.appointmentSettings?.bufferTime || 5,
            advanceBookingDays: response.user.practiceInfo.appointmentSettings?.advanceBookingDays || 30,
            consultationFees: response.user.professionalInfo?.consultationFees?.inPerson || 500
          });
        }
      });
    }, [reset]);

    const onSubmit = async (data) => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');
        
        await authService.updatePracticeSettings(data);
        setSuccess('Practice settings saved successfully!');
        toast.success('Practice settings updated successfully!');
      } catch (err) {
        setError(err.message || 'Failed to update practice settings');
        toast.error(err.message || 'Failed to update practice settings');
      } finally {
        setLoading(false);
      }
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Appointment Slot Duration (minutes)
            </label>
            <select
              {...register('slotDuration')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buffer Time Between Appointments (minutes)
            </label>
            <select
              {...register('bufferTime')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="0">No buffer</option>
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Advance Booking Days
            </label>
            <input
              type="number"
              {...register('advanceBookingDays')}
              min="1"
              max="90"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Consultation Fee (₹)
            </label>
            <input
              type="number"
              {...register('consultationFees')}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <Info className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
            <p className="text-sm text-blue-800">
              These settings will apply to your online booking system. 
              Patients will see available slots based on these preferences.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    );
  };

  // Notification Settings
  const NotificationSettings = () => {
    const [settings, setSettings] = useState({
      emailNotifications: user?.basicSettings?.emailNotifications ?? true,
      smsNotifications: user?.basicSettings?.smsNotifications ?? true,
      appointmentReminders: true,
      marketingEmails: false,
      securityAlerts: true
    });

    const handleToggle = (key) => {
      setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const saveSettings = async () => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');
        
        await authService.updateNotificationSettings(settings);
        setSuccess('Notification preferences saved successfully!');
        toast.success('Notification settings updated successfully!');
      } catch (err) {
        setError(err.message || 'Failed to update notification settings');
        toast.error(err.message || 'Failed to update notification settings');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="space-y-4">
          {[
            { key: 'emailNotifications', label: 'Email Notifications', description: 'Receive updates and alerts via email' },
            { key: 'smsNotifications', label: 'SMS Notifications', description: 'Get important updates via SMS' },
            { key: 'appointmentReminders', label: 'Appointment Reminders', description: 'Receive reminders before appointments' },
            { key: 'marketingEmails', label: 'Marketing Emails', description: 'Receive promotional offers and newsletters' },
            { key: 'securityAlerts', label: 'Security Alerts', description: 'Get notified about account security events' }
          ].map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900">{label}</h4>
                <p className="text-sm text-gray-600">{description}</p>
              </div>
              <button
                onClick={() => handleToggle(key)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings[key] ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings[key] ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            onClick={saveSettings}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    );
  };

  // Preferences
  const PreferencesSettings = () => {
    const [preferences, setPreferences] = useState({
      language: user?.basicSettings?.language || 'en',
      timezone: user?.basicSettings?.timezone || 'Asia/Kolkata',
      dateFormat: user?.basicSettings?.dateFormat || 'DD/MM/YYYY',
      timeFormat: user?.basicSettings?.timeFormat || '12'
    });

    const handleChange = (key, value) => {
      setPreferences(prev => ({ ...prev, [key]: value }));
    };

    const savePreferences = async () => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');
        
        await authService.updatePreferences(preferences);
        setSuccess('Preferences saved successfully!');
        toast.success('Preferences updated successfully!');
      } catch (err) {
        setError(err.message || 'Failed to update preferences');
        toast.error(err.message || 'Failed to update preferences');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Language
            </label>
            <select
              value={preferences.language}
              onChange={(e) => handleChange('language', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="ta">Tamil</option>
              <option value="te">Telugu</option>
              <option value="bn">Bengali</option>
              <option value="gu">Gujarati</option>
              <option value="mr">Marathi</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Timezone
            </label>
            <select
              value={preferences.timezone}
              onChange={(e) => handleChange('timezone', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="Asia/Kolkata">India Standard Time</option>
              <option value="Asia/Dubai">Dubai Time</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="Europe/London">London Time</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Format
            </label>
            <select
              value={preferences.dateFormat}
              onChange={(e) => handleChange('dateFormat', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Time Format
            </label>
            <select
              value={preferences.timeFormat}
              onChange={(e) => handleChange('timeFormat', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="12">12 Hour (AM/PM)</option>
              <option value="24">24 Hour</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={savePreferences}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    );
  };

  // Security Tab with Login History
  const SecurityTab = () => {
    const [loginHistory, setLoginHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    useEffect(() => {
      fetchLoginHistory();
    }, []);

    const fetchLoginHistory = async () => {
      try {
        setLoadingHistory(true);
        const response = await authService.getLoginHistory();
        setLoginHistory(response.loginHistory || []);
      } catch (err) {
        console.error('Failed to fetch login history:', err);
        toast.error('Failed to load login history');
      } finally {
        setLoadingHistory(false);
      }
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    return (
      <div className="space-y-8">
        {/* Two-Factor Authentication */}
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
          <p className="text-gray-600 mb-4">Add an extra layer of security to your account</p>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Enable 2FA
          </button>
        </div>

        {/* Login History */}
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-medium text-gray-900">Recent Login Activity</h3>
            <button
              onClick={fetchLoginHistory}
              disabled={loadingHistory}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {loadingHistory ? 'Loading...' : 'Refresh'}
            </button>
          </div>
          
          {loadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : loginHistory.length > 0 ? (
            <div className="space-y-4">
              {loginHistory.map((entry, index) => (
                <div key={index} className="bg-white rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${entry.success ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {entry.success ? 'Successful Login' : 'Failed Login'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {formatDate(entry.loginTime)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {entry.device} • {entry.location}
                      </p>
                      <p className="text-xs text-gray-500">
                        IP: {entry.ipAddress || 'Unknown'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No login history available</p>
            </div>
          )}
        </div>

        {/* Security Recommendations */}
        <div className="bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-4">Security Recommendations</h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <Check className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
              <span>Use a strong, unique password for your account</span>
            </li>
            <li className="flex items-start">
              <Check className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
              <span>Enable two-factor authentication for enhanced security</span>
            </li>
            <li className="flex items-start">
              <Check className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
              <span>Regularly review your login activity</span>
            </li>
            <li className="flex items-start">
              <Check className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
              <span>Log out from public or shared devices</span>
            </li>
          </ul>
        </div>
      </div>
    );
  };

  // Render content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'personal':
        return <PersonalInformationForm />;
      case 'password':
        return <PasswordForm />;
      case 'practice':
        return <PracticeSettings />;
      case 'notifications':
        return <NotificationSettings />;
      case 'preferences':
        return <PreferencesSettings />;
      case 'billing':
        return (
          <div className="text-center py-12">
            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Billing & Subscription</h3>
            <p className="text-gray-600">Manage your subscription and payment methods</p>
            <Link 
              to="/pricing" 
              className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              View Plans
            </Link>
          </div>
        );
      case 'security':
        return <SecurityTab />;
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-2">Manage your account settings and preferences</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="grid grid-cols-12 min-h-[600px]">
          {/* Sidebar */}
          <div className="col-span-12 lg:col-span-3 border-r border-gray-200 bg-gray-50">
            <nav className="p-6 space-y-2">
              {availableTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center">
                      <Icon className="h-5 w-5 mr-3" />
                      {tab.label}
                    </div>
                    {activeTab === tab.id && (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="col-span-12 lg:col-span-9 p-8">
            {/* Success/Error Messages */}
            {success && (
              <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center">
                <Check className="h-5 w-5 mr-2" />
                {success}
              </div>
            )}

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                <AlertCircle className="h-5 w-5 mr-2" />
                {error}
              </div>
            )}

            {/* Tab Content */}
            <div className="w-full">
              {renderContent()}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Settings;