import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Mail, Lock, Shield, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';

const InviteUserModal = ({ isOpen, onClose, onInvite, organizationId }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm();
  
  const selectedRole = watch('role');

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      
      // Process permissions from checkboxes
      const selectedPermissions = [];
      if (data.permissions) {
        Object.keys(data.permissions).forEach(permission => {
          if (data.permissions[permission]) {
            selectedPermissions.push(permission);
          }
        });
      }
      
      const inviteData = {
        ...data,
        permissions: selectedPermissions.length > 0 ? selectedPermissions : getDefaultPermissions(data.role)
      };
      
      await onInvite(inviteData);
      reset();
      onClose();
    } catch (error) {
      console.error('Invite error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDefaultPermissions = (role) => {
    const permissionMap = {
      'admin': [
        'user_management', 'settings_management', 'patient_management',
        'appointment_management', 'ai_features', 'analytics_view'
      ],
      'doctor': [
        'patient_management', 'appointment_management', 'ai_features'
      ],
      'nurse': [
        'patient_management', 'appointment_management'
      ],
      'receptionist': [
        'appointment_management'
      ]
    };
    
    return permissionMap[role] || [];
  };

  const roleDescriptions = {
    admin: 'Full access to organization management, settings, and analytics',
    doctor: 'Access to patient management, appointments, and AI features',
    nurse: 'Access to patient management and appointments',
    receptionist: 'Access to appointment scheduling only'
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col my-4"
          >
            {/* Fixed Header */}
            <div className="p-6 border-b border-gray-200 flex-shrink-0">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-gray-900">Invite Team Member</h3>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Form Content */}
            <div className="flex-1 overflow-y-auto p-6">

            <form id="invite-user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Name Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    {...register('name', { 
                      required: 'Name is required',
                      minLength: { value: 2, message: 'Name must be at least 2 characters' }
                    })}
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Dr. John Doe"
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    {...register('email', { 
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address'
                      }
                    })}
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="john.doe@example.com"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              {/* Temporary Password Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Temporary Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="password"
                    {...register('temporaryPassword', { 
                      required: 'Temporary password is required',
                      minLength: { value: 6, message: 'Password must be at least 6 characters' }
                    })}
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="••••••••"
                  />
                </div>
                {errors.temporaryPassword && (
                  <p className="mt-1 text-sm text-red-600">{errors.temporaryPassword.message}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  User will be required to change this password on first login
                </p>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <select
                    {...register('role', { required: 'Role is required' })}
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a role</option>
                    <option value="admin">Organization Admin</option>
                    <option value="doctor">Doctor</option>
                    <option value="nurse">Nurse</option>
                    <option value="receptionist">Receptionist</option>
                  </select>
                </div>
                {errors.role && (
                  <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>
                )}
                {selectedRole && (
                  <p className="mt-2 text-sm text-gray-600">
                    {roleDescriptions[selectedRole]}
                  </p>
                )}
              </div>

              {/* Permissions Section */}
              {selectedRole && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Permissions
                  </label>
                  <div className="space-y-2">
                    {['user_management', 'billing_management', 'settings_management', 
                      'patient_management', 'appointment_management', 'ai_features', 'analytics_view'].map((permission) => (
                      <div key={permission} className="flex items-center">
                        <input
                          type="checkbox"
                          id={permission}
                          {...register(`permissions.${permission}`)}
                          defaultChecked={getDefaultPermissions(selectedRole).includes(permission)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor={permission} className="ml-2 block text-sm text-gray-700">
                          {permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Info Alert */}
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3 flex items-start">
                <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
                <div className="text-sm text-blue-700">
                  <p className="font-medium">Important:</p>
                  <ul className="mt-1 list-disc list-inside text-xs">
                    <li>The invited user will receive login credentials</li>
                    <li>They must change their password on first login</li>
                    <li>They will have immediate access to the system</li>
                  </ul>
                </div>
              </div>
            </form>
            </div>

            {/* Fixed Footer with Action Buttons */}
            <div className="p-6 border-t border-gray-200 flex-shrink-0">
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="invite-user-form"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Inviting...' : 'Send Invitation'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InviteUserModal;
