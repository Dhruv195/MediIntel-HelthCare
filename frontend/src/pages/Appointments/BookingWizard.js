import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSelector } from 'react-redux';
import { 
  X,
  ChevronLeft,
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
  Upload,
  Plus
} from 'lucide-react';
import userService from '../../services/userService';
import appointmentService from '../../services/appointmentService';
import diagnosticService from '../../services/diagnosticService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import SymptomAnalyzer from '../../components/SymptomAnalyzer';
import BookingSidebar from './BookingSidebar';
import DocumentAttachmentModal from './DocumentAttachmentModal';
import Modal from '../../components/ui/Modal';

const BookingWizard = ({ isOpen, onClose, onComplete, draftData = null }) => {
  const { user } = useSelector((state) => state.auth);
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSymptomAnalyzer, setShowSymptomAnalyzer] = useState(false);
  const [showDraftDialog, setShowDraftDialog] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  
  // Data states
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [userDocuments, setUserDocuments] = useState([]);
  
  // Form data
  const [formData, setFormData] = useState({
    // Step 1 - Doctor Selection
    doctorId: '',
    doctorName: '',
    doctorSpecialty: '',
    clinicName: 'MediIntel Clinic', // Placeholder
    clinicAddress: '123 Healthcare St, Medical City', // Placeholder
    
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
    tentativeTime: '',
    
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

  // Load draft data or initialize
  useEffect(() => {
    if (draftData) {
      setFormData({ ...formData, ...draftData });
      setCurrentStep(draftData.currentStep || 1);
    }
    fetchDoctors();
    fetchUserDocuments();
  }, [draftData]); // eslint-disable-line react-hooks/exhaustive-deps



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

  const fetchUserDocuments = async () => {
    try {
      // Placeholder for user documents - would come from backend
      const mockDocuments = [
        { id: 1, name: 'Previous Blood Test Results', type: 'lab-report', date: '2024-01-15' },
        { id: 2, name: 'X-Ray Chest', type: 'imaging', date: '2024-01-10' },
        { id: 3, name: 'Prescription History', type: 'prescription', date: '2024-01-05' }
      ];
      setUserDocuments(mockDocuments);
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      // Calculate tentative time for step 3
      if (currentStep === 3 && formData.timeRange.from && formData.timeRange.to) {
        const selectedDoctor = doctors.find(d => d._id === formData.doctorId);
        const avgTime = selectedDoctor?.avgConsultationTime || 30;
        
        // Simple calculation for tentative time
        const fromTime = new Date(`2024-01-01T${formData.timeRange.from}`);
        const tentativeEnd = new Date(fromTime.getTime() + avgTime * 60000);
        
        setFormData(prev => ({
          ...prev,
          tentativeTime: `${formData.timeRange.from} - ${tentativeEnd.toTimeString().slice(0, 5)}`
        }));
      }
      
      setCurrentStep(currentStep + 1);
      setError(null);
      saveDraft(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
    setError(null);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDoctorSelect = (doctor) => {
    setFormData(prev => ({
      ...prev,
      doctorId: doctor._id,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty
    }));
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

  const handleDocumentToggle = (doc) => {
    setSelectedDocuments(prev => {
      const exists = prev.find(d => d.id === doc.id);
      if (exists) {
        return prev.filter(d => d.id !== doc.id);
      } else {
        return [...prev, doc];
      }
    });
  };

  const handleFileUpload = (files) => {
    // Mock file upload - would integrate with backend
    const newDocs = Array.from(files).map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      type: 'uploaded',
      date: new Date().toISOString().split('T')[0],
      file: file
    }));
    setSelectedDocuments(prev => [...prev, ...newDocs]);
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

  const saveDraft = (step = currentStep) => {
    try {
      const draftId = draftData?.id || Date.now().toString();
      const draft = {
        id: draftId,
        patientId: user.id,
        currentStep: step,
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
    } catch (err) {
      console.error('Failed to save draft:', err);
    }
  };

  const deleteDraft = () => {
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
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);

      // Prepare appointment data
      const appointmentDateTime = formData.urgency === 'emergency' 
        ? new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours from now for emergency
        : new Date(`${formData.date}T${formData.timeRange.from}`);

      const appointmentData = {
        doctorId: formData.doctorId,
        date: appointmentDateTime.toISOString(),
        duration: 30, // Default duration
        type: formData.appointmentType,
        priority: formData.priority,
        symptoms: formData.symptoms,
        notes: formData.notes || '',
        urgency: formData.urgency,
        timeWindow: formData.urgency === 'emergency' ? 'immediate' : 
                   `${formData.timeRange.from}-${formData.timeRange.to}`,
        diagnosticReportId: formData.diagnosticReportId || undefined,
        attachedDocuments: selectedDocuments.map(doc => doc.id)
      };

      // Remove undefined fields
      Object.keys(appointmentData).forEach(key => {
        if (appointmentData[key] === undefined) {
          delete appointmentData[key];
        }
      });

      const response = await appointmentService.createAppointment(appointmentData);
      
      // Delete draft after successful booking
      deleteDraft();
      
      // Call completion callback
      onComplete(response.appointment);
      
    } catch (err) {
      console.error('Failed to book appointment:', err);
      setError(err.message || 'Failed to book appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseWithDraftCheck = () => {
    if (currentStep > 1 && !draftData) {
      setShowDraftDialog(true);
    } else {
      onClose();
    }
  };

  const handleSaveAndClose = () => {
    saveDraft();
    setShowDraftDialog(false);
    onClose();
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
    <motion.div
      key="step1"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Select Doctor</h2>
        <p className="text-gray-600">Choose from our available healthcare professionals</p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search doctors by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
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
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-8">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500">No doctors found matching your criteria</p>
          </div>
        ) : (
          filteredDoctors.map((doctor) => (
            <motion.div
              key={doctor._id}
              className={`border rounded-lg p-4 cursor-pointer transition-all hover:shadow-md ${
                formData.doctorId === doctor._id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleDoctorSelect(doctor)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* Doctor Info */}
                  <div className="mb-3">
                    <h3 className="font-semibold text-gray-900 cursor-pointer hover:text-primary-600">
                      Dr. {doctor.name}
                    </h3>
                    <p className="text-sm text-gray-600">{doctor.specialty}</p>
                  </div>

                  {/* Clinic Info */}
                  <div className="mb-3">
                    <p className="font-medium text-gray-800">{formData.clinicName}</p>
                    <p className="text-sm text-gray-600 flex items-center">
                      <MapPin className="h-4 w-4 mr-1" />
                      {formData.clinicAddress}
                    </p>
                  </div>

                  {/* Bottom row with score, distance, insurance */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      <div 
                        className="flex items-center cursor-pointer hover:text-primary-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          alert(`Score based on:\n- Patient Reviews: 4.${Math.floor(Math.random() * 9)}/5\n- Experience: ${Math.floor(Math.random() * 15) + 5} years\n- Success Rate: ${Math.floor(Math.random() * 10) + 90}%\n- Response Time: ${Math.floor(Math.random() * 30) + 10} mins`);
                        }}
                      >
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium flex items-center">
                          <Star className="h-3 w-3 mr-1" />
                          {doctor.score}
                        </span>
                        <Info className="h-3 w-3 ml-1 text-gray-400" />
                      </div>
                      
                      <span className="text-gray-600">
                        📍 {doctor.distance} km
                      </span>
                      
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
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
                  <CheckCircle className="h-6 w-6 text-primary-600 flex-shrink-0" />
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Selected Doctor Display */}
      {formData.doctorId && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-3">
          <p className="text-sm text-primary-800">
            <strong>Selected:</strong> Dr. {formData.doctorName} - {formData.doctorSpecialty}
          </p>
        </div>
      )}
    </motion.div>
  );

  const renderSymptomAnalysis = () => (
    <motion.div
      key="step2"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Symptom Analysis & Appointment Details</h2>
        <p className="text-gray-600">Help us understand your condition and appointment needs</p>
      </div>

      {/* Symptom Analysis Section */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Symptom Analysis *
        </label>
        
        {formData.symptomAnalysis ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-green-900 flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                Symptoms Analyzed
              </h4>
              <button
                type="button"
                onClick={() => setShowSymptomAnalyzer(true)}
                className="text-green-600 hover:text-green-700 text-sm font-medium"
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
                value={formData.symptoms}
                onChange={(e) => handleInputChange('symptoms', e.target.value)}
                rows={3}
                placeholder="Describe your symptoms in detail..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        )}
      </div>

      {/* Appointment Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Appointment Type
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {appointmentTypes.map((type) => {
            const Icon = type.icon;
            return (
              <label
                key={type.value}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${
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
                <Icon className="h-5 w-5 mr-3 text-gray-600" />
                <span className="text-sm font-medium">{type.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Priority Level */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Priority Level
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {priorityLevels.map((priority) => (
            <label
              key={priority.value}
              className={`text-center p-3 border rounded-lg cursor-pointer transition-all ${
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
              <span className={`text-sm font-medium ${priority.color}`}>
                {priority.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Additional Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Additional Notes (Optional)
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          rows={3}
          placeholder="Any additional information you'd like to share with the doctor..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>
    </motion.div>
  );

  const renderDateTimeSelection = () => (
    <motion.div
      key="step3"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Date & Time Selection</h2>
        <p className="text-gray-600">Choose your preferred appointment timing</p>
      </div>

      {/* Urgency Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Appointment Urgency *
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {urgencyLevels.map((urgency) => (
            <label
              key={urgency.value}
              className={`p-4 border rounded-lg cursor-pointer transition-all text-center ${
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
              <div className="text-2xl mb-2">{urgency.icon}</div>
              <h4 className="font-semibold text-gray-900 mb-1">{urgency.label}</h4>
              <p className="text-sm text-gray-600">{urgency.description}</p>
            </label>
          ))}
        </div>
      </div>

      {/* Date Selection */}
      {formData.urgency !== 'emergency' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Date *
          </label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => handleInputChange('date', e.target.value)}
            min={getTomorrowDate()}
            max={getMaxDate()}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      )}

      {/* Time Range Selection */}
      {formData.urgency !== 'emergency' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Time Range *
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
              <input
                type="time"
                value={formData.timeRange.from}
                onChange={(e) => handleInputChange('timeRange', { ...formData.timeRange, from: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
              <input
                type="time"
                value={formData.timeRange.to}
                onChange={(e) => handleInputChange('timeRange', { ...formData.timeRange, to: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tentative Time Display */}
      {formData.urgency === 'emergency' ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
            <div>
              <h4 className="font-semibold text-red-900">Emergency Appointment</h4>
              <p className="text-red-800 text-sm">
                We'll schedule you for the earliest available time slot today. You'll receive confirmation within 30 minutes.
              </p>
            </div>
          </div>
        </div>
      ) : formData.tentativeTime && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-1">Tentative Appointment Time</h4>
          <p className="text-blue-800 text-sm">
            Based on Dr. {formData.doctorName}'s average consultation time: <strong>{formData.tentativeTime}</strong>
          </p>
          <p className="text-blue-700 text-xs mt-1">
            *Final time will be confirmed by the doctor
          </p>
        </div>
      )}
    </motion.div>
  );

  const renderReviewConfirm = () => (
    <motion.div
      key="step4"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Review & Confirm</h2>
        <p className="text-gray-600">Please review your appointment details before confirming</p>
      </div>

      {/* Appointment Summary */}
      <div className="bg-gray-50 rounded-lg p-6 space-y-4">
        <h3 className="font-semibold text-gray-900 mb-4">Appointment Summary</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-medium text-gray-700">Doctor</p>
            <p className="text-gray-900">Dr. {formData.doctorName}</p>
            <p className="text-sm text-gray-600">{formData.doctorSpecialty}</p>
          </div>
          
          {formData.urgency !== 'emergency' && (
            <>
              <div>
                <p className="text-sm font-medium text-gray-700">Date & Time</p>
                <p className="text-gray-900">{new Date(formData.date).toLocaleDateString()}</p>
                <p className="text-sm text-gray-600">{formData.tentativeTime}</p>
              </div>
            </>
          )}
          
          <div>
            <p className="text-sm font-medium text-gray-700">Type & Priority</p>
            <p className="text-gray-900">{appointmentTypes.find(t => t.value === formData.appointmentType)?.label}</p>
            <p className="text-sm text-gray-600 capitalize">{formData.priority} priority</p>
          </div>
          
          <div>
            <p className="text-sm font-medium text-gray-700">Urgency</p>
            <p className="text-gray-900 capitalize">{formData.urgency}</p>
          </div>
        </div>

        {formData.symptoms && (
          <div className="pt-4 border-t border-gray-200">
            <p className="text-sm font-medium text-gray-700 mb-1">Symptoms</p>
            <p className="text-sm text-gray-600">{formData.symptoms}</p>
          </div>
        )}

        {formData.notes && (
          <div className="pt-4 border-t border-gray-200">
            <p className="text-sm font-medium text-gray-700 mb-1">Additional Notes</p>
            <p className="text-sm text-gray-600">{formData.notes}</p>
          </div>
        )}
      </div>

      {/* Patient Documents */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Patient Documents</h3>
        
        {/* Symptom Analysis Report */}
        {formData.symptomAnalysis && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
              <span className="text-sm font-medium text-green-900">Symptom Analysis Report</span>
              <span className="ml-auto text-xs text-green-700">Auto-attached</span>
            </div>
          </div>
        )}

        {/* Document Summary and Actions */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm text-gray-600">
              {selectedDocuments.length > 0 ? (
                <>
                  <span className="font-medium text-gray-900">{selectedDocuments.length} document{selectedDocuments.length !== 1 ? 's' : ''}</span> selected
                </>
              ) : (
                'No documents attached'
              )}
            </p>
            {selectedDocuments.length > 0 && (
              <div className="mt-1 text-xs text-gray-500">
                Your medical history and documents will be shared with the selected doctor
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowDocumentModal(true)}
              className="btn btn-sm btn-outline flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Attach Documents
            </button>
            {selectedDocuments.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDocumentModal(true)}
                className="btn btn-sm btn-primary flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload Documents
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Important Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <Info className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-900 mb-1">Important Information</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Please arrive 10 minutes before your scheduled appointment</li>
              <li>• Bring a valid ID and insurance card (if applicable)</li>
              <li>• You'll receive a confirmation email shortly</li>
              <li>• The doctor will review your symptoms and documents before the appointment</li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Modal */}
        <motion.div
          className="bg-white rounded-lg w-full max-w-7xl max-h-[90vh] overflow-hidden flex"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
        >
          {/* Sidebar */}
          <BookingSidebar
            currentStep={currentStep}
            formData={formData}
            doctors={doctors}
            appointmentTypes={appointmentTypes}
            priorityLevels={priorityLevels}
          />

          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Book Appointment</h1>
                <p className="text-gray-600">Step {currentStep} of 4</p>
              </div>
              <button
                onClick={handleCloseWithDraftCheck}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-6 w-6 text-gray-600" />
              </button>
            </div>

            {/* Progress Steps */}
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                {[
                  { step: 1, label: 'Doctor Selection' },
                  { step: 2, label: 'Symptom Analysis' },
                  { step: 3, label: 'Date & Time' },
                  { step: 4, label: 'Review & Confirm' }
                ].map((item, index) => (
                  <div key={item.step} className="flex-1 flex items-center">
                    <div className="flex items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                          currentStep >= item.step
                            ? 'bg-primary-600 text-white'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {item.step}
                      </div>
                      <span className={`ml-2 text-sm font-medium hidden sm:block ${
                        currentStep >= item.step ? 'text-primary-600' : 'text-gray-500'
                      }`}>
                        {item.label}
                      </span>
                    </div>
                    {index < 3 && (
                      <div
                        className={`flex-1 h-0.5 mx-4 transition-colors ${
                          currentStep > item.step ? 'bg-primary-600' : 'bg-gray-200'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mx-6 mt-4">
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  {error}
                </div>
              </div>
            )}

            {/* Step Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                {renderStepContent()}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200">
              <button
                onClick={currentStep === 1 ? handleCloseWithDraftCheck : handlePrevious}
                className="btn btn-outline flex items-center gap-2"
              >
                {currentStep === 1 ? (
                  <>
                    <X className="h-5 w-5" />
                    Cancel
                  </>
                ) : (
                  <>
                    <ChevronLeft className="h-5 w-5" />
                    Previous
                  </>
                )}
              </button>

              {currentStep < 4 ? (
                <button
                  onClick={handleNext}
                  className="btn btn-primary flex items-center gap-2"
                >
                  Next
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : (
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
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Symptom Analyzer Modal */}
      <Modal
        isOpen={showSymptomAnalyzer}
        onClose={() => setShowSymptomAnalyzer(false)}
        title="Symptom Analysis"
        maxWidth="max-w-6xl"
        showCloseButton={true}
      >
        <div className="p-6">
          <SymptomAnalyzer
            onAnalysisComplete={handleSymptomAnalysisComplete}
            initialSymptoms={formData.symptoms}
            appointmentMode={true}
            doctorId={formData.doctorId}
          />
        </div>
      </Modal>

      {/* Draft Save Dialog */}
      <Modal
        isOpen={showDraftDialog}
        onClose={() => setShowDraftDialog(false)}
        title="Save as Draft?"
        maxWidth="max-w-md"
        showCloseButton={false}
      >
        <div className="p-6">
          <p className="text-gray-600 mb-6">
            You have unsaved changes. Would you like to save this booking as a draft so you can continue later?
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowDraftDialog(false);
                onClose();
              }}
              className="btn btn-outline flex-1"
            >
              Don't Save
            </button>
            <button
              onClick={handleSaveAndClose}
              className="btn btn-primary flex-1"
            >
              Save Draft
            </button>
          </div>
        </div>
      </Modal>

      {/* Document Attachment Modal */}
      {showDocumentModal && (
        <DocumentAttachmentModal
          onClose={() => setShowDocumentModal(false)}
          selectedDocuments={selectedDocuments}
          onDocumentsChange={setSelectedDocuments}
        />
      )}
    </>
  );
};

export default BookingWizard;
