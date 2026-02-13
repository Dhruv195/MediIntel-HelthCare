import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Phone, Mail, MapPin, Calendar, FileText,
  Activity, CreditCard, ChevronRight, Download,
  Printer, Share2, AlertCircle, ArrowLeft, Plus, Edit, MessageSquare, Heart
} from 'lucide-react';
import toast from 'react-hot-toast';
import patientService from '../../services/patientService';

const PatientHistory = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [patient, setPatient] = useState(null);
  const [visits, setVisits] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({
    totalVisits: 0,
    lastVisitDate: null,
    totalSpent: 0,
    pendingPayments: 0
  });
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [activeTab, setActiveTab] = useState('visits');

  const fetchPatientDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await patientService.getPatientDetails(patientId);
      setPatient(response.patient);
      setVisits(response.visits);
      setDocuments(response.documents);
      setStats(response.stats);
    } catch (error) {
      console.error('Failed to fetch patient details:', error);
      toast.error('Failed to load patient details');
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchPatientDetails();
  }, [patientId, fetchPatientDetails]);

  const handleUpdateConsent = async (consentType, value) => {
    try {
      const consentData = { [consentType]: value };
      await patientService.updateConsent(patientId, consentData);
      toast.success('Consent updated successfully');
      fetchPatientDetails();
    } catch (error) {
      console.error('Failed to update consent:', error);
      toast.error('Failed to update consent');
    }
  };

  const PatientInfoCard = () => (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mr-4">
            {patient?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{patient?.name}</h1>
            <p className="text-gray-600">
              {patient?.age}y, {patient?.gender === 'male' ? 'Male' : patient?.gender === 'female' ? 'Female' : 'Other'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Patient ID: #{patient?._id?.slice(-8).toUpperCase()}
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate(`/patient/${patientId}/edit`)}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center"
        >
          <Edit className="h-4 w-4 mr-2" />
          Edit
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="flex items-center text-gray-600">
          <Phone className="h-5 w-5 mr-2 text-blue-500" />
          <span>{patient?.phone}</span>
        </div>
        {patient?.email && (
          <div className="flex items-center text-gray-600">
            <Mail className="h-5 w-5 mr-2 text-blue-500" />
            <span>{patient?.email}</span>
          </div>
        )}
        {patient?.address?.street && (
          <div className="flex items-center text-gray-600">
            <MapPin className="h-5 w-5 mr-2 text-blue-500" />
            <span>{patient?.fullAddress || patient?.address?.street}</span>
          </div>
        )}
      </div>

      {/* Medical Info */}
      <div className="border-t pt-4">
        <h3 className="font-semibold text-gray-800 mb-3">Medical Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {patient?.bloodGroup && (
            <div>
              <p className="text-sm text-gray-500">Blood Group</p>
              <p className="font-medium text-red-600">{patient.bloodGroup}</p>
            </div>
          )}
          {patient?.allergies?.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">Allergies</p>
              <p className="font-medium">{patient.allergies.join(', ')}</p>
            </div>
          )}
          {patient?.chronicConditions?.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">Chronic Conditions</p>
              <p className="font-medium">{patient.chronicConditions.join(', ')}</p>
            </div>
          )}
        </div>
      </div>

      {/* Consent Management */}
      <div className="border-t pt-4 mt-4">
        <h3 className="font-semibold text-gray-800 mb-3">Communication Preferences</h3>
        <div className="space-y-2">
          <label className="flex items-center justify-between">
            <span className="flex items-center">
              <MessageSquare className="h-4 w-4 mr-2 text-gray-500" />
              SMS Notifications
            </span>
            <input
              type="checkbox"
              checked={patient?.consent?.sms || false}
              onChange={(e) => handleUpdateConsent('sms', e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="flex items-center">
              <MessageSquare className="h-4 w-4 mr-2 text-green-500" />
              WhatsApp Notifications
            </span>
            <input
              type="checkbox"
              checked={patient?.consent?.whatsapp || false}
              onChange={(e) => handleUpdateConsent('whatsapp', e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="flex items-center">
              <Mail className="h-4 w-4 mr-2 text-gray-500" />
              Email Notifications
            </span>
            <input
              type="checkbox"
              checked={patient?.consent?.email || false}
              onChange={(e) => handleUpdateConsent('email', e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded"
            />
          </label>
        </div>
      </div>
    </div>
  );

  const StatsCards = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="bg-white rounded-xl shadow-lg p-6 min-h-[120px]"
      >
        <div className="flex items-center justify-between h-full">
          <div className="flex-1">
            <p className="text-gray-600 text-sm mb-2">Total Visits</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalVisits || 0}</p>
          </div>
          <Activity className="h-8 w-8 text-blue-500 flex-shrink-0" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.02 }}
        className="bg-white rounded-xl shadow-lg p-6 min-h-[120px]"
      >
        <div className="flex items-center justify-between h-full">
          <div className="flex-1">
            <p className="text-gray-600 text-sm mb-2">Last Visit</p>
            <p className="text-lg font-bold text-gray-900">
              {stats.lastVisitDate ? new Date(stats.lastVisitDate).toLocaleDateString('en-IN') : 'N/A'}
            </p>
          </div>
          <Calendar className="h-8 w-8 text-purple-500 flex-shrink-0" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.02 }}
        className="bg-white rounded-xl shadow-lg p-6 min-h-[120px]"
      >
        <div className="flex items-center justify-between h-full">
          <div className="flex-1">
            <p className="text-gray-600 text-sm mb-2">Total Spent</p>
            <p className="text-2xl font-bold text-gray-900">₹{stats.totalSpent || 0}</p>
          </div>
          <CreditCard className="h-8 w-8 text-green-500 flex-shrink-0" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.02 }}
        className="bg-white rounded-xl shadow-lg p-6 min-h-[120px]"
      >
        <div className="flex items-center justify-between h-full">
          <div className="flex-1">
            <p className="text-gray-600 text-sm mb-2">Pending</p>
            <p className="text-2xl font-bold text-orange-600">₹{stats.pendingPayments || 0}</p>
          </div>
          <AlertCircle className="h-8 w-8 text-orange-500 flex-shrink-0" />
        </div>
      </motion.div>
    </div>
  );

  const VisitCard = ({ visit }) => (
    <motion.div
      whileHover={{ scale: 1.01 }}
      onClick={() => setSelectedVisit(visit)}
      className="bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-all border-2 border-transparent hover:border-blue-200"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-lg">
            Visit #{visit.tokenNumber} - {new Date(visit.visitDate).toLocaleDateString('en-IN')}
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Dr. {visit.doctor?.name} • {visit.visitType || 'Consultation'}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          visit.queueStatus === 'completed' ? 'bg-green-100 text-green-700' :
          visit.queueStatus === 'cancelled' ? 'bg-red-100 text-red-700' :
          'bg-yellow-100 text-yellow-700'
        }`}>
          {visit.queueStatus}
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <p className="text-sm font-medium text-gray-700">Chief Complaints:</p>
          <p className="text-sm text-gray-600">{visit.chiefComplaints}</p>
        </div>

        {visit.doctorNotes?.diagnosis && (
          <div>
            <p className="text-sm font-medium text-gray-700">Diagnosis:</p>
            <p className="text-sm text-gray-600">{visit.doctorNotes.diagnosis}</p>
          </div>
        )}

        {visit.prescription?.medicines?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700">Medications:</p>
            <p className="text-sm text-gray-600">
              {visit.prescription.medicines.length} medicines prescribed
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center mt-4 pt-4 border-t">
        <div className="flex items-center space-x-4">
          <span className={`text-sm font-medium ${
            visit.paymentStatus === 'paid' ? 'text-green-600' :
            visit.paymentStatus === 'pending' ? 'text-orange-600' :
            'text-gray-600'
          }`}>
            {visit.paymentStatus === 'paid' ? '✓ Paid' : 
             visit.paymentStatus === 'pending' ? '⏳ Pending' : 
             visit.paymentStatus}
          </span>
          <span className="text-sm text-gray-600">₹{visit.fees?.total || 0}</span>
        </div>
        <ChevronRight className="h-5 w-5 text-gray-400" />
      </div>
    </motion.div>
  );

  const DocumentCard = ({ document }) => (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">{document.title}</h4>
            <p className="text-sm text-gray-600 mt-1">{document.documentType}</p>
            <p className="text-xs text-gray-500 mt-2">
              {new Date(document.uploadedAt).toLocaleDateString('en-IN')}
            </p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Download className="h-4 w-4 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Share2 className="h-4 w-4 text-gray-600" />
          </button>
        </div>
      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back
        </button>
      </div>

      {/* Patient Info */}
      <PatientInfoCard />

      {/* Stats */}
      <StatsCards />

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-lg mb-6">
        <div className="border-b">
          <div className="flex">
            <button
              onClick={() => setActiveTab('visits')}
              className={`px-6 py-4 font-medium transition-colors ${
                activeTab === 'visits'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Visit History ({visits?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-6 py-4 font-medium transition-colors ${
                activeTab === 'documents'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Documents ({documents?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('vitals')}
              className={`px-6 py-4 font-medium transition-colors ${
                activeTab === 'vitals'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Vital Trends
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'visits' && (
        <div className="space-y-4">
          {visits && visits.length > 0 ? (
            visits.map((visit) => (
              <VisitCard key={visit._id} visit={visit} />
            ))
          ) : (
            <div className="bg-white rounded-xl shadow-lg p-12 text-center">
              <Activity className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No visit history found</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents && documents.length > 0 ? (
            documents.map((document) => (
              <DocumentCard key={document._id} document={document} />
            ))
          ) : (
            <div className="col-span-2 bg-white rounded-xl shadow-lg p-12 text-center">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No documents found</p>
              <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center mx-auto">
                <Plus className="h-4 w-4 mr-2" />
                Upload Document
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'vitals' && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Vital Signs Trends</h3>
            <span className="text-sm text-gray-500">
              {visits?.length || 0} records
            </span>
          </div>

          {visits && visits.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Blood Pressure Trend */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Heart className="h-4 w-4 mr-2 text-red-500" />
                  Blood Pressure
                </h4>
                <div className="space-y-2">
                  {visits
                    .filter(visit => visit.vitals?.bloodPressure?.systolic)
                    .slice(0, 5)
                    .map((visit, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          {new Date(visit.visitDate).toLocaleDateString()}
                        </span>
                        <span className="font-medium">
                          {visit.vitals.bloodPressure.systolic}/{visit.vitals.bloodPressure.diastolic} mmHg
                        </span>
                      </div>
                    ))}
                  {visits.filter(visit => visit.vitals?.bloodPressure?.systolic).length === 0 && (
                    <p className="text-gray-500 text-sm">No blood pressure records</p>
                  )}
                </div>
              </div>

              {/* Weight Trend */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <div className="h-4 w-4 mr-2 bg-blue-500 rounded"></div>
                  Weight
                </h4>
                <div className="space-y-2">
                  {visits
                    .filter(visit => visit.vitals?.weight)
                    .slice(0, 5)
                    .map((visit, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          {new Date(visit.visitDate).toLocaleDateString()}
                        </span>
                        <span className="font-medium">
                          {visit.vitals.weight} kg
                        </span>
                      </div>
                    ))}
                  {visits.filter(visit => visit.vitals?.weight).length === 0 && (
                    <p className="text-gray-500 text-sm">No weight records</p>
                  )}
                </div>
              </div>

              {/* Temperature Trend */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <div className="h-4 w-4 mr-2 bg-orange-500 rounded"></div>
                  Temperature
                </h4>
                <div className="space-y-2">
                  {visits
                    .filter(visit => visit.vitals?.temperature)
                    .slice(0, 5)
                    .map((visit, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          {new Date(visit.visitDate).toLocaleDateString()}
                        </span>
                        <span className="font-medium">
                          {visit.vitals.temperature}°F
                        </span>
                      </div>
                    ))}
                  {visits.filter(visit => visit.vitals?.temperature).length === 0 && (
                    <p className="text-gray-500 text-sm">No temperature records</p>
                  )}
                </div>
              </div>

              {/* Pulse Trend */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <div className="h-4 w-4 mr-2 bg-green-500 rounded"></div>
                  Pulse Rate
                </h4>
                <div className="space-y-2">
                  {visits
                    .filter(visit => visit.vitals?.pulse)
                    .slice(0, 5)
                    .map((visit, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">
                          {new Date(visit.visitDate).toLocaleDateString()}
                        </span>
                        <span className="font-medium">
                          {visit.vitals.pulse} bpm
                        </span>
                      </div>
                    ))}
                  {visits.filter(visit => visit.vitals?.pulse).length === 0 && (
                    <p className="text-gray-500 text-sm">No pulse records</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Heart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No vital signs recorded yet</p>
              <p className="text-gray-500 text-sm mt-2">
                Vitals will appear here after patient visits
              </p>
            </div>
          )}
        </div>
      )}

      {/* Visit Details Modal */}
      {selectedVisit && (
        <VisitDetailsModal
          visit={selectedVisit}
          onClose={() => setSelectedVisit(null)}
        />
      )}
    </div>
  );
};

// Visit Details Modal Component
const VisitDetailsModal = ({ visit, onClose }) => {
  const handlePrintVisit = (visitData) => {
    const printWindow = window.open('', '_blank');
    const printContent = generateVisitPrintHTML(visitData);
    
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const handleDownloadPDF = async (visitData) => {
    try {
      // Create a temporary div for PDF generation
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = generateVisitPrintHTML(visitData, true);
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      document.body.appendChild(tempDiv);

      // Import html2pdf dynamically
      const html2pdf = (await import('html2pdf.js')).default;
      
      const opt = {
        margin: 1,
        filename: `visit-${visitData.tokenNumber}-${visitData.patient?.name || 'patient'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
      };

      await html2pdf().set(opt).from(tempDiv).save();
      
      // Clean up
      document.body.removeChild(tempDiv);
      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  const generateVisitPrintHTML = (visitData, isPDF = false) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Visit Report - ${visitData.patient?.name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { font-size: 24px; font-weight: bold; color: #2563eb; }
          .report-title { font-size: 18px; margin-top: 10px; }
          .section { margin-bottom: 25px; }
          .section-title { font-size: 16px; font-weight: bold; color: #1f2937; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; margin-bottom: 15px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
          .info-item { margin-bottom: 10px; }
          .label { font-weight: bold; color: #6b7280; }
          .value { margin-left: 10px; }
          .vitals-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; }
          .vital-card { background: #f9fafb; padding: 10px; border-radius: 5px; }
          .medicines-list { list-style: none; padding: 0; }
          .medicine-item { background: #f3f4f6; padding: 10px; margin-bottom: 10px; border-radius: 5px; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #6b7280; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">MediIntel Clinic</div>
          <div class="report-title">Patient Visit Report</div>
        </div>

        <div class="section">
          <div class="section-title">Visit Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Patient Name:</span>
              <span class="value">${visitData.patient?.name || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="label">Token Number:</span>
              <span class="value">#${visitData.tokenNumber}</span>
            </div>
            <div class="info-item">
              <span class="label">Visit Date:</span>
              <span class="value">${new Date(visitData.visitDate).toLocaleString('en-IN')}</span>
            </div>
            <div class="info-item">
              <span class="label">Doctor:</span>
              <span class="value">Dr. ${visitData.doctor?.name || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Chief Complaints</div>
          <p>${visitData.chiefComplaints || 'No complaints recorded'}</p>
        </div>

        ${visitData.vitalSigns && Object.keys(visitData.vitalSigns).some(key => visitData.vitalSigns[key]) ? `
        <div class="section">
          <div class="section-title">Vital Signs</div>
          <div class="vitals-grid">
            ${visitData.vitalSigns.bloodPressure ? `
              <div class="vital-card">
                <div class="label">Blood Pressure</div>
                <div class="value">${visitData.vitalSigns.bloodPressure.systolic}/${visitData.vitalSigns.bloodPressure.diastolic} mmHg</div>
              </div>
            ` : ''}
            ${visitData.vitalSigns.temperature ? `
              <div class="vital-card">
                <div class="label">Temperature</div>
                <div class="value">${visitData.vitalSigns.temperature}°F</div>
              </div>
            ` : ''}
            ${visitData.vitalSigns.pulse ? `
              <div class="vital-card">
                <div class="label">Pulse</div>
                <div class="value">${visitData.vitalSigns.pulse} bpm</div>
              </div>
            ` : ''}
            ${visitData.vitalSigns.weight ? `
              <div class="vital-card">
                <div class="label">Weight</div>
                <div class="value">${visitData.vitalSigns.weight} kg</div>
              </div>
            ` : ''}
          </div>
        </div>
        ` : ''}

        ${visitData.doctorNotes ? `
        <div class="section">
          <div class="section-title">Doctor's Notes</div>
          ${visitData.doctorNotes.diagnosis ? `
            <div class="info-item">
              <div class="label">Diagnosis:</div>
              <div class="value">${visitData.doctorNotes.diagnosis}</div>
            </div>
          ` : ''}
          ${visitData.doctorNotes.advice ? `
            <div class="info-item">
              <div class="label">Advice:</div>
              <div class="value">${visitData.doctorNotes.advice}</div>
            </div>
          ` : ''}
          ${visitData.doctorNotes.followUpInstructions ? `
            <div class="info-item">
              <div class="label">Follow-up Instructions:</div>
              <div class="value">${visitData.doctorNotes.followUpInstructions}</div>
            </div>
          ` : ''}
        </div>
        ` : ''}

        ${visitData.prescription && visitData.prescription.medicines?.length > 0 ? `
        <div class="section">
          <div class="section-title">Prescription</div>
          <ul class="medicines-list">
            ${visitData.prescription.medicines.map(medicine => `
              <li class="medicine-item">
                <strong>${medicine.name}</strong><br>
                ${medicine.dosage} • ${medicine.frequency} • ${medicine.duration}<br>
                ${medicine.instructions ? `<em>${medicine.instructions}</em>` : ''}
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Payment Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Consultation Fee:</span>
              <span class="value">₹${visitData.fees?.consultationFee || 0}</span>
            </div>
            <div class="info-item">
              <span class="label">Total Amount:</span>
              <span class="value">₹${visitData.fees?.total || 0}</span>
            </div>
            <div class="info-item">
              <span class="label">Payment Status:</span>
              <span class="value">${visitData.paymentStatus || 'Pending'}</span>
            </div>
          </div>
        </div>

        <div class="footer">
          <p>Generated on ${new Date().toLocaleString('en-IN')} | MediIntel Healthcare Management System</p>
        </div>
      </body>
      </html>
    `;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Visit Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Visit Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3">Visit Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Date & Time</p>
                <p className="font-medium">
                  {new Date(visit.visitDate).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Token Number</p>
                <p className="font-medium">#{visit.tokenNumber}</p>
              </div>
              <div>
                <p className="text-gray-600">Doctor</p>
                <p className="font-medium">Dr. {visit.doctor?.name}</p>
              </div>
              <div>
                <p className="text-gray-600">Visit Type</p>
                <p className="font-medium">{visit.visitType || 'Consultation'}</p>
              </div>
            </div>
          </div>

          {/* Chief Complaints */}
          <div>
            <h3 className="font-semibold mb-2">Chief Complaints</h3>
            <p className="text-gray-700 bg-yellow-50 rounded-lg p-3">
              {visit.chiefComplaints}
            </p>
          </div>

          {/* Vital Signs */}
          {visit.vitalSigns && Object.keys(visit.vitalSigns).some(key => visit.vitalSigns[key]) && (
            <div>
              <h3 className="font-semibold mb-3">Vital Signs</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {visit.vitalSigns.bloodPressure && (
                  <div className="bg-red-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Blood Pressure</p>
                    <p className="font-medium">
                      {visit.vitalSigns.bloodPressure.systolic}/{visit.vitalSigns.bloodPressure.diastolic} mmHg
                    </p>
                  </div>
                )}
                {visit.vitalSigns.temperature && (
                  <div className="bg-orange-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Temperature</p>
                    <p className="font-medium">{visit.vitalSigns.temperature}°F</p>
                  </div>
                )}
                {visit.vitalSigns.pulse && (
                  <div className="bg-purple-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Pulse</p>
                    <p className="font-medium">{visit.vitalSigns.pulse} bpm</p>
                  </div>
                )}
                {visit.vitalSigns.weight && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">Weight</p>
                    <p className="font-medium">{visit.vitalSigns.weight} kg</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Doctor Notes */}
          {visit.doctorNotes && (
            <div>
              <h3 className="font-semibold mb-3">Doctor's Notes</h3>
              <div className="space-y-3">
                {visit.doctorNotes.diagnosis && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Diagnosis</p>
                    <p className="text-gray-600">{visit.doctorNotes.diagnosis}</p>
                  </div>
                )}
                {visit.doctorNotes.advice && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Advice</p>
                    <p className="text-gray-600">{visit.doctorNotes.advice}</p>
                  </div>
                )}
                {visit.doctorNotes.followUpInstructions && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Follow-up Instructions</p>
                    <p className="text-gray-600">{visit.doctorNotes.followUpInstructions}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Prescription */}
          {visit.prescription && (
            <div>
              <h3 className="font-semibold mb-3">Prescription</h3>
              {visit.prescription.medicines?.length > 0 && (
                <div className="bg-purple-50 rounded-lg p-4 mb-3">
                  <h4 className="font-medium mb-2">Medicines</h4>
                  <div className="space-y-2">
                    {visit.prescription.medicines.map((medicine, index) => (
                      <div key={index} className="bg-white rounded p-3">
                        <p className="font-medium">{medicine.name}</p>
                        <p className="text-sm text-gray-600">
                          {medicine.dosage} • {medicine.frequency} • {medicine.duration}
                        </p>
                        {medicine.instructions && (
                          <p className="text-sm text-gray-500 mt-1">{medicine.instructions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {visit.prescription.tests?.length > 0 && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium mb-2">Tests Recommended</h4>
                  <div className="space-y-2">
                    {visit.prescription.tests.map((test, index) => (
                      <div key={index} className="bg-white rounded p-3">
                        <p className="font-medium">{test.name}</p>
                        {test.instructions && (
                          <p className="text-sm text-gray-600">{test.instructions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3">Payment Information</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Consultation Fee</span>
                <span className="font-medium">₹{visit.fees?.consultationFee || 0}</span>
              </div>
              {visit.fees?.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Discount</span>
                  <span className="font-medium text-green-600">-₹{visit.fees.discount}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2">
                <span className="font-semibold">Total</span>
                <span className="font-semibold">₹{visit.fees?.total || 0}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-gray-600">Payment Status</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  visit.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                  visit.paymentStatus === 'pending' ? 'bg-orange-100 text-orange-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {visit.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button 
              onClick={() => handlePrintVisit(visit)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </button>
            <button 
              onClick={() => handleDownloadPDF(visit)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PatientHistory;
