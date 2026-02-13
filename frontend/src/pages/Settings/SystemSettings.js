import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, Shield, Globe, Mail, Phone, Database, 
  Save, ToggleLeft, ToggleRight, AlertCircle, 
  CheckCircle, Clock, DollarSign, Users, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const SystemSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('general');

  const [settings, setSettings] = useState({
    general: {
      siteName: 'MediIntel',
      tagline: 'AI-Powered Healthcare Platform',
      supportEmail: 'support@mediintel.com',
      supportPhone: '+91 1800 123 4567',
      maintenanceMode: false,
      allowPublicBooking: true,
      requireEmailVerification: true,
      sessionTimeout: 30
    },
    booking: {
      enableOnlineBooking: true,
      maxAdvanceBookingDays: 30,
      minAdvanceBookingHours: 2,
      allowCancellation: true,
      cancellationWindowHours: 24,
      requireOTPVerification: true,
      otpExpiryMinutes: 10,
      maxAttemptsPerDay: 5
    },
    ai: {
      enableSymptomAnalysis: true,
      enableImageAnalysis: false,
      enablePatientSummary: true,
      mockResponsesOnly: true,
      confidenceThreshold: 0.7,
      maxAnalysisPerDay: 100
    },
    communication: {
      emailProvider: 'smtp',
      smtpHost: 'smtp.gmail.com',
      smtpPort: 587,
      smtpUser: '',
      smtpSecure: true,
      smsProvider: 'twilio',
      twilioAccountSid: '',
      twilioAuthToken: '',
      twilioPhoneNumber: ''
    },
    payment: {
      enablePayments: false,
      paymentGateway: 'razorpay',
      razorpayKeyId: '',
      razorpayKeySecret: '',
      currency: 'INR',
      taxPercentage: 18
    },
    security: {
      enforcePasswordPolicy: true,
      minPasswordLength: 8,
      requireSpecialChar: true,
      requireNumber: true,
      passwordExpiryDays: 90,
      maxLoginAttempts: 5,
      lockoutDurationMinutes: 30,
      enable2FA: false
    }
  });

  useEffect(() => {
    loadSystemSettings();
  }, []);

  const loadSystemSettings = async () => {
    try {
      setIsLoading(true);
      // API call would go here
      // For now, using default values
    } catch (error) {
      toast.error('Failed to load system settings');
      console.error('Load settings error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      // API call would go here
      toast.success('System settings updated successfully');
    } catch (error) {
      toast.error('Failed to update system settings');
      console.error('Save settings error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const sections = [
    { id: 'general', name: 'General', icon: Settings },
    { id: 'booking', name: 'Booking', icon: FileText },
    { id: 'ai', name: 'AI Features', icon: Globe },
    { id: 'communication', name: 'Communication', icon: Mail },
    { id: 'payment', name: 'Payment', icon: DollarSign },
    { id: 'security', name: 'Security', icon: Shield }
  ];

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'general':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">General Settings</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Site Name</label>
                <input
                  type="text"
                  value={settings.general.siteName}
                  onChange={(e) => setSettings({
                    ...settings,
                    general: { ...settings.general, siteName: e.target.value }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Tagline</label>
                <input
                  type="text"
                  value={settings.general.tagline}
                  onChange={(e) => setSettings({
                    ...settings,
                    general: { ...settings.general, tagline: e.target.value }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Support Email</label>
                <input
                  type="email"
                  value={settings.general.supportEmail}
                  onChange={(e) => setSettings({
                    ...settings,
                    general: { ...settings.general, supportEmail: e.target.value }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Support Phone</label>
                <input
                  type="tel"
                  value={settings.general.supportPhone}
                  onChange={(e) => setSettings({
                    ...settings,
                    general: { ...settings.general, supportPhone: e.target.value }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Session Timeout (minutes)</label>
                <input
                  type="number"
                  value={settings.general.sessionTimeout}
                  onChange={(e) => setSettings({
                    ...settings,
                    general: { ...settings.general, sessionTimeout: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Maintenance Mode</h4>
                  <p className="text-sm text-gray-500">Disable all public access temporarily</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    general: { ...settings.general, maintenanceMode: !settings.general.maintenanceMode }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.general.maintenanceMode ? '#ef4444' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.general.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Allow Public Booking</h4>
                  <p className="text-sm text-gray-500">Enable appointment booking without login</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    general: { ...settings.general, allowPublicBooking: !settings.general.allowPublicBooking }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.general.allowPublicBooking ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.general.allowPublicBooking ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Require Email Verification</h4>
                  <p className="text-sm text-gray-500">Users must verify email before access</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    general: { ...settings.general, requireEmailVerification: !settings.general.requireEmailVerification }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.general.requireEmailVerification ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.general.requireEmailVerification ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        );

      case 'booking':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Booking Settings</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Max Advance Booking (days)</label>
                <input
                  type="number"
                  value={settings.booking.maxAdvanceBookingDays}
                  onChange={(e) => setSettings({
                    ...settings,
                    booking: { ...settings.booking, maxAdvanceBookingDays: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Min Advance Booking (hours)</label>
                <input
                  type="number"
                  value={settings.booking.minAdvanceBookingHours}
                  onChange={(e) => setSettings({
                    ...settings,
                    booking: { ...settings.booking, minAdvanceBookingHours: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Cancellation Window (hours)</label>
                <input
                  type="number"
                  value={settings.booking.cancellationWindowHours}
                  onChange={(e) => setSettings({
                    ...settings,
                    booking: { ...settings.booking, cancellationWindowHours: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">OTP Expiry (minutes)</label>
                <input
                  type="number"
                  value={settings.booking.otpExpiryMinutes}
                  onChange={(e) => setSettings({
                    ...settings,
                    booking: { ...settings.booking, otpExpiryMinutes: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Enable Online Booking</h4>
                  <p className="text-sm text-gray-500">Allow patients to book appointments online</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    booking: { ...settings.booking, enableOnlineBooking: !settings.booking.enableOnlineBooking }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.booking.enableOnlineBooking ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.booking.enableOnlineBooking ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Allow Cancellation</h4>
                  <p className="text-sm text-gray-500">Patients can cancel appointments</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    booking: { ...settings.booking, allowCancellation: !settings.booking.allowCancellation }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.booking.allowCancellation ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.booking.allowCancellation ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Require OTP Verification</h4>
                  <p className="text-sm text-gray-500">Verify bookings with OTP</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    booking: { ...settings.booking, requireOTPVerification: !settings.booking.requireOTPVerification }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.booking.requireOTPVerification ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.booking.requireOTPVerification ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">AI Features Settings</h3>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-yellow-400" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">Phase 1 Configuration</h3>
                  <p className="mt-1 text-sm text-yellow-700">
                    AI features are currently using mock responses. Real AI integration will be available in Phase 2.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Confidence Threshold</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={settings.ai.confidenceThreshold}
                  onChange={(e) => setSettings({
                    ...settings,
                    ai: { ...settings.ai, confidenceThreshold: parseFloat(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Max Analysis Per Day</label>
                <input
                  type="number"
                  value={settings.ai.maxAnalysisPerDay}
                  onChange={(e) => setSettings({
                    ...settings,
                    ai: { ...settings.ai, maxAnalysisPerDay: parseInt(e.target.value) }
                  })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Enable Symptom Analysis</h4>
                  <p className="text-sm text-gray-500">AI-powered symptom assessment</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    ai: { ...settings.ai, enableSymptomAnalysis: !settings.ai.enableSymptomAnalysis }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.ai.enableSymptomAnalysis ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.ai.enableSymptomAnalysis ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Enable Image Analysis</h4>
                  <p className="text-sm text-gray-500">Medical image interpretation (Phase 2)</p>
                </div>
                <button
                  disabled
                  className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 cursor-not-allowed"
                >
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Enable Patient Summary</h4>
                  <p className="text-sm text-gray-500">AI-generated patient history summaries</p>
                </div>
                <button
                  onClick={() => setSettings({
                    ...settings,
                    ai: { ...settings.ai, enablePatientSummary: !settings.ai.enablePatientSummary }
                  })}
                  className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  style={{ backgroundColor: settings.ai.enablePatientSummary ? '#10b981' : '#e5e7eb' }}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.ai.enablePatientSummary ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Mock Responses Only</h4>
                  <p className="text-sm text-gray-500">Use mock AI responses (Phase 1)</p>
                </div>
                <button
                  disabled
                  className="relative inline-flex h-6 w-11 items-center rounded-full bg-indigo-600 cursor-not-allowed"
                >
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="text-center py-8">
            <p className="text-gray-500">Select a section to view settings</p>
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
        <p className="mt-2 text-sm text-gray-600">
          Configure system-wide settings and features
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <div className="w-full md:w-64">
          <nav className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-150 ${
                  activeSection === section.id
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <section.icon className="w-5 h-5 mr-3" />
                {section.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="bg-white shadow rounded-lg p-6">
            {renderSectionContent()}
            
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => loadSystemSettings()}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Reset
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? <LoadingSpinner size="sm" color="text-white" /> : <Save className="w-4 h-4 mr-2" />}
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default SystemSettings;