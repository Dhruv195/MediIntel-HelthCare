import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, User, Stethoscope, Calendar, FileText, Shield, 
  ChevronRight, ChevronLeft, Check, AlertCircle, Clock,
  MapPin, Star, Upload, X, Phone, Mail, Info,
  CreditCard, Activity, Brain, Eye, Baby, Bone,
  HeartHandshake, Users, Loader
} from 'lucide-react';
import toast from 'react-hot-toast';
import appointmentService from '../../services/appointmentService';
import aiService from '../../services/aiService';

const PublicBooking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  // Form data state
  const [formData, setFormData] = useState({
    // Step 1: Patient Information
    patientInfo: {
      firstName: '',
      lastName: '',
      age: '',
      gender: '',
      phone: '',
      email: '',
      emergencyContact: {
        name: '',
        phone: '',
        relation: ''
      }
    },
    // Step 2: Symptoms
    symptoms: {
      description: '',
      severity: 5,
      duration: '',
      categories: [],
      currentMedications: '',
      allergies: [],
      chronicConditions: []
    },
    // Step 3: Doctor Selection
    doctorSelection: {
      selectedDoctorId: null,
      selectedDoctor: null,
      searchFilters: {
        specialty: searchParams.get('specialty') || '',
        city: '',
        maxDistance: 10,
        minRating: 0
      }
    },
    // Step 4: Scheduling
    scheduling: {
      preferredDate: '',
      timeWindow: '',
      appointmentType: 'in_person',
      selectedSlot: null
    },
    // Step 5: Review & Documents
    review: {
      documents: [],
      notes: '',
      agreedToTerms: false
    }
  });

  const steps = [
    { number: 1, title: 'Patient Info', icon: User },
    { number: 2, title: 'Symptoms', icon: Activity },
    { number: 3, title: 'Choose Doctor', icon: Stethoscope },
    { number: 4, title: 'Schedule', icon: Calendar },
    { number: 5, title: 'Review', icon: FileText },
    { number: 6, title: 'Confirm', icon: Shield }
  ];

  // Symptom categories
  const symptomCategories = [
    { id: 'general', name: 'General', icon: HeartHandshake },
    { id: 'respiratory', name: 'Respiratory', icon: Activity },
    { id: 'cardiovascular', name: 'Heart', icon: Heart },
    { id: 'neurological', name: 'Neurological', icon: Brain },
    { id: 'sensory', name: 'ENT/Eye', icon: Eye },
    { id: 'gastrointestinal', name: 'Digestive', icon: Activity },
    { id: 'musculoskeletal', name: 'Bones/Joints', icon: Bone },
    { id: 'dermatological', name: 'Skin', icon: Activity },
    { id: 'pediatric', name: 'Pediatric', icon: Baby }
  ];

  const durationOptions = [
    { value: 'less_than_1_hour', label: 'Less than 1 hour' },
    { value: '1_to_6_hours', label: '1 to 6 hours' },
    { value: '6_to_24_hours', label: '6 to 24 hours' },
    { value: '1_to_3_days', label: '1 to 3 days' },
    { value: '4_to_7_days', label: '4 to 7 days' },
    { value: '1_to_4_weeks', label: '1 to 4 weeks' },
    { value: '1_to_6_months', label: '1 to 6 months' },
    { value: 'more_than_6_months', label: 'More than 6 months' }
  ];

  // Initialize session
  useEffect(() => {
    const initSession = async () => {
      try {
        const response = await appointmentService.createBookingSession();
        setSessionId(response.sessionId);
      } catch (error) {
        console.error('Failed to create booking session:', error);
      }
    };
    initSession();
  }, []);

  // Save progress on each step change
  useEffect(() => {
    if (sessionId && currentStep > 1) {
      saveProgress();
    }
  }, [currentStep]);

  const saveProgress = async () => {
    try {
      await appointmentService.updateBookingSession(sessionId, {
        currentStep,
        data: formData
      });
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  const updateFormData = (section, data) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        ...data
      }
    }));
  };

  const nextStep = () => {
    if (validateCurrentStep()) {
      if (currentStep === 2) {
        // After symptoms, analyze and fetch doctors
        analyzeSymptoms();
      } else if (currentStep === 3 && formData.doctorSelection.selectedDoctorId) {
        // After doctor selection, fetch available slots
        fetchAvailableSlots();
      } else if (currentStep === 5) {
        // Send OTP before final step
        sendOTP();
      }
      setCurrentStep(prev => Math.min(prev + 1, 6));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        const { firstName, age, phone, email } = formData.patientInfo;
        if (!firstName || !age || !phone || !email) {
          toast.error('Please fill all required fields');
          return false;
        }
        if (!/^[6-9]\d{9}$/.test(phone)) {
          toast.error('Please enter a valid mobile number');
          return false;
        }
        if (!/^\S+@\S+$/i.test(email)) {
          toast.error('Please enter a valid email address');
          return false;
        }
        return true;

      case 2:
        const { description, duration } = formData.symptoms;
        if (!description || description.length < 10) {
          toast.error('Please describe your symptoms in detail (at least 10 characters)');
          return false;
        }
        if (!duration) {
          toast.error('Please select symptom duration');
          return false;
        }
        return true;

      case 3:
        if (!formData.doctorSelection.selectedDoctorId) {
          toast.error('Please select a doctor');
          return false;
        }
        return true;

      case 4:
        const { preferredDate, selectedSlot } = formData.scheduling;
        if (!preferredDate || !selectedSlot) {
          toast.error('Please select a date and time slot');
          return false;
        }
        return true;

      case 5:
        if (!formData.review.agreedToTerms) {
          toast.error('Please agree to terms and conditions');
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const analyzeSymptoms = async () => {
    setIsLoading(true);
    try {
      // Call AI service to analyze symptoms
      const analysis = await aiService.analyzeSymptoms({
        symptoms: formData.symptoms.description,
        severity: formData.symptoms.severity,
        duration: formData.symptoms.duration,
        age: formData.patientInfo.age,
        gender: formData.patientInfo.gender
      });

      // Update specialty filter based on AI recommendation
      if (analysis.recommendedSpecialty) {
        updateFormData('doctorSelection', {
          searchFilters: {
            ...formData.doctorSelection.searchFilters,
            specialty: analysis.recommendedSpecialty
          }
        });
      }

      // Fetch doctors based on analysis
      await fetchDoctors(analysis.recommendedSpecialty);
    } catch (error) {
      console.error('Symptom analysis failed:', error);
      // Fallback to fetching all doctors
      await fetchDoctors();
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDoctors = async (specialty = '') => {
    try {
      const response = await appointmentService.searchDoctors({
        specialty,
        city: formData.doctorSelection.searchFilters.city,
        available: true
      });
      setDoctors(response.doctors || []);
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
      toast.error('Failed to load doctors. Please try again.');
    }
  };

  const fetchAvailableSlots = async () => {
    setIsLoading(true);
    try {
      const doctorId = formData.doctorSelection.selectedDoctorId;
      const date = formData.scheduling.preferredDate || new Date().toISOString().split('T')[0];
      
      const response = await appointmentService.getDoctorAvailability(doctorId, date);
      setAvailableSlots(response.slots || []);
    } catch (error) {
      console.error('Failed to fetch slots:', error);
      toast.error('Failed to load available slots');
    } finally {
      setIsLoading(false);
    }
  };

  const sendOTP = async () => {
    setIsLoading(true);
    try {
      await appointmentService.sendBookingOTP({
        sessionId,
        email: formData.patientInfo.email,
        phone: formData.patientInfo.phone
      });
      setOtpSent(true);
      toast.success('OTP sent to your email and phone');
    } catch (error) {
      console.error('Failed to send OTP:', error);
      toast.error('Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOTPAndBook = async () => {
    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      toast.error('Please enter complete OTP');
      return;
    }

    setIsLoading(true);
    try {
      const response = await appointmentService.confirmBooking({
        sessionId,
        otp: otpValue,
        bookingData: formData
      });

      if (response.success) {
        toast.success('Appointment booked successfully!');
        navigate(`/booking-success/${response.appointmentId}`);
      }
    } catch (error) {
      console.error('Booking failed:', error);
      toast.error(error.message || 'Failed to book appointment');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Auto-focus next input
      if (value && index < 5) {
        document.getElementById(`otp-${index + 1}`)?.focus();
      }
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name} - Invalid file type`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name} - File size exceeds 10MB`);
        return false;
      }
      return true;
    });

    updateFormData('review', {
      documents: [...formData.review.documents, ...validFiles]
    });
  };

  const removeDocument = (index) => {
    const newDocs = formData.review.documents.filter((_, i) => i !== index);
    updateFormData('review', { documents: newDocs });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center">
                <Heart className="h-8 w-8 text-blue-600 mr-2" />
                <span className="text-2xl font-bold text-gray-900">MediIntel</span>
              </Link>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 mr-2">Need help?</span>
              <a href="tel:18001234567" className="text-blue-600 hover:text-blue-700 font-medium">
                1800-123-4567
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.number}>
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold mb-2 ${
                        currentStep >= step.number
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {currentStep > step.number ? (
                        <Check className="h-6 w-6" />
                      ) : (
                        <Icon className="h-6 w-6" />
                      )}
                    </div>
                    <span className={`text-xs text-center ${
                      currentStep >= step.number ? 'text-gray-900 font-medium' : 'text-gray-500'
                    }`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-1 mx-2 ${
                      currentStep > step.number ? 'bg-blue-600' : 'bg-gray-200'
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Patient Information */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Patient Information
              </h2>

              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.patientInfo.firstName}
                      onChange={(e) => updateFormData('patientInfo', { firstName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="John"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={formData.patientInfo.lastName}
                      onChange={(e) => updateFormData('patientInfo', { lastName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Age *
                    </label>
                    <input
                      type="number"
                      value={formData.patientInfo.age}
                      onChange={(e) => updateFormData('patientInfo', { age: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="25"
                      min="0"
                      max="150"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gender
                    </label>
                    <select
                      value={formData.patientInfo.gender}
                      onChange={(e) => updateFormData('patientInfo', { gender: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={formData.patientInfo.phone}
                      onChange={(e) => updateFormData('patientInfo', { phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="9876543210"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={formData.patientInfo.email}
                      onChange={(e) => updateFormData('patientInfo', { email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Emergency Contact (Optional)
                  </h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Name
                      </label>
                      <input
                        type="text"
                        value={formData.patientInfo.emergencyContact.name}
                        onChange={(e) => updateFormData('patientInfo', {
                          emergencyContact: { ...formData.patientInfo.emergencyContact, name: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Emergency contact name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={formData.patientInfo.emergencyContact.phone}
                        onChange={(e) => updateFormData('patientInfo', {
                          emergencyContact: { ...formData.patientInfo.emergencyContact, phone: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Emergency phone"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Relationship
                      </label>
                      <select
                        value={formData.patientInfo.emergencyContact.relation}
                        onChange={(e) => updateFormData('patientInfo', {
                          emergencyContact: { ...formData.patientInfo.emergencyContact, relation: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Select relation</option>
                        <option value="spouse">Spouse</option>
                        <option value="parent">Parent</option>
                        <option value="child">Child</option>
                        <option value="sibling">Sibling</option>
                        <option value="friend">Friend</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={nextStep}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  Continue
                  <ChevronRight className="ml-2 h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Symptoms */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Describe Your Symptoms
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    What symptoms are you experiencing? *
                  </label>
                  <textarea
                    value={formData.symptoms.description}
                    onChange={(e) => updateFormData('symptoms', { description: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Please describe your symptoms in detail. For example: I have been experiencing severe headaches for the past 3 days, mainly in the morning..."
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Minimum 10 characters. The more details you provide, the better we can help.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select symptom categories (optional)
                  </label>
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                    {symptomCategories.map((category) => {
                      const Icon = category.icon;
                      const isSelected = formData.symptoms.categories.includes(category.id);
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => {
                            const newCategories = isSelected
                              ? formData.symptoms.categories.filter(c => c !== category.id)
                              : [...formData.symptoms.categories, category.id];
                            updateFormData('symptoms', { categories: newCategories });
                          }}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <Icon className={`h-6 w-6 mx-auto mb-1 ${
                            isSelected ? 'text-blue-600' : 'text-gray-600'
                          }`} />
                          <span className={`text-xs ${
                            isSelected ? 'text-blue-700 font-medium' : 'text-gray-600'
                          }`}>
                            {category.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      How severe are your symptoms? *
                    </label>
                    <div className="flex items-center space-x-4">
                      <span className="text-sm text-gray-500">Mild</span>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={formData.symptoms.severity}
                        onChange={(e) => updateFormData('symptoms', { severity: parseInt(e.target.value) })}
                        className="flex-1"
                      />
                      <span className="text-sm text-gray-500">Severe</span>
                      <span className="ml-2 font-medium text-lg w-8 text-center">
                        {formData.symptoms.severity}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      How long have you had these symptoms? *
                    </label>
                    <select
                      value={formData.symptoms.duration}
                      onChange={(e) => updateFormData('symptoms', { duration: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select duration</option>
                      {durationOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Current medications (if any)
                  </label>
                  <textarea
                    value={formData.symptoms.currentMedications}
                    onChange={(e) => updateFormData('symptoms', { currentMedications: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="List any medications you are currently taking..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Allergies (if any)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter allergies separated by commas"
                    onChange={(e) => {
                      const allergies = e.target.value.split(',').map(a => a.trim()).filter(a => a);
                      updateFormData('symptoms', { allergies });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors flex items-center"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </button>
                <button
                  onClick={nextStep}
                  disabled={isLoading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader className="animate-spin mr-2 h-4 w-4" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Continue
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Doctor Selection */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Choose Your Doctor
              </h2>

              {/* Filters */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Specialty
                    </label>
                    <select
                      value={formData.doctorSelection.searchFilters.specialty}
                      onChange={(e) => {
                        updateFormData('doctorSelection', {
                          searchFilters: {
                            ...formData.doctorSelection.searchFilters,
                            specialty: e.target.value
                          }
                        });
                        fetchDoctors(e.target.value);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Specialties</option>
                      <option value="General Medicine">General Medicine</option>
                      <option value="Cardiology">Cardiology</option>
                      <option value="Dermatology">Dermatology</option>
                      <option value="Pediatrics">Pediatrics</option>
                      <option value="Orthopedics">Orthopedics</option>
                      <option value="Gynecology">Gynecology</option>
                      <option value="Neurology">Neurology</option>
                      <option value="ENT">ENT</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={formData.doctorSelection.searchFilters.city}
                      onChange={(e) => updateFormData('doctorSelection', {
                        searchFilters: {
                          ...formData.doctorSelection.searchFilters,
                          city: e.target.value
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter city"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sort by
                    </label>
                    <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                      <option value="relevance">Relevance</option>
                      <option value="rating">Rating</option>
                      <option value="experience">Experience</option>
                      <option value="fees">Consultation Fees</option>
                    </select>
                  </div>
                </div>

                {formData.doctorSelection.searchFilters.specialty && (
                  <div className="mt-3 flex items-center text-sm text-blue-600">
                    <Info className="h-4 w-4 mr-1" />
                    <span>
                      Showing {formData.doctorSelection.searchFilters.specialty} specialists based on your symptoms
                    </span>
                  </div>
                )}
              </div>

              {/* Doctor List */}
              <div className="space-y-4">
                {isLoading ? (
                  <div className="text-center py-8">
                    <Loader className="animate-spin h-8 w-8 mx-auto text-blue-600" />
                    <p className="mt-2 text-gray-600">Finding the best doctors for you...</p>
                  </div>
                ) : doctors.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600">No doctors found. Try adjusting your filters.</p>
                  </div>
                ) : (
                  doctors.map((doctor) => (
                    <div
                      key={doctor._id}
                      onClick={() => {
                        updateFormData('doctorSelection', {
                          selectedDoctorId: doctor._id,
                          selectedDoctor: doctor
                        });
                      }}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        formData.doctorSelection.selectedDoctorId === doctor._id
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                            <User className="h-8 w-8 text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                {doctor.name}
                              </h3>
                              <p className="text-sm text-gray-600">
                                {doctor.professionalInfo?.specializations?.primary || 'General Practitioner'}
                              </p>
                              <p className="text-sm text-gray-500">
                                {doctor.professionalInfo?.experience || 0} years experience
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-semibold text-gray-900">
                                ₹{doctor.professionalInfo?.consultationFees?.inPerson || 500}
                              </p>
                              <p className="text-xs text-gray-500">Consultation fee</p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center space-x-4 text-sm">
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 text-gray-400 mr-1" />
                              <span className="text-gray-600">
                                {doctor.practiceInfo?.address?.city || 'Location not specified'}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <Star className="h-4 w-4 text-yellow-500 mr-1" />
                              <span className="text-gray-600">
                                {doctor.analytics?.averageRating || 4.5} ({doctor.analytics?.totalReviews || 0} reviews)
                              </span>
                            </div>
                          </div>

                          {doctor.practiceInfo?.clinicName && (
                            <p className="mt-2 text-sm text-gray-600">
                              <span className="font-medium">Clinic:</span> {doctor.practiceInfo.clinicName}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors flex items-center"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </button>
                <button
                  onClick={nextStep}
                  disabled={!formData.doctorSelection.selectedDoctorId}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
                >
                  Continue
                  <ChevronRight className="ml-2 h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 4: Schedule Appointment */}
          {currentStep === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Schedule Your Appointment
              </h2>

              <div className="space-y-6">
                {/* Selected Doctor Info */}
                {formData.doctorSelection.selectedDoctor && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {formData.doctorSelection.selectedDoctor.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {formData.doctorSelection.selectedDoctor.professionalInfo?.specializations?.primary}
                        </p>
                      </div>
                      <button
                        onClick={() => setCurrentStep(3)}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        Change doctor
                      </button>
                    </div>
                  </div>
                )}

                {/* Date Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Date *
                  </label>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date().toISOString().split('T')[0];
                        updateFormData('scheduling', { preferredDate: today });
                        fetchAvailableSlots();
                      }}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        formData.scheduling.preferredDate === new Date().toISOString().split('T')[0]
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="block font-medium">Today</span>
                      <span className="text-xs text-gray-500">
                        {new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        const tomorrowStr = tomorrow.toISOString().split('T')[0];
                        updateFormData('scheduling', { preferredDate: tomorrowStr });
                        fetchAvailableSlots();
                      }}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        formData.scheduling.preferredDate === (() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 1);
                          return d.toISOString().split('T')[0];
                        })()
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="block font-medium">Tomorrow</span>
                      <span className="text-xs text-gray-500">
                        {(() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 1);
                          return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
                        })()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        // Show date picker
                      }}
                      className="p-3 rounded-lg border-2 border-gray-200 hover:border-gray-300 text-center transition-all"
                    >
                      <span className="block font-medium">Other</span>
                      <span className="text-xs text-gray-500">Pick date</span>
                    </button>
                  </div>

                  {/* Custom Date Picker */}
                  <input
                    type="date"
                    value={formData.scheduling.preferredDate}
                    onChange={(e) => {
                      updateFormData('scheduling', { preferredDate: e.target.value });
                      fetchAvailableSlots();
                    }}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Time Window Preference */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred Time
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {['morning', 'afternoon', 'evening', 'flexible'].map((window) => (
                      <button
                        key={window}
                        type="button"
                        onClick={() => updateFormData('scheduling', { timeWindow: window })}
                        className={`p-3 rounded-lg border-2 text-center capitalize transition-all ${
                          formData.scheduling.timeWindow === window
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Clock className="h-5 w-5 mx-auto mb-1 text-gray-600" />
                        <span className="text-sm">{window}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Available Slots */}
                {formData.scheduling.preferredDate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Available Time Slots *
                    </label>
                    {isLoading ? (
                      <div className="text-center py-4">
                        <Loader className="animate-spin h-6 w-6 mx-auto text-blue-600" />
                        <p className="mt-2 text-sm text-gray-600">Loading available slots...</p>
                      </div>
                    ) : availableSlots.length === 0 ? (
                      <p className="text-center py-4 text-gray-600">
                        No slots available for this date. Please select another date.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                        {availableSlots
                          .filter(slot => {
                            if (formData.scheduling.timeWindow === 'flexible') return true;
                            const hour = parseInt(slot.start.split(':')[0]);
                            if (formData.scheduling.timeWindow === 'morning') return hour < 12;
                            if (formData.scheduling.timeWindow === 'afternoon') return hour >= 12 && hour < 17;
                            if (formData.scheduling.timeWindow === 'evening') return hour >= 17;
                            return true;
                          })
                          .map((slot, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => updateFormData('scheduling', { selectedSlot: slot })}
                              disabled={!slot.available}
                              className={`p-2 rounded-md text-sm transition-all ${
                                formData.scheduling.selectedSlot?.start === slot.start
                                  ? 'bg-blue-600 text-white'
                                  : slot.available
                                  ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              }`}
                            >
                              {slot.start} - {slot.end}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Appointment Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Appointment Type
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'in_person', label: 'In-Person', icon: Users },
                      { value: 'video_consultation', label: 'Video Call', icon: Calendar },
                      { value: 'home_visit', label: 'Home Visit', icon: MapPin }
                    ].map((type) => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => updateFormData('scheduling', { appointmentType: type.value })}
                          className={`p-3 rounded-lg border-2 text-center transition-all ${
                            formData.scheduling.appointmentType === type.value
                              ? 'border-blue-600 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <Icon className="h-5 w-5 mx-auto mb-1 text-gray-600" />
                          <span className="text-sm">{type.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors flex items-center"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </button>
                <button
                  onClick={nextStep}
                  disabled={!formData.scheduling.selectedSlot}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
                >
                  Continue
                  <ChevronRight className="ml-2 h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 5: Review & Upload Documents */}
          {currentStep === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Review Your Appointment
              </h2>

              {/* Appointment Summary */}
              <div className="space-y-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Appointment Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Doctor:</span>
                      <span className="font-medium">
                        {formData.doctorSelection.selectedDoctor?.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Specialty:</span>
                      <span className="font-medium">
                        {formData.doctorSelection.selectedDoctor?.professionalInfo?.specializations?.primary}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium">
                        {new Date(formData.scheduling.preferredDate).toLocaleDateString('en-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Time:</span>
                      <span className="font-medium">
                        {formData.scheduling.selectedSlot?.start} - {formData.scheduling.selectedSlot?.end}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium capitalize">
                        {formData.scheduling.appointmentType.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-gray-700 font-medium">Consultation Fee:</span>
                      <span className="text-lg font-bold text-gray-900">
                        ₹{formData.doctorSelection.selectedDoctor?.professionalInfo?.consultationFees?.inPerson || 500}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Patient Information</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Name:</span>
                      <span className="font-medium">
                        {formData.patientInfo.firstName} {formData.patientInfo.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Age:</span>
                      <span className="font-medium">{formData.patientInfo.age} years</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Contact:</span>
                      <span className="font-medium">{formData.patientInfo.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Email:</span>
                      <span className="font-medium">{formData.patientInfo.email}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Document Upload */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Upload Medical Documents (Optional)
                </h3>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  <input
                    type="file"
                    id="file-upload"
                    multiple
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <Upload className="h-12 w-12 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-600">
                      Click to upload or drag and drop
                    </span>
                    <span className="text-xs text-gray-500 mt-1">
                      PDF, PNG, JPG up to 10MB
                    </span>
                  </label>
                </div>

                {formData.review.documents.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {formData.review.documents.map((doc, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="text-sm text-gray-700 truncate flex-1">
                          {doc.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeDocument(index)}
                          className="ml-2 text-red-600 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Additional Notes */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Notes for Doctor (Optional)
                </label>
                <textarea
                  value={formData.review.notes}
                  onChange={(e) => updateFormData('review', { notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Any additional information you'd like to share with the doctor..."
                />
              </div>

              {/* Terms & Conditions */}
              <div className="mb-6">
                <label className="flex items-start">
                  <input
                    type="checkbox"
                    checked={formData.review.agreedToTerms}
                    onChange={(e) => updateFormData('review', { agreedToTerms: e.target.checked })}
                    className="mt-1 mr-3"
                  />
                  <span className="text-sm text-gray-600">
                    I agree to the terms and conditions and authorize MediIntel to share my 
                    medical information with the selected doctor for consultation purposes.
                  </span>
                </label>
              </div>

              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors flex items-center"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </button>
                <button
                  onClick={nextStep}
                  disabled={!formData.review.agreedToTerms || isLoading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader className="animate-spin mr-2 h-4 w-4" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Proceed to Confirm
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 6: OTP Verification */}
          {currentStep === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <div className="max-w-md mx-auto">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="h-8 w-8 text-blue-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Verify Your Booking
                  </h2>
                  <p className="text-gray-600">
                    We've sent a 6-digit OTP to your email and phone
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {formData.patientInfo.email}
                  </p>
                </div>

                {otpSent ? (
                  <>
                    <div className="mb-8">
                      <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                        Enter OTP
                      </label>
                      <div className="flex justify-center space-x-3">
                        {otp.map((digit, index) => (
                          <input
                            key={index}
                            id={`otp-${index}`}
                            type="text"
                            value={digit}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            maxLength={1}
                            className="w-12 h-12 text-center text-lg font-semibold border-2 border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={verifyOTPAndBook}
                      disabled={isLoading || otp.join('').length !== 6}
                      className="w-full px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center disabled:opacity-50"
                    >
                      {isLoading ? (
                        <>
                          <Loader className="animate-spin mr-2 h-4 w-4" />
                          Confirming Booking...
                        </>
                      ) : (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Confirm Booking
                        </>
                      )}
                    </button>

                    <div className="mt-6 text-center">
                      <p className="text-sm text-gray-600 mb-2">
                        Didn't receive OTP?
                      </p>
                      <button
                        onClick={sendOTP}
                        disabled={isLoading}
                        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                      >
                        Resend OTP
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <Loader className="animate-spin h-8 w-8 mx-auto text-blue-600" />
                    <p className="mt-2 text-gray-600">Preparing verification...</p>
                  </div>
                )}

                <div className="mt-8 flex justify-center">
                  <button
                    onClick={prevStep}
                    className="text-gray-600 hover:text-gray-700 font-medium text-sm flex items-center"
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Go back
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default PublicBooking;
