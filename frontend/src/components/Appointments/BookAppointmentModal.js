import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, User, Mail, Calendar, ChevronRight, ChevronLeft, Phone,
  AlertCircle, Check, MapPin, Star, FileText, Clock, Shield,
  Heart, Stethoscope, Building2, Award, CheckCircle,
  ArrowLeft, Copy
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import appointmentService from '../../services/appointmentService';
import doctorService from '../../services/doctorService';
import SymptomAnalyzer from '../SymptomAnalyzer';
import './BookAppointmentModal.css';

const BookAppointmentModal = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [bookingData, setBookingData] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [symptomAnalysis, setSymptomAnalysis] = useState(null);
  const [useSymptomAnalyzer, setUseSymptomAnalyzer] = useState(true);
  const modalRef = React.useRef(null);
  
  const { register, handleSubmit, formState: { errors }, reset, watch, setValue } = useForm();
  
  const selectedDate = watch('appointmentDate');
  const symptoms = watch('symptoms');

  const steps = [
    { id: 1, title: 'Your Details', subtitle: 'Basic information', icon: User, color: 'bg-blue-500' },
    { id: 2, title: 'Health Concern', subtitle: 'Describe symptoms', icon: FileText, color: 'bg-green-500' },
    { id: 3, title: 'Choose Doctor', subtitle: 'Select specialist', icon: Stethoscope, color: 'bg-purple-500' },
    { id: 4, title: 'Schedule', subtitle: 'Pick date & time', icon: Calendar, color: 'bg-orange-500' },
    { id: 5, title: 'Review', subtitle: 'Confirm details', icon: CheckCircle, color: 'bg-indigo-500' },
    { id: 6, title: 'Verify', subtitle: 'Email confirmation', icon: Shield, color: 'bg-green-600' }
  ];

  useEffect(() => {
    if (currentStep === 3 && (symptoms || symptomAnalysis)) {
      searchDoctors();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, symptoms, symptomAnalysis]);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      fetchAvailableSlots();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctor, selectedDate]);

  const searchDoctors = async () => {
    try {
      setIsLoading(true);
      
      // Debug current booking data
      console.log('📋 Current booking data:', bookingData);
      console.log('🔬 Current symptom analysis:', symptomAnalysis);
      
      const searchParams = { 
        symptoms: bookingData.symptoms || (symptomAnalysis ? symptomAnalysis.symptoms : ''),
        city: bookingData.city || 'Mumbai' // Default fallback city
      };
      
      // Add specialty from symptom analysis if available
      if (symptomAnalysis && symptomAnalysis.analysis && symptomAnalysis.analysis.recommendedSpecialty) {
        searchParams.specialty = symptomAnalysis.analysis.recommendedSpecialty;
      }
      
      console.log('🔍 Searching doctors with params:', searchParams);
      
      // Ensure we have at least city for search
      if (!searchParams.city) {
        console.error('❌ No city provided for doctor search');
        toast.error('Please provide your city to find doctors');
        setCurrentStep(1); // Go back to step 1
        return;
      }
      
      let response = await doctorService.searchDoctors(searchParams);
      
      // If no doctors found with specific specialty, fallback to General Physician
      if (!response || response.length === 0) {
        console.log('⚠️ No doctors found for specialty, trying General Physician fallback');
        const fallbackParams = {
          ...searchParams,
          specialty: 'General Physician'
        };
        response = await doctorService.searchDoctors(fallbackParams);
        
        if (response && response.length > 0) {
          console.log('✅ Found doctors with General Physician fallback:', response.length);
          toast.success(`Found ${response.length} General Physicians available for consultation`);
        }
      }
      
      // If still no doctors, try without any specialty filter
      if (!response || response.length === 0) {
        console.log('⚠️ Still no doctors found, trying without specialty filter');
        const noSpecialtyParams = {
          city: bookingData.city
        };
        response = await doctorService.searchDoctors(noSpecialtyParams);
        
        if (response && response.length > 0) {
          console.log('✅ Found doctors without specialty filter:', response.length);
          toast.success(`Found ${response.length} doctors available in your area`);
        }
      }
      
      setDoctors(response || []);
      
      if (!response || response.length === 0) {
        toast.error('No doctors available in your area. Please try a different city or contact support.');
      }
      
    } catch (error) {
      console.error('❌ Error fetching doctors:', error);
      toast.error('Unable to find doctors. Please try again.');
      setDoctors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSymptomAnalysisComplete = (analysisData) => {
    setSymptomAnalysis(analysisData);
    setBookingData({ 
      ...bookingData, 
      symptoms: analysisData.symptoms,
      symptomAnalysis: analysisData.analysis,
      severity: analysisData.severity,
      duration: analysisData.duration
    });
    // Auto-proceed to next step after analysis
    setCurrentStep(3);
  };

  const fetchAvailableSlots = async () => {
    try {
      setIsLoading(true);
      console.log('🕐 Fetching slots for doctor:', selectedDoctor._id, 'date:', selectedDate);
      
      const response = await appointmentService.getAvailableSlots(
        selectedDoctor._id,
        selectedDate
      );
      
      console.log('✅ Slots response:', response);
      
      // Handle both direct slots array and response with slots property
      const slots = response.slots || response || [];
      console.log('📅 Available slots:', slots);
      
      setAvailableSlots(Array.isArray(slots) ? slots : []);
    } catch (error) {
      console.error('❌ Error fetching slots:', error);
      setAvailableSlots([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStepSubmit = (data) => {
    const updatedData = { ...bookingData, ...data };
    setBookingData(updatedData);

    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleDoctorSelect = (doctor) => {
    setSelectedDoctor(doctor);
    setBookingData({ ...bookingData, doctorId: doctor._id, doctor });
    setCurrentStep(4);
  };

  const handleSlotSelect = (slot) => {
    console.log('🕐 Selected slot:', slot);
    setSelectedSlot(slot);
    const slotTime = `${slot.start} - ${slot.end}`;
    setBookingData({ 
      ...bookingData, 
      appointmentTime: slotTime,
      appointmentSlot: slot,
      appointmentDateTime: `${bookingData.appointmentDate} ${slotTime}`
    });
  };

  const handleDateQuickSelect = (daysOffset, label) => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysOffset);
    const dateString = targetDate.toISOString().split('T')[0];
    setValue('appointmentDate', dateString);
    setBookingData({ ...bookingData, appointmentDate: dateString });
  };

  const handleSendOtp = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }

    try {
      setIsLoading(true);
      const sessionData = {
        patientInfo: {
          firstName: bookingData.firstName,
          lastName: bookingData.lastName,
          email: bookingData.email,
          phone: bookingData.phone,
          age: parseInt(bookingData.age),
          gender: bookingData.gender
        },
        symptoms: bookingData.symptoms,
        doctorId: bookingData.doctorId,
        appointmentDate: bookingData.appointmentDate,
        appointmentTime: bookingData.appointmentTime,
        consultationType: 'in-person'
      };

      const response = await appointmentService.createBookingSession(sessionData);
      
      if (response.sessionId) {
        // Now send OTP to the user's email
        console.log('📧 Sending OTP to email:', bookingData.email);
        await appointmentService.sendBookingOTP(response.sessionId, bookingData.email, bookingData.phone);
        
        setBookingData({ ...bookingData, sessionId: response.sessionId });
        setCurrentStep(6);
        toast.success('Verification code sent to your email!');
      }
    } catch (error) {
      toast.error(error.error || 'Failed to send verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (data) => {
    try {
      setIsLoading(true);
      const response = await appointmentService.verifyAndBook(
        bookingData.sessionId,
        data.otp
      );
      
      if (response.appointment) {
        toast.success('🎉 Appointment booked successfully!');
        reset();
        onClose();
      }
    } catch (error) {
      toast.error(error.error || 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setCurrentStep(1);
    setBookingData({});
    setSelectedDoctor(null);
    setSelectedSlot(null);
    setDoctors([]);
    setAvailableSlots([]);
    setSymptomAnalysis(null);
    setUseSymptomAnalyzer(true);
    reset();
  };

  // Handle modal open/close
  useEffect(() => {
    if (isOpen) {
      console.log('🚀 Modal opening...');
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
      
      // Force scroll to top
      window.scrollTo(0, 0);
      
      // Debug log
      setTimeout(() => {
        console.log('🎯 Modal should be visible now');
        if (modalRef.current) {
          const rect = modalRef.current.getBoundingClientRect();
          console.log('📍 Modal position:', rect);
        }
      }, 100);
    } else {
      console.log('❌ Modal closing...');
      // Restore body scroll
      document.body.style.overflow = '';
    }

    return () => {
      // Cleanup on unmount
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Let's get you started</h3>
              <p className="text-gray-600">Please provide your basic information to book an appointment</p>
            </div>

            <form onSubmit={handleSubmit(handleStepSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('firstName', { required: 'First name is required' })}
                    defaultValue={bookingData.firstName}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter your first name"
                  />
                  {errors.firstName && (
                    <p className="text-sm text-red-600 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.firstName.message}
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Last Name</label>
                  <input
                    type="text"
                    {...register('lastName')}
                    defaultValue={bookingData.lastName}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter your last name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    {...register('age', { 
                      required: 'Age is required',
                      min: { value: 1, message: 'Age must be at least 1' },
                      max: { value: 120, message: 'Age must be less than 120' }
                    })}
                    defaultValue={bookingData.age}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="25"
                  />
                  {errors.age && (
                    <p className="text-sm text-red-600 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.age.message}
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('gender', { required: 'Please select your gender' })}
                    defaultValue={bookingData.gender}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  {errors.gender && (
                    <p className="text-sm text-red-600 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.gender.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="tel"
                    {...register('phone', { 
                      required: 'Mobile number is required',
                      pattern: {
                        value: /^[6-9]\d{9}$/,
                        message: 'Please enter a valid 10-digit mobile number'
                      }
                    })}
                    defaultValue={bookingData.phone}
                    placeholder="9876543210"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
                {errors.phone && (
                  <p className="text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    {...register('email', { 
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Please enter a valid email address'
                      }
                    })}
                    defaultValue={bookingData.email}
                    placeholder="your.email@example.com"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">City</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    {...register('city')}
                    defaultValue={bookingData.city}
                    placeholder="Mumbai"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-6">
                <button
                  type="submit"
                  className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 focus:ring-4 focus:ring-blue-200 transition-all duration-200 flex items-center font-semibold"
                >
                  Continue
                  <ChevronRight className="ml-2 h-5 w-5" />
                </button>
              </div>
            </form>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Tell us about your health concern</h3>
              <p className="text-gray-600">Choose how you'd like to describe your symptoms</p>
            </div>

            {/* Option Toggle */}
            <div className="flex justify-center mb-6">
              <div className="bg-gray-100 rounded-xl p-1 flex">
                <button
                  onClick={() => setUseSymptomAnalyzer(true)}
                  className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
                    useSymptomAnalyzer 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Smart Symptom Analyzer
                </button>
                <button
                  onClick={() => setUseSymptomAnalyzer(false)}
                  className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
                    !useSymptomAnalyzer 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Manual Description
                </button>
              </div>
            </div>

            {useSymptomAnalyzer ? (
              <div className="symptom-analyzer-wrapper">
                <SymptomAnalyzer
                  onAnalysisComplete={handleSymptomAnalysisComplete}
                  appointmentMode={true}
                  initialSymptoms={bookingData.symptoms || ''}
                />
              </div>
            ) : (
              <form onSubmit={handleSubmit(handleStepSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Describe your symptoms or health concerns <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    {...register('symptoms', { 
                      required: 'Please describe your symptoms',
                      minLength: { value: 10, message: 'Please provide more details (at least 10 characters)' }
                    })}
                    defaultValue={bookingData.symptoms}
                    rows={5}
                    placeholder="For example: I have been experiencing fever and headache for the past 3 days, along with body aches and fatigue..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                  />
                  {errors.symptoms && (
                    <p className="text-sm text-red-600 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.symptoms.message}
                    </p>
                  )}
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
                  <div className="flex items-start">
                    <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                      <Stethoscope className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-blue-900 mb-2">AI-Powered Doctor Matching</h4>
                      <p className="text-blue-800 text-sm leading-relaxed">
                        Our intelligent system analyzes your symptoms and matches you with the most suitable doctors and specialists. 
                        This ensures you get the right care from the right expert.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-6">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
                  >
                    <ChevronLeft className="mr-2 h-5 w-5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 focus:ring-4 focus:ring-green-200 transition-all duration-200 flex items-center font-semibold"
                  >
                    Find Doctors
                    <ChevronRight className="ml-2 h-5 w-5" />
                  </button>
                </div>
              </form>
            )}

            {/* Back button for symptom analyzer mode */}
            {useSymptomAnalyzer && (
              <div className="flex justify-start pt-6">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
                >
                  <ChevronLeft className="mr-2 h-5 w-5" />
                  Back
                </button>
              </div>
            )}
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Stethoscope className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Choose your doctor</h3>
              <p className="text-gray-600">Select from our recommended specialists based on your symptoms</p>
            </div>
            
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-200 border-t-purple-600 mb-4"></div>
                <p className="text-gray-600">Finding the best doctors for you...</p>
              </div>
            ) : doctors.length > 0 ? (
              <div className="space-y-6">
                {doctors.map((doctor) => (
                  <motion.div
                    key={doctor._id}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className="bg-white border-2 border-gray-200 rounded-2xl p-6 hover:border-purple-400 hover:shadow-xl cursor-pointer transition-all duration-300 group"
                    onClick={() => handleDoctorSelect(doctor)}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      {/* Doctor Info */}
                      <div className="flex-1">
                        <div className="flex items-center mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center mr-4 group-hover:from-purple-200 group-hover:to-blue-200 transition-all duration-300">
                            <Stethoscope className="h-8 w-8 text-purple-600" />
                          </div>
                          <div>
                            <h4 className="text-xl font-bold text-gray-900 mb-1">{doctor.name}</h4>
                            <p className="text-purple-600 font-semibold text-base">
                              {doctor.professionalInfo?.specializations?.primary || 'General Physician'}
                            </p>
                          </div>
                        </div>
                        
                        {/* Doctor Details - Single Column Layout */}
                        <div className="space-y-3">
                          <div className="flex items-center text-gray-600">
                            <Award className="h-5 w-5 mr-3 text-purple-500" />
                            <span className="font-medium">{doctor.professionalInfo?.experience || 0} years experience</span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-5 w-5 mr-3 text-purple-500" />
                            <span className="font-medium">{doctor.practiceInfo?.address?.city || 'Location not specified'}</span>
                          </div>
                          {doctor.analytics?.averageRating > 0 && (
                            <div className="flex items-center text-gray-600">
                              <Star className="h-5 w-5 mr-3 text-yellow-500 fill-current" />
                              <span className="font-semibold text-gray-900">{doctor.analytics.averageRating}</span>
                              <span className="text-gray-500 ml-1">({doctor.analytics?.totalAppointments || 0} appointments)</span>
                            </div>
                          )}
                          {doctor.practiceInfo?.clinicName && (
                            <div className="flex items-center text-gray-600">
                              <Building2 className="h-5 w-5 mr-3 text-purple-500" />
                              <span className="font-medium">{doctor.practiceInfo.clinicName}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Consultation Fee */}
                      <div className="lg:text-right">
                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4 mb-3 group-hover:from-green-100 group-hover:to-emerald-100 transition-all duration-300">
                          <p className="text-3xl font-bold text-green-700 mb-1">
                            ₹{doctor.practiceInfo?.consultationFee || doctor.professionalInfo?.consultationFees?.inPerson || 500}
                          </p>
                          <p className="text-sm text-green-600 font-semibold">Consultation Fee</p>
                        </div>
                        <div className="flex items-center justify-center lg:justify-end">
                          <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                            Pay at clinic
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Select Button */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-center">
                        <div className="bg-purple-600 text-white px-6 py-2 rounded-lg font-semibold group-hover:bg-purple-700 transition-colors duration-300 flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          Select Doctor
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Stethoscope className="h-8 w-8 text-gray-400" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">No doctors found</h4>
                <p className="text-gray-600 mb-6">Try adjusting your location or symptoms for better results.</p>
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Update Symptoms
                </button>
              </div>
            )}

            <div className="flex justify-start pt-6">
              <button
                onClick={() => setCurrentStep(2)}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
              >
                <ChevronLeft className="mr-2 h-5 w-5" />
                Back
              </button>
            </div>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="h-8 w-8 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Schedule your appointment</h3>
              <p className="text-gray-600">Choose a convenient date and time for your consultation</p>
            </div>

            {/* Selected Doctor Summary */}
            <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-xl p-6 mb-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mr-4">
                  <Stethoscope className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900">Dr. {selectedDoctor?.name}</h4>
                  <p className="text-orange-600 font-semibold">
                    {selectedDoctor?.professionalInfo?.specializations?.primary}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-green-600">
                    ₹{selectedDoctor?.professionalInfo?.consultationFees?.inPerson || 500}
                  </p>
                  <p className="text-xs text-gray-500">Consultation Fee</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit(handleStepSubmit)} className="space-y-6">
              <div className="space-y-4">
                <label className="text-sm font-semibold text-gray-700">
                  Select Date <span className="text-red-500">*</span>
                </label>
                
                {/* Quick Date Selection */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <button
                    type="button"
                    onClick={() => handleDateQuickSelect(0, 'Today')}
                    className="px-4 py-3 border-2 border-gray-300 rounded-xl hover:border-orange-400 hover:bg-orange-50 text-center transition-all duration-200"
                  >
                    <div className="font-semibold text-gray-900">Today</div>
                    <div className="text-xs text-gray-500">
                      {new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDateQuickSelect(1, 'Tomorrow')}
                    className="px-4 py-3 border-2 border-gray-300 rounded-xl hover:border-orange-400 hover:bg-orange-50 text-center transition-all duration-200"
                  >
                    <div className="font-semibold text-gray-900">Tomorrow</div>
                    <div className="text-xs text-gray-500">
                      {new Date(Date.now() + 24*60*60*1000).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </div>
                  </button>
                  <div>
                    <input
                      type="date"
                      {...register('appointmentDate', { required: 'Please select a date' })}
                      defaultValue={bookingData.appointmentDate}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                </div>
                
                {errors.appointmentDate && (
                  <p className="text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.appointmentDate.message}
                  </p>
                )}
              </div>

              {selectedDate && (
                <div className="space-y-4">
                  <label className="text-sm font-semibold text-gray-700">
                    Available Time Slots <span className="text-red-500">*</span>
                  </label>
                  {isLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-4 border-orange-200 border-t-orange-600"></div>
                    </div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                      {availableSlots.filter(slot => slot.available).map((slot, index) => {
                        const slotKey = `${slot.start}-${slot.end}`;
                        const slotTime = `${slot.start} - ${slot.end}`;
                        return (
                          <button
                            key={slotKey}
                            type="button"
                            onClick={() => handleSlotSelect(slot)}
                            className={`px-4 py-3 border-2 rounded-xl text-center transition-all duration-200 ${
                              selectedSlot && selectedSlot.start === slot.start && selectedSlot.end === slot.end
                                ? 'border-orange-500 bg-orange-50 text-orange-700 font-semibold'
                                : 'border-gray-300 hover:border-orange-400 hover:bg-orange-50'
                            }`}
                          >
                            <Clock className="h-4 w-4 mx-auto mb-1" />
                            <div className="text-sm font-medium">{slotTime}</div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-xl">
                      <Clock className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-600">No available slots for the selected date</p>
                      <p className="text-sm text-gray-500 mt-1">Please choose a different date</p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between pt-6">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
                >
                  <ChevronLeft className="mr-2 h-5 w-5" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedSlot) {
                      toast.error('Please select a time slot');
                      return;
                    }
                    setCurrentStep(5);
                  }}
                  disabled={!selectedSlot}
                  className="px-8 py-3 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-xl hover:from-orange-700 hover:to-orange-800 focus:ring-4 focus:ring-orange-200 transition-all duration-200 flex items-center font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                  <ChevronRight className="ml-2 h-5 w-5" />
                </button>
              </div>
            </form>
          </motion.div>
        );

      case 5:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Review your appointment</h3>
              <p className="text-gray-600">Please verify all details before confirming your booking</p>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
              {/* Patient Details */}
              <div className="border-b border-gray-100 pb-6">
                <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                  <User className="h-5 w-5 mr-2 text-indigo-600" />
                  Patient Information
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-semibold text-gray-900">{bookingData.firstName} {bookingData.lastName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Age & Gender</p>
                    <p className="font-semibold text-gray-900">{bookingData.age} years, {bookingData.gender}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Phone</p>
                    <p className="font-semibold text-gray-900">{bookingData.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-semibold text-gray-900">{bookingData.email}</p>
                  </div>
                </div>
              </div>
              
              {/* Doctor Details */}
              <div className="border-b border-gray-100 pb-6">
                <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                  <Stethoscope className="h-5 w-5 mr-2 text-indigo-600" />
                  Doctor Information
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold text-gray-900">Dr. {selectedDoctor?.name}</p>
                    <p className="text-indigo-600 font-semibold">
                      {selectedDoctor?.professionalInfo?.specializations?.primary}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {selectedDoctor?.professionalInfo?.experience || 0} years experience
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="bg-green-50 rounded-lg p-3">
                      <p className="text-2xl font-bold text-green-600">
                        ₹{selectedDoctor?.professionalInfo?.consultationFees?.inPerson || 500}
                      </p>
                      <p className="text-xs text-green-600 font-medium">Consultation Fee</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Appointment Details */}
              <div className="border-b border-gray-100 pb-6">
                <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-indigo-600" />
                  Appointment Schedule
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Date</p>
                    <p className="font-semibold text-gray-900">
                      {new Date(bookingData.appointmentDate).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Time</p>
                    <p className="font-semibold text-gray-900">{bookingData.appointmentTime}</p>
                  </div>
                </div>
              </div>
              
              {/* Symptoms */}
              <div>
                <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-indigo-600" />
                  Health Concerns
                </h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-800 leading-relaxed">{bookingData.symptoms}</p>
                </div>
              </div>
            </div>

            {/* Important Notice */}
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-6">
              <div className="flex items-start">
                <AlertCircle className="h-6 w-6 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-yellow-800 mb-2">Important Information</h4>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>• Payment will be collected at the clinic after consultation</li>
                    <li>• Please arrive 10-15 minutes before your scheduled time</li>
                    <li>• Bring a valid ID and any relevant medical documents</li>
                    <li>• You can reschedule or cancel up to 2 hours before the appointment</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-6">
              <button
                onClick={() => setCurrentStep(4)}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
              >
                <ChevronLeft className="mr-2 h-5 w-5" />
                Back
              </button>
              <button
                onClick={handleSendOtp}
                disabled={isLoading}
                className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl hover:from-indigo-700 hover:to-indigo-800 focus:ring-4 focus:ring-indigo-200 transition-all duration-200 flex items-center font-semibold disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                    Sending Code...
                  </>
                ) : (
                  <>
                    Confirm Booking
                    <ChevronRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        );

      case 6:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="h-10 w-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Almost there!</h3>
              <p className="text-gray-600 mb-2">We've sent a verification code to</p>
              <div className="bg-gray-50 rounded-lg p-3 inline-flex items-center">
                <Mail className="h-5 w-5 text-gray-500 mr-2" />
                <span className="font-semibold text-gray-900">{bookingData.email}</span>
                <button
                  onClick={() => navigator.clipboard?.writeText(bookingData.email)}
                  className="ml-2 p-1 hover:bg-gray-200 rounded"
                  title="Copy email"
                >
                  <Copy className="h-4 w-4 text-gray-500" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit(handleVerifyOtp)} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 text-center block">
                  Enter the 6-digit verification code
                </label>
                <input
                  type="text"
                  {...register('otp', { 
                    required: 'Verification code is required',
                    pattern: {
                      value: /^\d{6}$/,
                      message: 'Please enter a valid 6-digit code'
                    }
                  })}
                  placeholder="000000"
                  maxLength={6}
                  className="w-full text-center text-3xl font-bold tracking-widest px-4 py-4 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                />
                {errors.otp && (
                  <p className="text-sm text-red-600 flex items-center justify-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.otp.message}
                  </p>
                )}
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-600 mb-3">Didn't receive the code?</p>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isLoading}
                  className="text-indigo-600 hover:text-indigo-700 font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Sending...' : 'Resend Code'}
                </button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-blue-600 mr-3" />
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold">Check your email</p>
                    <p>The code might be in your spam folder if you don't see it in your inbox</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-6">
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 flex items-center font-semibold"
                >
                  <ChevronLeft className="mr-2 h-5 w-5" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-8 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 focus:ring-4 focus:ring-green-200 transition-all duration-200 flex items-center font-semibold disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                      Verifying...
                    </>
                  ) : (
                    <>
                      Complete Booking
                      <Check className="ml-2 h-5 w-5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        );

      default:
        return null;
    }
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 50 }}
            transition={{ duration: 0.2 }}
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="modal-header">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Book Your Appointment</h2>
                  <p className="text-blue-100 mt-1">Get the healthcare you deserve</p>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={resetForm}
                    className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                    title="Reset"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                    title="Close"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Progress Steps */}
            <div className="modal-progress">
              <div className="flex justify-between items-center">
                {steps.map((step, index) => (
                  <div
                    key={step.id}
                    className={`flex items-center ${
                      index < steps.length - 1 ? 'flex-1' : ''
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                          currentStep >= step.id
                            ? 'bg-white text-blue-600 shadow-lg'
                            : 'bg-white bg-opacity-20 text-white border-2 border-white border-opacity-30'
                        }`}
                      >
                        {currentStep > step.id ? (
                          <Check className="h-6 w-6" />
                        ) : (
                          <step.icon className="h-6 w-6" />
                        )}
                      </div>
                      <div className="mt-2 text-center">
                        <div className={`text-sm font-semibold ${
                          currentStep >= step.id ? 'text-white' : 'text-blue-200'
                        }`}>
                          {step.title}
                        </div>
                        <div className="text-xs text-blue-200">
                          {step.subtitle}
                        </div>
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div className="flex-1 mx-4 mt-6">
                        <div className="h-1 bg-white bg-opacity-20 rounded-full">
                          <div
                            className="h-1 bg-white rounded-full transition-all duration-500"
                            style={{
                              width: currentStep > step.id ? '100%' : '0%'
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="modal-body">
              <div className="modal-content-area">
                <AnimatePresence mode="wait">
                  {renderStepContent()}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

export default BookAppointmentModal;