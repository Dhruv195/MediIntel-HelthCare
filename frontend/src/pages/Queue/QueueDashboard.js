import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Clock, CheckCircle, UserCheck, AlertCircle,
  RefreshCw, Phone, ChevronRight, Stethoscope,
  Activity, Timer, Search
} from 'lucide-react';
import toast from 'react-hot-toast';
import visitService from '../../services/visitService';
import { useSelector } from 'react-redux';

const QueueDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const [queue, setQueue] = useState({
    current: null,
    waiting: [],
    completed: [],
    stats: {
      total: 0,
      waiting: 0,
      completed: 0,
      avgWaitTime: 0,
      avgConsultationTime: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [viewMode, setViewMode] = useState('overall'); // 'overall' or 'doctor-specific'
  const refreshIntervalRef = useRef(null);
  
  // Modal states
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [modalTab, setModalTab] = useState('details'); // 'details', 'prescription', 'vitals', 'notes'

  // Determine default view mode based on user role
  const canViewAllQueues = ['admin', 'receptionist', 'nurse'].includes(user?.role) ||
    (user?.role === 'doctor' && ['super_admin', 'admin'].includes(user?.organizationInfo?.organizationRole));

  useEffect(() => {
    // Set default view mode based on user role
    if (user?.role === 'doctor' && !canViewAllQueues && user._id) {
      setViewMode('doctor-specific');
      setSelectedDoctor(user._id);
    }
    
    fetchDoctors();
    fetchQueue();
    
    // Auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      fetchQueue(true);
    }, 30000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctor, user]);

  const fetchDoctors = async () => {
    try {
      // Import patientService to get doctors list
      const { default: patientService } = await import('../../services/patientService');
      const response = await patientService.getClinicDoctors();
      setDoctors(response.doctors || []);
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
    }
  };

  useEffect(() => {
    // Show notification for new token
    if (location.state?.newToken) {
      toast.success(`Token ${location.state.newToken} generated for ${location.state.patientName}`, {
        duration: 5000,
        icon: '🎫'
      });
    }
  }, [location.state]);

  const fetchQueue = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const params = {};
      // Only add doctorId if it's a valid value
      if (selectedDoctor && selectedDoctor !== 'undefined' && selectedDoctor !== 'null') {
        params.doctorId = selectedDoctor;
      }

      console.log('🔄 Fetching queue with params:', params, 'selectedDoctor:', selectedDoctor);
      const response = await visitService.getTodayQueue(params);
      console.log('✅ Queue response:', response);
      setQueue(response);
    } catch (error) {
      console.error('❌ Failed to fetch queue:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        response: error.response?.data
      });
      toast.error(`Failed to load queue: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCallNext = async () => {
    try {
      // Check if there are any waiting patients
      const validWaitingPatients = queue.waiting.filter(visit => visit.patient);
      
      if (validWaitingPatients.length === 0) {
        toast.info('No patients waiting in queue');
        return;
      }

      // Check if there's already a current patient
      if (queue.current && queue.current.patient) {
        toast.error('Complete current consultation before calling next patient');
        return;
      }

      const response = await visitService.callNextPatient(selectedDoctor);
      
      if (response.called) {
        const patientName = response.patient?.patient?.name || response.patient?.name || 'Patient';
        toast.success(`Called ${patientName} - Token ${response.tokenNumber}`, {
          duration: 5000,
          icon: '📢'
        });
        fetchQueue();
      } else {
        toast.info(response.message || 'No patients available to call');
      }
    } catch (error) {
      console.error('Failed to call next patient:', error);
      toast.error('Failed to call next patient');
      // Refresh queue to ensure data consistency
      fetchQueue();
    }
  };

  const handleStatusUpdate = async (visitId, status) => {
    try {
      if (status === 'completed') {
        // Use the improved complete consultation endpoint
        await visitService.completeConsultation(visitId, {
          fees: { total: 500 }, // Default fee - can be customized later
          diagnosis: 'Consultation completed',
          notes: 'Visit completed via queue management'
        });
      } else {
        // Use regular status update for other statuses
        await visitService.updateVisitStatus(visitId, status);
      }
      
      const statusMessages = {
        'with_doctor': 'Patient consultation started',
        'completed': 'Consultation completed successfully',
        'cancelled': 'Visit cancelled'
      };
      
      toast.success(statusMessages[status] || 'Status updated');
      fetchQueue();
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
    }
  };

  const filteredWaiting = queue.waiting.filter(visit => {
    if (!searchTerm) return true;
    if (!visit.patient) return false; // Filter out visits with null patients
    const patient = visit.patient;
    return (
      (patient.name && patient.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (patient.phone && patient.phone.includes(searchTerm)) ||
      (visit.tokenNumber && visit.tokenNumber.includes(searchTerm))
    );
  });

  const QueueCard = ({ visit, status }) => {
    // Safety check for null/deleted patient
    if (!visit || !visit.patient) {
      return (
        <motion.div
          className="bg-red-50 border-2 border-red-200 rounded-xl shadow-lg p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <div className="text-red-600 text-center">
            <AlertCircle className="h-8 w-8 mx-auto mb-2" />
            <p className="font-medium">Patient Data Missing</p>
            <p className="text-sm">This visit has invalid patient reference</p>
            <button
              onClick={() => fetchQueue()}
              className="mt-2 px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
            >
              Refresh Queue
            </button>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`bg-white rounded-xl shadow-lg p-4 border-2 ${
          status === 'current' ? 'border-blue-500 bg-blue-50' : 
          status === 'waiting' ? 'border-gray-200 hover:border-blue-300' : 
          'border-green-200 bg-green-50'
        } transition-all duration-200`}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center">
            <div className={`text-3xl font-bold mr-3 ${
              status === 'current' ? 'text-blue-600' : 
              status === 'waiting' ? 'text-gray-600' : 
              'text-green-600'
            }`}>
              #{visit.tokenNumber}
            </div>
            <div>
              <h3 className="font-semibold text-lg">{visit.patient?.name || 'Unknown Patient'}</h3>
              <p className="text-sm text-gray-600">
                {visit.patient?.age || '?'}y, {
                  visit.patient?.gender === 'male' ? 'M' : 
                  visit.patient?.gender === 'female' ? 'F' : 
                  visit.patient?.gender || '?'
                }
              </p>
            </div>
          </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">
            {new Date(visit.visitDate).toLocaleTimeString('en-IN', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </p>
          {visit.waitingTime > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Wait: {visit.waitingTime}m
            </p>
          )}
        </div>
      </div>

      <div className="mb-3">
        <p className="text-sm text-gray-700">
          <strong>Symptoms:</strong> {visit.chiefComplaints || 'Not specified'}
        </p>
        <div className="flex items-center justify-between mt-1">
          <p className="text-sm text-gray-600">
            <Phone className="inline h-3 w-3 mr-1" />
            {visit.patient?.phone || 'N/A'}
          </p>
          {visit.patient?._id && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/patient/${visit.patient._id}`);
              }}
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              View History
            </button>
          )}
        </div>
      </div>

      {status === 'waiting' && (
        <div className="flex justify-end space-x-2">
          <button
            onClick={() => handleStatusUpdate(visit._id, 'with_doctor')}
            className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center"
          >
            <UserCheck className="h-4 w-4 mr-1" />
            Start
          </button>
          <button
            onClick={() => handleStatusUpdate(visit._id, 'cancelled')}
            className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ALWAYS show buttons for current patient */}
      {status === 'current' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-blue-600">
              <Activity className="h-4 w-4 mr-1 animate-pulse" />
              <span className="text-sm font-medium">In Consultation</span>
            </div>
          </div>
          <div className="flex justify-between space-x-2">
            <button
              onClick={() => {
                setSelectedPatient(visit);
                setShowPatientModal(true);
                setModalTab('details');
              }}
              className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200 transition-colors flex items-center"
            >
              <Stethoscope className="h-4 w-4 mr-1" />
              View Details
            </button>
            <button
              onClick={() => handleStatusUpdate(visit._id, 'completed')}
              className="px-3 py-1 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors flex items-center"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Complete
            </button>
          </div>
        </div>
      )}

      {/* Also show buttons for any patient with 'with_doctor' status */}
      {status === 'waiting' && visit.status === 'with_doctor' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-blue-600">
              <Activity className="h-4 w-4 mr-1 animate-pulse" />
              <span className="text-sm font-medium">In Consultation</span>
            </div>
          </div>
          <div className="flex justify-between space-x-2">
            <button
              onClick={() => {
                setSelectedPatient(visit);
                setShowPatientModal(true);
                setModalTab('details');
              }}
              className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200 transition-colors flex items-center"
            >
              <Stethoscope className="h-4 w-4 mr-1" />
              View Details
            </button>
            <button
              onClick={() => handleStatusUpdate(visit._id, 'completed')}
              className="px-3 py-1 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors flex items-center"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Complete
            </button>
          </div>
        </div>
      )}



      {status === 'completed' && (
        <div className="flex justify-between items-center">
          <div className="flex items-center text-green-600">
            <CheckCircle className="h-4 w-4 mr-1" />
            <span className="text-sm font-medium">Completed</span>
          </div>
          {visit.consultationDuration && (
            <span className="text-sm text-gray-600">
              Duration: {visit.consultationDuration}m
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
  };

  // Patient Details Modal Component
  const PatientDetailsModal = ({ visit, isOpen, onClose, initialTab = 'details' }) => {
    const [activeTab, setActiveTab] = useState(initialTab);
    const [prescription, setPrescription] = useState('');
    const [vitals, setVitals] = useState({
      bloodPressure: '',
      temperature: '',
      heartRate: '',
      weight: '',
      height: ''
    });
    const [notes, setNotes] = useState('');
    const [followUpDate, setFollowUpDate] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [paymentNotes, setPaymentNotes] = useState('');
    const [documents, setDocuments] = useState([]);
    const [loadingDocuments, setLoadingDocuments] = useState(false);

    // Update activeTab when initialTab changes
    useEffect(() => {
      setActiveTab(initialTab);
    }, [initialTab]);

    // Fetch documents when modal opens
    useEffect(() => {
      if (isOpen && visit?._id) {
        fetchDocuments();
      }
    }, [isOpen, visit?._id]);

    const fetchDocuments = async () => {
      if (!visit?._id) return;
      
      setLoadingDocuments(true);
      try {
        // Import documentService dynamically
        const { default: documentService } = await import('../../services/documentService');
        const response = await documentService.getVisitDocuments(visit._id);
        setDocuments(response.documents || []);
      } catch (error) {
        console.error('Error fetching documents:', error);
        setDocuments([]);
      } finally {
        setLoadingDocuments(false);
      }
    };

    const handleDeleteDocument = async (documentId) => {
      try {
        // Import documentService dynamically
        const { default: documentService } = await import('../../services/documentService');
        await documentService.deleteDocument(documentId);
        toast.success('Document deleted successfully');
        
        // Refresh documents list
        fetchDocuments();
      } catch (error) {
        console.error('Error deleting document:', error);
        toast.error('Failed to delete document');
      }
    };

    const handleDocumentUpload = async (event) => {
      const files = event.target.files;
      if (!files || files.length === 0) return;

      try {
        // Import documentService dynamically
        const { default: documentService } = await import('../../services/documentService');
        
        for (let file of files) {
          const formData = new FormData();
          formData.append('document', file);
          formData.append('visitId', visit._id);
          formData.append('documentType', 'visit_document');
          formData.append('title', file.name);

          await documentService.uploadDocument(formData);
        }
        
        toast.success(`${files.length} document(s) uploaded successfully`);
        
        // Refresh documents list
        fetchDocuments();
        
        // Clear the input
        event.target.value = '';
      } catch (error) {
        console.error('Error uploading documents:', error);
        toast.error('Failed to upload documents');
      }
    };

    if (!isOpen || !visit || !visit.patient) return null;

    const handleSavePrescription = async () => {
      try {
        // Convert prescription text to proper format
        const medicinesList = prescription.split('\n').filter(line => line.trim()).map(line => ({
          name: line.trim(),
          dosage: '',
          frequency: '',
          duration: '',
          instructions: ''
        }));
        
        await visitService.updatePrescription(visit._id, {
          medicines: medicinesList,
          tests: []
        });
        toast.success('Prescription saved successfully');
        // Don't clear prescription - let user see what they saved
      } catch (error) {
        console.error('Prescription save error:', error);
        toast.error('Failed to save prescription');
      }
    };

    const handleSaveVitals = async () => {
      try {
        await visitService.updateVitals(visit._id, vitals);
        toast.success('Vitals saved successfully');
      } catch (error) {
        console.error('Vitals save error:', error);
        toast.error('Failed to save vitals');
      }
    };

    const handleSaveNotes = async () => {
      try {
        await visitService.updateNotes(visit._id, {
          examination: notes
        });
        toast.success('Notes saved successfully');
        // Don't clear notes - let user see what they saved
      } catch (error) {
        console.error('Notes save error:', error);
        toast.error('Failed to save notes');
      }
    };

    const handleScheduleFollowUp = async () => {
      try {
        await visitService.scheduleFollowUp(visit._id, followUpDate);
        toast.success('Follow-up scheduled');
        setFollowUpDate('');
      } catch (error) {
        toast.error('Failed to schedule follow-up');
      }
    };

    const handleUpdatePayment = async () => {
      try {
        // Use the correct API endpoint format with full URL
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1'}/visits/${visit._id}/payment`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          },
          body: JSON.stringify({
            paymentStatus: 'paid',
            paymentMethod: paymentMethod,
            notes: paymentNotes
          })
        });

        if (!response.ok) {
          throw new Error(`Payment update failed: ${response.statusText}`);
        }

        await response.json();
        toast.success('Payment marked as paid successfully');
        setPaymentMethod('cash');
        setPaymentNotes('');
        
        // Refresh the queue to update payment status
        if (typeof fetchQueue === 'function') {
          fetchQueue();
        }
      } catch (error) {
        console.error('Payment update error:', error);
        toast.error(`Failed to update payment status: ${error.message}`);
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Modal Header */}
          <div className="bg-blue-600 text-white p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Patient Details</h2>
                <p className="text-blue-100">
                  #{visit.tokenNumber} - {visit.patient.name}
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'details', label: 'Patient Details', icon: '👤' },
                { id: 'prescription', label: 'Prescription', icon: '💊' },
                { id: 'vitals', label: 'Vitals', icon: '🫀' },
                { id: 'notes', label: 'Notes', icon: '📝' },
                { id: 'documents', label: 'Documents', icon: '📄' },
                { id: 'payment', label: 'Payment', icon: '💳' },
                { id: 'followup', label: 'Follow-up', icon: '📅' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            {activeTab === 'details' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Name</label>
                    <p className="mt-1 text-sm text-gray-900">{visit.patient.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone</label>
                    <p className="mt-1 text-sm text-gray-900">{visit.patient.phone}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Age</label>
                    <p className="mt-1 text-sm text-gray-900">{visit.patient.age} years</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Gender</label>
                    <p className="mt-1 text-sm text-gray-900 capitalize">{visit.patient.gender}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Chief Complaints</label>
                  <p className="mt-1 text-sm text-gray-900">{visit.chiefComplaints}</p>
                </div>
              </div>
            )}

            {activeTab === 'prescription' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prescription
                  </label>
                  <textarea
                    value={prescription}
                    onChange={(e) => setPrescription(e.target.value)}
                    rows={8}
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter prescription details..."
                  />
                </div>
                <button
                  onClick={handleSavePrescription}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Prescription
                </button>
              </div>
            )}

            {activeTab === 'vitals' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Blood Pressure</label>
                    <input
                      type="text"
                      value={vitals.bloodPressure}
                      onChange={(e) => setVitals({...vitals, bloodPressure: e.target.value})}
                      className="mt-1 w-full border border-gray-300 rounded-lg p-2"
                      placeholder="120/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Temperature (°F)</label>
                    <input
                      type="text"
                      value={vitals.temperature}
                      onChange={(e) => setVitals({...vitals, temperature: e.target.value})}
                      className="mt-1 w-full border border-gray-300 rounded-lg p-2"
                      placeholder="98.6"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Heart Rate (bpm)</label>
                    <input
                      type="text"
                      value={vitals.heartRate}
                      onChange={(e) => setVitals({...vitals, heartRate: e.target.value})}
                      className="mt-1 w-full border border-gray-300 rounded-lg p-2"
                      placeholder="72"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Weight (kg)</label>
                    <input
                      type="text"
                      value={vitals.weight}
                      onChange={(e) => setVitals({...vitals, weight: e.target.value})}
                      className="mt-1 w-full border border-gray-300 rounded-lg p-2"
                      placeholder="70"
                    />
                  </div>
                </div>
                <button
                  onClick={handleSaveVitals}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Vitals
                </button>
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Clinical Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={8}
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter clinical notes..."
                  />
                </div>
                <button
                  onClick={handleSaveNotes}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Notes
                </button>
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-gray-900">Documents</h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-500">
                      {documents.length} document(s)
                    </span>
                    <input
                      type="file"
                      id="document-upload"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={handleDocumentUpload}
                      className="hidden"
                    />
                    <button
                      onClick={() => document.getElementById('document-upload').click()}
                      className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      Upload
                    </button>
                  </div>
                </div>
                
                {loadingDocuments ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : documents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p>No documents found for this visit</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div 
                        key={doc._id} 
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="text-blue-600">
                            📄
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {doc.originalName || doc.filename || 'Document'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {doc.fileType || 'Unknown type'} • 
                              {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : 'Unknown date'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {doc.fileUrl && (
                            <button
                              onClick={() => window.open(doc.fileUrl, '_blank')}
                              className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                            >
                              View
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this document?')) {
                                handleDeleteDocument(doc._id);
                              }
                            }}
                            className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'payment' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Consultation Fee</label>
                    <p className="mt-1 text-lg font-semibold text-gray-900">
                      ₹{visit.fees?.consultationFee || visit.fees?.total || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Payment Status</label>
                    <p className={`mt-1 text-sm font-medium ${
                      visit.paymentStatus === 'completed' ? 'text-green-600' : 
                      visit.paymentStatus === 'partial' ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {visit.paymentStatus === 'completed' ? '✅ Paid' : 
                       visit.paymentStatus === 'partial' ? '🔄 Partial' : '❌ Pending'}
                    </p>
                  </div>
                </div>
                
                {visit.paymentStatus !== 'completed' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                      <select 
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                        <option value="upi">UPI</option>
                        <option value="net_banking">Net Banking</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Payment Notes (Optional)</label>
                      <textarea
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        rows={2}
                        className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                        placeholder="Add payment notes..."
                      />
                    </div>
                    <button
                      onClick={handleUpdatePayment}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Mark as Paid
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'followup' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={handleScheduleFollowUp}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Schedule Follow-up
                </button>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="bg-gray-50 px-6 py-4 flex justify-between items-center">
            <button
              onClick={() => handleStatusUpdate(visit._id, 'completed')}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Complete Consultation
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Queue Management</h1>
            <p className="text-gray-600 mt-1">
              {new Date().toLocaleDateString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {/* View Mode Toggle - Only for admin/receptionist */}
            {canViewAllQueues && (
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">View:</label>
                <select
                  value={viewMode}
                  onChange={(e) => {
                    setViewMode(e.target.value);
                    if (e.target.value === 'overall') {
                      setSelectedDoctor('');
                    }
                  }}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="overall">Overall Queue</option>
                  <option value="doctor-specific">Doctor Specific</option>
                </select>
              </div>
            )}
            
            {/* Doctor Filter - Show when in doctor-specific mode or for admin/receptionist */}
            {(viewMode === 'doctor-specific' || canViewAllQueues) && (
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Doctor:</label>
                <select
                  value={selectedDoctor}
                  onChange={(e) => setSelectedDoctor(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                  disabled={user?.role === 'doctor' && !canViewAllQueues}
                >
                  {canViewAllQueues && <option value="">All Doctors</option>}
                  {doctors.map(doctor => (
                    <option key={doctor._id} value={doctor._id}>
                      Dr. {doctor.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <button
              onClick={() => fetchQueue(true)}
              disabled={refreshing}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {user?.role === 'doctor' && (
              <button
                onClick={handleCallNext}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center"
              >
                <ChevronRight className="h-5 w-5 mr-2" />
                Call Next
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-white rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Today</p>
              <p className="text-2xl font-bold text-gray-900">{queue.stats.total}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-yellow-50 rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Waiting</p>
              <p className="text-2xl font-bold text-yellow-600">{queue.stats.waiting}</p>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-green-50 rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Completed</p>
              <p className="text-2xl font-bold text-green-600">{queue.stats.completed}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-purple-50 rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Avg Wait</p>
              <p className="text-2xl font-bold text-purple-600">{queue.stats.avgWaitTime}m</p>
            </div>
            <Timer className="h-8 w-8 text-purple-500" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-blue-50 rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Avg Duration</p>
              <p className="text-2xl font-bold text-blue-600">{queue.stats.avgConsultationTime}m</p>
            </div>
            <Activity className="h-8 w-8 text-blue-500" />
          </div>
        </motion.div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone or token..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={selectedDoctor}
            onChange={(e) => setSelectedDoctor(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Doctors</option>
            {/* TODO: Fetch and map doctors */}
          </select>
        </div>
      </div>

      {/* Queue Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Patient */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <Stethoscope className="h-6 w-6 mr-2 text-blue-600" />
            Current Patient
          </h2>
          {queue.current ? (
            <QueueCard visit={queue.current} status="current" />
          ) : (
            <div className="bg-gray-100 rounded-xl p-8 text-center">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">No patient in consultation</p>
              {filteredWaiting.length > 0 && (
                <button
                  onClick={handleCallNext}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Call Next Patient
                </button>
              )}
            </div>
          )}
        </div>

        {/* Waiting Queue */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <Clock className="h-6 w-6 mr-2 text-yellow-600" />
            Waiting Queue ({filteredWaiting.length})
          </h2>
          <div className="space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto pr-2">
            <AnimatePresence>
              {filteredWaiting.length > 0 ? (
                filteredWaiting.map((visit) => (
                  <QueueCard key={visit._id} visit={visit} status="waiting" />
                ))
              ) : (
                <div className="bg-gray-100 rounded-xl p-8 text-center">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600">No patients waiting</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Completed */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <CheckCircle className="h-6 w-6 mr-2 text-green-600" />
            Completed ({queue.completed.length})
          </h2>
          <div className="space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto pr-2">
            <AnimatePresence>
              {queue.completed.length > 0 ? (
                queue.completed.map((visit) => (
                  <QueueCard key={visit._id} visit={visit} status="completed" />
                ))
              ) : (
                <div className="bg-gray-100 rounded-xl p-8 text-center">
                  <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600">No completed consultations</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Patient Details Modal */}
      <PatientDetailsModal
        visit={selectedPatient}
        isOpen={showPatientModal}
        initialTab={modalTab}
        onClose={() => {
          setShowPatientModal(false);
          setSelectedPatient(null);
          setModalTab('details'); // Reset to default
        }}
      />
    </div>
  );
};

export default QueueDashboard;
