import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  ArrowLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  Activity,
  FileText,
  AlertCircle,
  CheckCircle,
  Search,
  Filter,
  MapPin,
  Star,
  Info,
  X
} from 'lucide-react';
import userService from '../../services/userService';
import appointmentService from '../../services/appointmentService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import SymptomAnalyzer from '../../components/SymptomAnalyzer';
import BookingSidebar from './BookingSidebar';
import DocumentAttachmentModal from './DocumentAttachmentModal';
import DraftSavePopup from './DraftSavePopup';

const BookingFlow = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  
  // Get draft data from navigation state
  const draftData = location.state?.draftData;
  
  // Debug: Log component mount
  useEffect(() => {
    console.log('BookingFlow mounted, draftData:', draftData);
    console.log('Initial showDocumentModal:', false);
  }, []);
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSymptomAnalyzer, setShowSymptomAnalyzer] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  
  // Debug: Log when document modal state changes
  useEffect(() => {
    console.log('Document modal state changed:', showDocumentModal);
  }, [showDocumentModal]);
  const [showDraftPopup, setShowDraftPopup] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  
  // Data states
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  
  // Form data
  const [formData, setFormData] = useState({
    // Step 1 - Doctor Selection
    doctorId: '',
    doctorName: '',
    doctorSpecialty: '',
    
    // Step 2 - Symptom Analysis & Details
    symptoms: '',
    symptomAnalysis: null,
    appointmentType: 'consultation',
    priority: 'medium',
    notes: '',
    diagnosticReportId: null,
    
    // Step 3 - Date & Time
    urgency: 'normal',
    date: '',
    timeRange: { from: '', to: '' },
    
    // Step 4 - Review & Confirm
    attachedDocuments: []
  });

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

  const urgencyLevels = [
    { 
      value: 'normal', 
      label: 'Normal', 
      description: 'Standard appointment scheduling',
      icon: '📅'
    },
    { 
      value: 'urgent', 
      label: 'Urgent', 
      description: 'Within 1-3 days',
      icon: '⚡'
    },
    { 
      value: 'emergency', 
      label: 'Emergency', 
      description: 'Same day appointment needed',
      icon: '🚨'
    }
  ];

  useEffect(() => {
    fetchDoctors();
    // Load draft data if available
    if (draftData) {
      setFormData({ ...formData, ...draftData });
      setCurrentStep(draftData.currentStep || 1);
    }
  }, [draftData, formData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Modal scroll prevention is now handled by the Modal component

  // Filter doctors based on search and specialty
  useEffect(() => {
    let filtered = doctors;
    
    if (searchTerm) {
      filtered = filtered.filter(doctor => 
        doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (specialtyFilter) {
      filtered = filtered.filter(doctor => 
        doctor.specialty?.toLowerCase().includes(specialtyFilter.toLowerCase())
      );
    }
    
    setFilteredDoctors(filtered);
  }, [doctors, searchTerm, specialtyFilter]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const response = await userService.getDoctors();
      // Add mock data for scoring, distance, insurance
      const doctorsWithMockData = (response.users || []).map(doctor => ({
        ...doctor,
        specialty: doctor.specialty || 'General Medicine',
        score: Math.floor(Math.random() * 30) + 70, // 70-100 score
        distance: (Math.random() * 20 + 1).toFixed(1), // 1-20 km
        insuranceAccepted: Math.random() > 0.3, // 70% chance accepted
        avgConsultationTime: Math.floor(Math.random() * 20) + 20 // 20-40 mins
      }));
      setDoctors(doctorsWithMockData);
      setFilteredDoctors(doctorsWithMockData);
    } catch (err) {
      console.error('Failed to fetch doctors:', err);
      setError('Failed to load doctors. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSelect = (doctor) => {
    setFormData(prev => ({
      ...prev,
      doctorId: doctor._id,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty
    }));
    
    // Auto-advance to next step
    setTimeout(() => {
      setCurrentStep(2);
      setError(null);
    }, 500);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSymptomAnalysisComplete = (analysisData) => {
    setFormData(prev => ({
      ...prev,
      symptoms: analysisData.symptoms,
      symptomAnalysis: analysisData,
      diagnosticReportId: analysisData.diagnosticReportId
    }));
    setShowSymptomAnalyzer(false);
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

  const validateStep = (step) => {
    switch (step) {
      case 1:
        if (!formData.doctorId) {
          setError('Please select a doctor to continue');
          return false;
        }
        break;
      case 2:
        if (!formData.symptoms && !formData.symptomAnalysis) {
          setError('Please complete symptom analysis or enter symptoms manually');
          return false;
        }
        break;
      case 3:
        if (!formData.urgency || !formData.date) {
          setError('Please select urgency level and preferred date');
          return false;
        }
        if (formData.urgency !== 'emergency' && (!formData.timeRange.from || !formData.timeRange.to)) {
          setError('Please select a time range for your appointment');
          return false;
        }
        break;
      default:
        break;
    }
    setError(null);
    return true;
  };

  const getTimeWindow = (timeString) => {
    if (!timeString) return 'flexible';
    
    const hour = parseInt(timeString.split(':')[0]);
    
    if (hour >= 6 && hour < 12) {
      return 'morning';
    } else if (hour >= 12 && hour < 17) {
      return 'afternoon';
    } else if (hour >= 17 && hour < 22) {
      return 'evening';
    } else {
      return 'flexible';
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);

      // Validate required fields
      if (!formData.doctorId) {
        setError('Please select a doctor before confirming.');
        setLoading(false);
        return;
      }

      if (!formData.symptoms && !formData.symptomAnalysis) {
        setError('Please complete symptom analysis or enter symptoms manually.');
        setLoading(false);
        return;
      }

      if (!formData.urgency) {
        setError('Please select appointment urgency.');
        setLoading(false);
        return;
      }

      if (formData.urgency !== 'emergency' && !formData.date) {
        setError('Please select a preferred date.');
        setLoading(false);
        return;
      }

      // Find selected doctor
      const selectedDoctor = doctors.find(d => d._id === formData.doctorId);
      if (!selectedDoctor) {
        setError('Selected doctor not found. Please select a doctor again.');
        setLoading(false);
        return;
      }

      // Prepare appointment data
      const appointmentDateTime = formData.urgency === 'emergency' 
        ? new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours from now for emergency
        : new Date(`${formData.date}T${formData.timeRange.from || '09:00'}`);

      const appointmentData = {
        doctorId: formData.doctorId,
        date: appointmentDateTime.toISOString(),
        duration: 30, // Default duration
        type: formData.appointmentType,
        priority: formData.priority,
        symptoms: formData.symptoms || '',
        notes: formData.notes || '',
        urgency: formData.urgency,
        timeWindow: formData.urgency === 'emergency' ? 'flexible' : 
                   getTimeWindow(formData.timeRange.from),
        ...(formData.diagnosticReportId && { diagnosticReportId: formData.diagnosticReportId })
      };

      console.log('Appointment data being sent:', appointmentData);

      const response = await appointmentService.createAppointment(appointmentData);
      
      // Delete draft after successful booking if it exists
      if (draftData?.id) {
        try {
          const savedDrafts = localStorage.getItem('appointmentDrafts');
          if (savedDrafts) {
            const drafts = JSON.parse(savedDrafts);
            const updatedDrafts = drafts.filter(d => d.id !== draftData.id);
            localStorage.setItem('appointmentDrafts', JSON.stringify(updatedDrafts));
          }
        } catch (err) {
          console.error('Failed to delete draft:', err);
        }
      }
      
      // Navigate to appointment details or appointments list
      if (response.appointment?._id) {
        navigate(`/appointments/${response.appointment._id}`);
      } else {
        navigate('/appointments');
      }
      
    } catch (err) {
      console.error('Failed to book appointment:', err);
      setError(err.response?.data?.message || err.message || 'Failed to book appointment. Please try again.');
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

  // Draft saving functions
  const saveDraft = async () => {
    try {
      const draftId = draftData?.id || Date.now().toString();
      const draft = {
        id: draftId,
        patientId: user.id,
        currentStep,
        savedAt: new Date().toISOString(),
        ...formData
      };

      const savedDrafts = localStorage.getItem('appointmentDrafts');
      let drafts = savedDrafts ? JSON.parse(savedDrafts) : [];
      
      // Update existing draft or add new one
      const existingIndex = drafts.findIndex(d => d.id === draftId);
      if (existingIndex >= 0) {
        drafts[existingIndex] = draft;
      } else {
        drafts.push(draft);
      }
      
      localStorage.setItem('appointmentDrafts', JSON.stringify(drafts));
      return true;
    } catch (err) {
      console.error('Failed to save draft:', err);
      return false;
    }
  };

  const handleNavigation = (path) => {
    // Check if user has made progress and should save draft
    const hasProgress = currentStep > 1 || formData.doctorId || formData.symptoms;
    
    if (hasProgress && !draftData) {
      // Show draft save popup
      setPendingNavigation(path);
      setShowDraftPopup(true);
    } else {
      // Navigate directly
      navigate(path);
    }
  };

  const handleDraftSave = async () => {
    const saved = await saveDraft();
    if (saved && pendingNavigation) {
      navigate(pendingNavigation);
    }
    setShowDraftPopup(false);
    setPendingNavigation(null);
  };

  const handleDraftDiscard = () => {
    if (pendingNavigation) {
      navigate(pendingNavigation);
    }
    setShowDraftPopup(false);
    setPendingNavigation(null);
  };

  const handleDraftCancel = () => {
    setShowDraftPopup(false);
    setPendingNavigation(null);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderDoctorSelection();
      case 2:
        return renderSymptomAnalysis();
      case 3:
        return renderDateTimeSelection();
      case 4:
        return renderReviewConfirm();
      default:
        return null;
    }
  };

  const renderDoctorSelection = () => (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Select Doctor</h1>
        <p className="text-gray-600">Choose from our available healthcare professionals</p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search doctors by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="pl-10 pr-8 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
          >
            <option value="">All Specialties</option>
            <option value="general">General Medicine</option>
            <option value="cardiology">Cardiology</option>
            <option value="dermatology">Dermatology</option>
            <option value="neurology">Neurology</option>
          </select>
        </div>
      </div>

      {/* Doctor List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-12">
            <User className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No doctors found matching your criteria</p>
          </div>
        ) : (
          filteredDoctors.map((doctor) => (
            <motion.div
              key={doctor._id}
              className={`border rounded-lg p-6 cursor-pointer transition-all hover:shadow-lg ${
                formData.doctorId === doctor._id
                  ? 'border-primary-500 bg-primary-50 shadow-md'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleDoctorSelect(doctor)}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* Doctor Info */}
                  <div className="flex items-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xl mr-4">
                      {doctor.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 cursor-pointer hover:text-primary-600">
                        Dr. {doctor.name}
                      </h3>
                      <p className="text-gray-600">{doctor.specialty}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Clinic Info */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-1">MediIntel Clinic</h4>
                      <p className="text-gray-600 flex items-center">
                        <MapPin className="h-4 w-4 mr-2" />
                        123 Healthcare St, Medical City
                      </p>
                    </div>

                    {/* Bottom row with score, distance, insurance */}
                    <div className="flex items-center justify-end gap-6">
                      <div 
                        className="flex items-center cursor-pointer hover:text-primary-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          alert(`Score based on:\n- Patient Reviews: 4.${Math.floor(Math.random() * 9)}/5\n- Experience: ${Math.floor(Math.random() * 15) + 5} years\n- Success Rate: ${Math.floor(Math.random() * 10) + 90}%\n- Response Time: ${Math.floor(Math.random() * 30) + 10} mins`);
                        }}
                      >
                        <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center">
                          <Star className="h-4 w-4 mr-1" />
                          {doctor.score}
                        </span>
                        <Info className="h-4 w-4 ml-2 text-gray-400" />
                      </div>
                      
                      <span className="text-gray-600 font-medium">
                        📍 {doctor.distance} km
                      </span>
                      
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        doctor.insuranceAccepted 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {doctor.insuranceAccepted ? 'Accepted' : 'Not Accepted'}
                      </span>
                    </div>
                  </div>
                </div>

                {formData.doctorId === doctor._id && (
                  <CheckCircle className="h-8 w-8 text-primary-600 flex-shrink-0 ml-4" />
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );

  const renderSymptomAnalysis = () => (
    <div className="flex gap-8">
      {/* Main Content */}
      <div className="flex-1 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Symptom Analysis & Appointment Details</h1>
            <p className="text-gray-600">Help us understand your condition and appointment needs</p>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handlePrevious}
            className="btn btn-outline flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>
          <button
            onClick={handleNext}
            className="btn btn-primary flex items-center gap-2"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Symptom Analysis Section */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              Symptom Analysis *
            </label>
            
            {formData.symptomAnalysis ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-green-900 flex items-center text-lg">
                    <CheckCircle className="h-6 w-6 mr-2" />
                    Symptoms Analyzed Successfully
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowSymptomAnalyzer(true)}
                    className="text-green-600 hover:text-green-700 font-medium"
                  >
                    Edit Analysis
                  </button>
                </div>
                <p className="text-green-800 mb-3">{formData.symptoms}</p>
                {formData.symptomAnalysis.analysis?.summary && (
                  <div className="bg-green-100 rounded-lg p-4">
                    <p className="text-green-900 font-medium">AI Analysis Summary:</p>
                    <p className="text-green-800">{formData.symptomAnalysis.analysis.summary}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
                <div className="text-center">
                  <Activity className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-xl font-semibold text-gray-900 mb-3">Analyze Your Symptoms</h4>
                  <p className="text-gray-600 mb-6 text-lg">
                    Get AI-powered symptom analysis to help your doctor understand your condition better
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowSymptomAnalyzer(true)}
                    className="btn btn-primary btn-lg"
                  >
                    Start Symptom Analysis
                  </button>
                </div>
                
                <div className="mt-8 pt-8 border-t border-gray-300">
                  <h5 className="font-semibold text-gray-900 mb-3">Or Enter Symptoms Manually</h5>
                  <textarea
                    value={formData.symptoms}
                    onChange={(e) => handleInputChange('symptoms', e.target.value)}
                    rows={4}
                    placeholder="Describe your symptoms in detail..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Appointment Type */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              Appointment Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {appointmentTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <label
                    key={type.value}
                    className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                      formData.appointmentType === type.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="appointmentType"
                      value={type.value}
                      checked={formData.appointmentType === type.value}
                      onChange={(e) => handleInputChange('appointmentType', e.target.value)}
                      className="sr-only"
                    />
                    <Icon className="h-6 w-6 mr-3 text-gray-600" />
                    <span className="font-medium">{type.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Priority Level */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              Priority Level
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {priorityLevels.map((priority) => (
                <label
                  key={priority.value}
                  className={`text-center p-4 border rounded-lg cursor-pointer transition-all ${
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
                    onChange={(e) => handleInputChange('priority', e.target.value)}
                    className="sr-only"
                  />
                  <span className={`font-semibold ${priority.color}`}>
                    {priority.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Additional Notes */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              Additional Notes (Optional)
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              rows={4}
              placeholder="Any additional information you'd like to share with the doctor..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
            />
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <BookingSidebar
        currentStep={currentStep}
        formData={formData}
        doctors={doctors}
        appointmentTypes={appointmentTypes}
        priorityLevels={priorityLevels}
        user={user}
      />
    </div>
  );

  const renderDateTimeSelection = () => (
    <div className="flex gap-8">
      {/* Main Content */}
      <div className="flex-1 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Date & Time Selection</h1>
            <p className="text-gray-600">Choose your preferred appointment timing</p>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handlePrevious}
            className="btn btn-outline flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>
          <button
            onClick={handleNext}
            className="btn btn-primary flex items-center gap-2"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Urgency Selection */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              Appointment Urgency *
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {urgencyLevels.map((urgency) => (
                <label
                  key={urgency.value}
                  className={`p-6 border rounded-lg cursor-pointer transition-all text-center ${
                    formData.urgency === urgency.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="urgency"
                    value={urgency.value}
                    checked={formData.urgency === urgency.value}
                    onChange={(e) => handleInputChange('urgency', e.target.value)}
                    className="sr-only"
                  />
                  <div className="text-4xl mb-3">{urgency.icon}</div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">{urgency.label}</h4>
                  <p className="text-gray-600">{urgency.description}</p>
                </label>
              ))}
            </div>
          </div>

          {/* Date and Time Selection */}
          {formData.urgency !== 'emergency' && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Select Date & Time</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Date Selection */}
                <div>
                  <label className="block text-base font-medium text-gray-700 mb-3">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange('date', e.target.value)}
                    min={getTomorrowDate()}
                    max={getMaxDate()}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
                  />
                </div>

                {/* Time Range Selection */}
                <div>
                  <label className="block text-base font-medium text-gray-700 mb-3">
                    Preferred Time Range *
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">From</label>
                      <input
                        type="time"
                        value={formData.timeRange.from}
                        onChange={(e) => handleInputChange('timeRange', { ...formData.timeRange, from: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">To</label>
                      <input
                        type="time"
                        value={formData.timeRange.to}
                        onChange={(e) => handleInputChange('timeRange', { ...formData.timeRange, to: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Time Selection */}
              <div className="mt-6">
                <label className="block text-base font-medium text-gray-700 mb-3">
                  Or choose a common time slot
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Morning', from: '09:00', to: '12:00' },
                    { label: 'Afternoon', from: '13:00', to: '17:00' },
                    { label: 'Evening', from: '17:00', to: '20:00' },
                    { label: 'Flexible', from: '09:00', to: '20:00' }
                  ].map((slot) => (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => handleInputChange('timeRange', { from: slot.from, to: slot.to })}
                      className={`p-3 border rounded-lg text-center transition-all ${
                        formData.timeRange.from === slot.from && formData.timeRange.to === slot.to
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-medium">{slot.label}</div>
                      <div className="text-sm text-gray-600">{slot.from} - {slot.to}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Emergency Notice */}
          {formData.urgency === 'emergency' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <div className="flex items-center">
                <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
                <div>
                  <h4 className="text-lg font-semibold text-red-900">Emergency Appointment</h4>
                  <p className="text-red-800">
                    We'll schedule you for the earliest available time slot today. You'll receive confirmation within 30 minutes.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <BookingSidebar
        currentStep={currentStep}
        formData={formData}
        doctors={doctors}
        appointmentTypes={appointmentTypes}
        priorityLevels={priorityLevels}
        user={user}
      />
    </div>
  );

  const renderReviewConfirm = () => (
    <div className="flex gap-8">
      {/* Main Content */}
      <div className="flex-1 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Review & Confirm</h1>
            <p className="text-gray-600">Please review your appointment details before confirming</p>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handlePrevious}
            className="btn btn-outline flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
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

        <div className="space-y-8">
          {/* Appointment Summary */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Appointment Summary</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-medium text-gray-700">Doctor</p>
                <p className="text-lg text-gray-900">Dr. {formData.doctorName}</p>
                <p className="text-gray-600">{formData.doctorSpecialty}</p>
              </div>
              
              {formData.urgency !== 'emergency' && (
                <>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Date & Time</p>
                    <p className="text-lg text-gray-900">{new Date(formData.date).toLocaleDateString()}</p>
                    <p className="text-gray-600">{formData.timeRange.from} - {formData.timeRange.to}</p>
                  </div>
                </>
              )}
              
              <div>
                <p className="text-sm font-medium text-gray-700">Type & Priority</p>
                <p className="text-lg text-gray-900">{appointmentTypes.find(t => t.value === formData.appointmentType)?.label}</p>
                <p className="text-gray-600 capitalize">{formData.priority} priority</p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-700">Urgency</p>
                <p className="text-lg text-gray-900 capitalize">{formData.urgency}</p>
              </div>
            </div>

            {formData.symptoms && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-700 mb-2">Symptoms</p>
                <p className="text-gray-600">{formData.symptoms}</p>
              </div>
            )}

            {formData.notes && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-700 mb-2">Additional Notes</p>
                <p className="text-gray-600">{formData.notes}</p>
              </div>
            )}
          </div>

          {/* Patient Documents */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Patient Documents</h3>
            
            {/* Symptom Analysis Report */}
            {formData.symptomAnalysis && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <span className="font-medium text-green-900">Symptom Analysis Report</span>
                  <span className="ml-auto text-sm text-green-700">Auto-attached</span>
                </div>
              </div>
            )}

            {/* Document Attachment Options */}
            <div className="space-y-4">
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowDocumentModal(true)}
                  className="btn btn-outline flex items-center gap-2"
                >
                  <FileText className="h-5 w-5" />
                  Attach Documents
                </button>
                <button
                  type="button"
                  onClick={() => setShowDocumentModal(true)}
                  className="btn btn-outline flex items-center gap-2"
                >
                  <FileText className="h-5 w-5" />
                  Upload Documents
                </button>
              </div>

              {/* Selected Documents Display */}
              {selectedDocuments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-gray-900">Attached Documents ({selectedDocuments.length})</h4>
                  {selectedDocuments.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div>
                        <p className="font-medium text-blue-900">{doc.name}</p>
                        <p className="text-sm text-blue-700">{doc.type} • {doc.date}</p>
                      </div>
                      <button
                        onClick={() => setSelectedDocuments(prev => prev.filter(d => d.id !== doc.id))}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Important Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <div className="flex">
              <Info className="h-6 w-6 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900 mb-2">Important Information</h4>
                <ul className="text-blue-800 space-y-1">
                  <li>• Please arrive 10 minutes before your scheduled appointment</li>
                  <li>• Bring a valid ID and insurance card (if applicable)</li>
                  <li>• You'll receive a confirmation email shortly</li>
                  <li>• The doctor will review your symptoms and documents before the appointment</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <BookingSidebar
        currentStep={currentStep}
        formData={formData}
        doctors={doctors}
        appointmentTypes={appointmentTypes}
        priorityLevels={priorityLevels}
        user={user}
      />
    </div>
  );

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        {/* Back to Appointments Link */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={() => handleNavigation('/appointments')}
              className="inline-flex items-center text-gray-600 hover:text-primary-600 hover:underline transition-colors font-medium"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Appointments
            </button>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center">
              {[
                { step: 1, label: 'Doctor Selection' },
                { step: 2, label: 'Symptom Analysis' },
                { step: 3, label: 'Date & Time' },
                { step: 4, label: 'Review & Confirm' }
              ].map((item, index) => (
                <div key={item.step} className="flex items-center">
                  <div className="flex items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors ${
                        currentStep >= item.step
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {item.step}
                    </div>
                    <span className={`ml-2 font-medium hidden sm:block ${
                      currentStep >= item.step ? 'text-primary-600' : 'text-gray-500'
                    }`}>
                      {item.label}
                    </span>
                  </div>
                  {index < 3 && (
                    <div
                      className={`w-12 h-0.5 mx-4 transition-colors ${
                        currentStep > item.step ? 'bg-primary-600' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="max-w-7xl mx-auto">
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                <AlertCircle className="h-5 w-5 mr-2" />
                {error}
              </div>
            </div>
          </div>
        )}

        {/* Step Content */}
        <div className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {renderStepContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Symptom Analyzer Modal */}
      <Modal
        isOpen={showSymptomAnalyzer}
        onClose={() => setShowSymptomAnalyzer(false)}
        title="Symptom Analysis"
        maxWidth="max-w-6xl"
        showCloseButton={true}
      >
        <div className="p-6" style={{ minHeight: '500px' }}>
          <SymptomAnalyzer
            onAnalysisComplete={handleSymptomAnalysisComplete}
            initialSymptoms={formData.symptoms}
            appointmentMode={true}
            doctorId={formData.doctorId}
          />
        </div>
      </Modal>

      {/* Document Attachment Modal */}
      {showDocumentModal && (
        <DocumentAttachmentModal
          isOpen={showDocumentModal}
          onClose={() => setShowDocumentModal(false)}
          selectedDocuments={selectedDocuments}
          onDocumentsChange={setSelectedDocuments}
        />
      )}

      {/* Draft Save Popup */}
      <DraftSavePopup
        isOpen={showDraftPopup}
        onSave={handleDraftSave}
        onDiscard={handleDraftDiscard}
        onCancel={handleDraftCancel}
      />
    </>
  );
};

export default BookingFlow;
