// DEPRECATED: This component has been replaced by BookingWizard.js inside UnifiedAppointments.js
// Keeping for reference until migration is confirmed complete
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  Calendar, 
  Clock, 
  User, 
  FileText,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Activity,
  X
} from 'lucide-react';
import appointmentService from '../../services/appointmentService';
import userService from '../../services/userService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import SymptomAnalyzer from '../../components/SymptomAnalyzer';

const BookAppointment = () => {
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  
  const [formData, setFormData] = useState({
    doctorId: '',
    date: '',
    time: '',
    type: 'consultation',
    priority: 'medium',
    symptoms: '',
    notes: '',
    duration: 30,
    symptomAnalysis: null,
    diagnosticReportId: null,
    urgency: 'routine',
    timeWindow: 'flexible'
  });
  const [showSymptomAnalyzer, setShowSymptomAnalyzer] = useState(false);

  const appointmentTypes = [
    { value: 'consultation', label: 'General Consultation', icon: User },
    { value: 'follow-up', label: 'Follow-up Visit', icon: Clock },
    { value: 'routine-checkup', label: 'Routine Check-up', icon: Activity },
    { value: 'diagnostic', label: 'Diagnostic Test', icon: FileText }
  ];

  const priorityLevels = [
    { value: 'low', label: 'Low', color: 'text-green-600' },
    { value: 'medium', label: 'Medium', color: 'text-yellow-600' },
    { value: 'high', label: 'High', color: 'text-orange-600' },
    { value: 'urgent', label: 'Urgent', color: 'text-red-600' }
  ];

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (formData.doctorId && formData.date) {
      checkAvailability();
    }
  }, [formData.doctorId, formData.date]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchDoctors = async () => {
    try {
      const response = await userService.getDoctors();
      setDoctors(response.users || []);
    } catch (err) {
      console.error('Failed to fetch doctors:', err);
      setError('Failed to load doctors. Please try again.');
    }
  };

  const checkAvailability = async () => {
    try {
      setLoadingSlots(true);
      setAvailableSlots([]);
      
      const response = await appointmentService.checkDoctorAvailability(
        formData.doctorId,
        formData.date
      );
      
      setAvailableSlots(response.availableSlots || []);
    } catch (err) {
      console.error('Failed to check availability:', err);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError(null);
  };

  const handleTimeSelect = (slot) => {
    setFormData({
      ...formData,
      time: new Date(slot.start).toTimeString().slice(0, 5)
    });
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        if (!formData.doctorId) {
          setError('Please select a doctor');
          return false;
        }
        break;
      case 2:
        if (!formData.urgency) {
          setError('Please select appointment urgency');
          return false;
        }
        if (!formData.date) {
          setError('Please select a date');
          return false;
        }
        if (!formData.timeWindow) {
          setError('Please select a preferred time window');
          return false;
        }
        // Time selection is optional - doctor will confirm within the window
        break;
      case 3:
        if (!formData.symptomAnalysis && (!formData.symptoms || formData.symptoms.length < 10)) {
          setError('Please complete symptom analysis or describe your symptoms (at least 10 characters)');
          return false;
        }
        break;
      default:
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
      setError(null);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
    setError(null);
  };

  const handleSymptomAnalysisComplete = (analysisData) => {
    if (!analysisData || !analysisData.symptoms) {
      setError('Failed to complete symptom analysis. Please try again or enter symptoms manually.');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      symptoms: analysisData.symptoms,
      symptomAnalysis: analysisData,
      diagnosticReportId: analysisData.diagnosticReportId
    }));
    setShowSymptomAnalyzer(false);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;

    try {
      setLoading(true);
      setError(null);

      // Combine date and time
      const appointmentDateTime = new Date(`${formData.date}T${formData.time}`);

      const appointmentData = {
        doctorId: formData.doctorId,
        date: appointmentDateTime.toISOString(),
        duration: formData.duration,
        type: formData.type,
        priority: formData.priority,
        symptoms: formData.symptoms,
        notes: formData.notes,
        urgency: formData.urgency,
        timeWindow: formData.timeWindow,
        diagnosticReportId: formData.diagnosticReportId
      };

      const response = await appointmentService.createAppointment(appointmentData);
      
      // Navigate to appointment details
      navigate(`/appointments/${response.appointment._id}`);
    } catch (err) {
      console.error('Failed to book appointment:', err);
      setError(err.message || 'Failed to book appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split('T')[0];
  };

  function renderStepContent() {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-lg font-semibold mb-4">Select a Doctor</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.length === 0 ? (
                <p className="text-gray-500 col-span-2">No doctors available</p>
              ) : (
                doctors.map((doctor) => (
                  <label
                    key={doctor._id}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      formData.doctorId === doctor._id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="doctorId"
                      value={doctor._id}
                      checked={formData.doctorId === doctor._id}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-gray-600" />
                      </div>
                      <div className="ml-3">
                        <p className="font-medium text-gray-900">Dr. {doctor.name}</p>
                        <p className="text-sm text-gray-500">{doctor.email}</p>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
            <div className="flex justify-between mt-8">
              <button
                onClick={() => navigate('/appointments')}
                className="btn btn-outline flex items-center gap-2"
              >
                <ChevronLeft className="h-5 w-5" />
                Cancel
              </button>
              <button
                onClick={handleNext}
                className="btn btn-primary flex items-center gap-2"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-lg font-semibold mb-4">Select Date & Time</h2>
            
            {/* Urgency Level */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Appointment Urgency
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { 
                    value: 'routine', 
                    label: 'Routine', 
                    description: 'Normal scheduling (1-4 weeks)',
                    color: 'text-green-600',
                    bgColor: 'bg-green-50 border-green-200'
                  },
                  { 
                    value: 'urgent', 
                    label: 'Urgent', 
                    description: 'Within 1-3 days',
                    color: 'text-orange-600',
                    bgColor: 'bg-orange-50 border-orange-200'
                  },
                  { 
                    value: 'emergency', 
                    label: 'Emergency', 
                    description: 'Same day appointment needed',
                    color: 'text-red-600',
                    bgColor: 'bg-red-50 border-red-200'
                  }
                ].map((urgency) => (
                  <label
                    key={urgency.value}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      formData.urgency === urgency.value
                        ? `${urgency.bgColor} border-opacity-70`
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="urgency"
                      value={urgency.value}
                      checked={formData.urgency === urgency.value}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <div className="text-center">
                      <h4 className={`font-semibold ${urgency.color}`}>{urgency.label}</h4>
                      <p className="text-sm text-gray-600 mt-1">{urgency.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Date Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Date
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                min={getTomorrowDate()}
                max={getMaxDate()}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Time Window Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Time Window
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { value: 'morning', label: 'Morning', time: '9:00 AM - 12:00 PM', icon: '🌅' },
                  { value: 'afternoon', label: 'Afternoon', time: '12:00 PM - 5:00 PM', icon: '☀️' },
                  { value: 'evening', label: 'Evening', time: '5:00 PM - 8:00 PM', icon: '🌆' },
                  { value: 'flexible', label: 'Flexible', time: 'Any available time', icon: '🕒' }
                ].map((window) => (
                  <label
                    key={window.value}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      formData.timeWindow === window.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="timeWindow"
                      value={window.value}
                      checked={formData.timeWindow === window.value}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{window.icon}</span>
                      <div>
                        <h4 className="font-medium text-gray-900">{window.label}</h4>
                        <p className="text-sm text-gray-600">{window.time}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Specific Time Selection (if date is selected) */}
            {formData.date && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Available Time Slots
                  <span className="text-sm text-gray-500 ml-2">
                    (Doctor will confirm final time within your preferred window)
                  </span>
                </label>
                {loadingSlots ? (
                  <div className="text-center py-4">
                    <LoadingSpinner />
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="text-center py-6 bg-gray-50 rounded-lg">
                    <Clock className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 mb-2">No slots available for this date</p>
                    <p className="text-sm text-gray-400">
                      Don't worry! Your doctor will contact you with alternative times within your preferred window.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {availableSlots.map((slot, index) => {
                      const slotTime = new Date(slot.start).toTimeString().slice(0, 5);
                      const isSelected = formData.time === slotTime;
                      
                      return (
                        <button
                          key={index}
                          onClick={() => handleTimeSelect(slot)}
                          className={`px-3 py-2 text-sm rounded-lg border transition-all ${
                            isSelected
                              ? 'bg-primary-600 text-white border-primary-600'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-500'
                          }`}
                        >
                          {new Date(slot.start).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            
            <div className="flex justify-between mt-8">
              <button
                onClick={handlePrevious}
                className="btn btn-outline flex items-center gap-2"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </button>
              <button
                onClick={handleNext}
                className="btn btn-primary flex items-center gap-2"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-lg font-semibold mb-4">Appointment Details</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {appointmentTypes.map((type) => {
                    const Icon = type.icon;
                    return (
                      <label
                        key={type.value}
                        className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${
                          formData.type === type.value
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <input
                          type="radio"
                          name="type"
                          value={type.value}
                          checked={formData.type === type.value}
                          onChange={handleInputChange}
                          className="sr-only"
                        />
                        <Icon className="h-5 w-5 mr-2 text-gray-600" />
                        <span className="text-sm">{type.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority Level
                </label>
                <div className="flex gap-2">
                  {priorityLevels.map((priority) => (
                    <label
                      key={priority.value}
                      className={`flex-1 text-center p-2 border rounded-lg cursor-pointer transition-all ${
                        formData.priority === priority.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="priority"
                        value={priority.value}
                        checked={formData.priority === priority.value}
                        onChange={handleInputChange}
                        className="sr-only"
                      />
                      <span className={`text-sm font-medium ${priority.color}`}>
                        {priority.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symptom Analysis *
                </label>
                {formData.symptomAnalysis ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-green-900">Symptoms Analyzed</h4>
                      <button
                        type="button"
                        onClick={() => setShowSymptomAnalyzer(true)}
                        className="text-green-600 hover:text-green-700 text-sm"
                      >
                        Edit Analysis
                      </button>
                    </div>
                    <p className="text-green-800 text-sm mb-2">{formData.symptoms}</p>
                    {formData.symptomAnalysis.analysis?.summary && (
                      <p className="text-green-700 text-sm">
                        <strong>AI Analysis:</strong> {formData.symptomAnalysis.analysis.summary}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                    <div className="text-center">
                      <Activity className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <h4 className="text-lg font-medium text-gray-900 mb-2">Analyze Your Symptoms</h4>
                      <p className="text-gray-600 mb-4">
                        Get AI-powered symptom analysis to help your doctor understand your condition better
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowSymptomAnalyzer(true)}
                        className="btn btn-primary"
                      >
                        Start Symptom Analysis
                      </button>
                    </div>
                    
                    <div className="mt-6 pt-6 border-t border-gray-300">
                      <h5 className="font-medium text-gray-900 mb-2">Or Enter Symptoms Manually</h5>
                      <textarea
                        name="symptoms"
                        value={formData.symptoms}
                        onChange={handleInputChange}
                        rows={3}
                        placeholder="Describe your symptoms in detail..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Any additional information you'd like to share..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex justify-between mt-8">
              <button
                onClick={handlePrevious}
                className="btn btn-outline flex items-center gap-2"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </button>
              <button
                onClick={handleNext}
                className="btn btn-primary flex items-center gap-2"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-lg font-semibold mb-4">Review & Confirm</h2>
            
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Doctor:</span>
                <span className="font-medium">
                  Dr. {doctors.find(d => d._id === formData.doctorId)?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Date:</span>
                <span className="font-medium">
                  {new Date(formData.date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Time:</span>
                <span className="font-medium">{formData.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-medium">
                  {appointmentTypes.find(t => t.value === formData.type)?.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Priority:</span>
                <span className={`font-medium ${
                  priorityLevels.find(p => p.value === formData.priority)?.color
                }`}>
                  {formData.priority}
                </span>
              </div>
              <div className="pt-2 border-t">
                <p className="text-gray-600 mb-1">Symptoms:</p>
                <p className="text-sm">{formData.symptoms}</p>
              </div>
              {formData.notes && (
                <div>
                  <p className="text-gray-600 mb-1">Additional Notes:</p>
                  <p className="text-sm">{formData.notes}</p>
                </div>
              )}
            </div>

            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Important:</strong> Please arrive 10 minutes before your scheduled appointment. 
                Bring any relevant medical records or test results.
              </p>
            </div>
            
            <div className="flex justify-between mt-8">
              <button
                onClick={handlePrevious}
                className="btn btn-outline flex items-center gap-2"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="btn btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    Booking...
                  </>
                ) : (
                  <>
                    <Calendar className="h-5 w-5" />
                    Confirm Booking
                  </>
                )}
              </button>
            </div>
          </motion.div>
        );

      default:
        return null;
    }
  }

  return (
    <>
      <motion.div
        className="max-w-4xl mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Book an Appointment</h1>
          <p className="text-gray-600">Schedule your consultation with our healthcare professionals</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3, 4].map((step) => (
            <div key={step} className="flex-1 flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                  currentStep >= step
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'border-gray-300 text-gray-500'
                }`}
              >
                {step}
              </div>
              {step < 4 && (
                <div
                  className={`flex-1 h-1 mx-2 transition-colors ${
                    currentStep > step ? 'bg-primary-600' : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 mr-2" />
            {error}
          </div>
        )}

        {/* Step Content */}
        <div className="card">
          {renderStepContent()}
        </div>
      </motion.div>

      {/* Symptom Analyzer Modal */}
      <AnimatePresence>
        {showSymptomAnalyzer && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Symptom Analysis</h2>
                  <button
                    onClick={() => setShowSymptomAnalyzer(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="h-5 w-5 text-gray-600" />
                  </button>
                </div>
                
                <SymptomAnalyzer
                  onAnalysisComplete={handleSymptomAnalysisComplete}
                  initialSymptoms={formData.symptoms}
                  appointmentMode={true}
                  doctorId={formData.doctorId}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default BookAppointment;