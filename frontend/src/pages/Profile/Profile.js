import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  User,
  Edit2,
  Save,
  X,
  Camera,
  Shield,
  AlertCircle,
  CheckCircle,
  Building,
  Heart,
  Phone,
  Mail
} from 'lucide-react';
import { updateProfile } from '../../store/slices/authSlice';
import authService from '../../services/authService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const Profile = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isLoading } = useSelector((state) => state.auth);
  const [editMode, setEditMode] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [profileData, setProfileData] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty }
  } = useForm();

  // Fetch complete profile data on mount
  useEffect(() => {
    fetchProfileData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfileData = async () => {
    try {
      const response = await authService.getCurrentUser();
      if (response.user) {
        setProfileData(response.user);
        reset({
          name: response.user.name || '',
          email: response.user.email || '',
          phone: response.user.phone || '',
          age: response.user.age || '',
          gender: response.user.gender || '',
          address: response.user.address || '',
          emergencyContact: response.user.emergencyContact || '',
          medicalHistory: response.user.medicalHistory?.join(', ') || ''
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load profile data');
    }
  };

  const onSubmit = async (data) => {
    try {
      setError(null);
      
      // Convert medical history back to array
      const profileUpdateData = {
        ...data,
        medicalHistory: data.medicalHistory 
          ? data.medicalHistory.split(',').map(item => item.trim()).filter(Boolean)
          : []
      };

      const response = await authService.updateProfile(profileUpdateData);
      
      if (response.user) {
        setProfileData(response.user);
        dispatch(updateProfile(response.user));
        setSuccess(true);
        setEditMode(false);
        toast.success('Profile updated successfully!');
        
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      setError(err.message || 'Failed to update profile');
      toast.error(err.message || 'Failed to update profile');
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, JPG, or PNG)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      
      const response = await authService.uploadProfileImage(file);
      
      if (response.profileImage) {
        // Refresh profile data
        await fetchProfileData();
        toast.success('Profile image updated successfully!');
      }
      
    } catch (err) {
      setError(err.message || 'Failed to upload image');
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = () => {
    navigate('/settings', { state: { activeTab: 'password' } });
  };

  const handle2FASetup = () => {
    navigate('/settings', { state: { activeTab: 'security' } });
  };

  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say' }
  ];

  if (isLoading || !profileData) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Management</h1>
            <p className="text-gray-600 mt-1">Manage your personal information and preferences</p>
          </div>
          {!editMode ? (
            <button
              onClick={() => setEditMode(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Edit2 className="h-4 w-4" />
              Edit Profile
            </button>
          ) : (
            <button
              onClick={() => {
                setEditMode(false);
                setError(null);
                fetchProfileData(); // Reset form with current data
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors flex items-center gap-2"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          )}
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center mb-4">
            <CheckCircle className="h-5 w-5 mr-2" />
            Profile updated successfully!
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center mb-4">
            <AlertCircle className="h-5 w-5 mr-2" />
            {error}
          </div>
        )}

        {/* Profile Picture and Basic Info */}
        <div className="flex items-start space-x-6 mb-8">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
              {profileData.profileImage ? (
                <img
                  src={profileData.profileImage}
                  alt={profileData.name}
                  className="h-full w-full object-cover"
                />
              ) : user?.role === 'doctor' ? (
                <Heart className="h-12 w-12" />
              ) : (
                <User className="h-12 w-12" />
              )}
            </div>
            {editMode && (
              <label className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-2 cursor-pointer hover:bg-blue-700 transition-colors">
                <Camera className="h-4 w-4 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            )}
            {uploading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                <LoadingSpinner className="h-6 w-6 text-white" />
              </div>
            )}
          </div>
          
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">{profileData.name || 'User'}</h2>
            <p className="text-gray-600 flex items-center mt-1">
              <Mail className="h-4 w-4 mr-2" />
              {profileData.email}
            </p>
            {profileData.phone && (
              <p className="text-gray-600 flex items-center mt-1">
                <Phone className="h-4 w-4 mr-2" />
                {profileData.phone}
              </p>
            )}
            <div className="flex items-center mt-2 space-x-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                user?.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                user?.role === 'doctor' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
                {user?.role === 'admin' && <Shield className="h-3 w-3 mr-1" />}
                {user?.role === 'doctor' && <Heart className="h-3 w-3 mr-1" />}
                {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
              </span>
              
              {profileData.organizationInfo?.type === 'organization' && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  <Building className="h-3 w-3 mr-1" />
                  Organization Member
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Professional Info (for doctors) */}
        {user?.role === 'doctor' && profileData.professionalInfo && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Professional Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {profileData.professionalInfo.medicalLicenseNumber && (
                <div>
                  <p className="text-gray-500">License Number</p>
                  <p className="font-medium text-gray-900">{profileData.professionalInfo.medicalLicenseNumber}</p>
                </div>
              )}
              {profileData.professionalInfo.specializations?.primary && (
                <div>
                  <p className="text-gray-500">Specialization</p>
                  <p className="font-medium text-gray-900">{profileData.professionalInfo.specializations.primary}</p>
                </div>
              )}
              {profileData.professionalInfo.experience !== undefined && (
                <div>
                  <p className="text-gray-500">Experience</p>
                  <p className="font-medium text-gray-900">{profileData.professionalInfo.experience} years</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  {...register('name', { required: 'Name is required' })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                />
                {errors.name && (
                  <p className="text-red-600 text-sm mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' }
                  })}
                  disabled={true} // Email cannot be changed
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                />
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
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                />
                {errors.phone && (
                  <p className="text-red-600 text-sm mt-1">{errors.phone.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Age
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    {...register('age', {
                      min: { value: 1, message: 'Age must be at least 1' },
                      max: { value: 120, message: 'Age cannot exceed 120' }
                    })}
                    disabled={!editMode}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                  />
                  {errors.age && (
                    <p className="text-red-600 text-sm mt-1">{errors.age.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    {...register('gender')}
                    disabled={!editMode}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                  >
                    <option value="">Select gender...</option>
                    {genderOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Contact & Additional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Contact Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address
                </label>
                <textarea
                  {...register('address')}
                  disabled={!editMode}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Emergency Contact
                </label>
                <input
                  type="text"
                  {...register('emergencyContact')}
                  disabled={!editMode}
                  placeholder="Name and phone number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                />
              </div>

              {user?.role === 'patient' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Medical History
                  </label>
                  <textarea
                    {...register('medicalHistory')}
                    disabled={!editMode}
                    rows={4}
                    placeholder="Enter medical conditions, allergies, etc. (comma-separated)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Separate multiple conditions with commas
                  </p>
                </div>
              )}
            </div>
          </div>

          {editMode && (
            <div className="flex justify-end pt-4 border-t">
              <button
                type="submit"
                disabled={!isDirty || isLoading}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-4 w-4" />
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Account Settings */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">Change Password</h4>
              <p className="text-sm text-gray-600">Update your account password</p>
            </div>
            <button 
              onClick={handlePasswordChange}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
            >
              Change Password
            </button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">Two-Factor Authentication</h4>
              <p className="text-sm text-gray-600">Add an extra layer of security to your account</p>
            </div>
            <button 
              onClick={handle2FASetup}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
            >
              Enable 2FA
            </button>
          </div>
        </div>
      </div>

      {/* Additional Information (for doctors) */}
      {user?.role === 'doctor' && profileData.practiceInfo && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Practice Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profileData.practiceInfo.clinicName && (
              <div>
                <p className="text-sm text-gray-500">Clinic Name</p>
                <p className="font-medium text-gray-900">{profileData.practiceInfo.clinicName}</p>
              </div>
            )}
            {profileData.practiceInfo.address && (
              <div>
                <p className="text-sm text-gray-500">Clinic Address</p>
                <p className="font-medium text-gray-900">
                  {profileData.practiceInfo.address.street}, {profileData.practiceInfo.address.city}, 
                  {profileData.practiceInfo.address.state} - {profileData.practiceInfo.address.pincode}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Profile;