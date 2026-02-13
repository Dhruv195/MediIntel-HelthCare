import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, Pill, Activity, Upload, Eye, Download,
  CheckCircle, Edit, Save
} from 'lucide-react';
import toast from 'react-hot-toast';
import visitService from '../../services/visitService';
import documentService from '../../services/documentService';

const ConsultationSidebar = ({ visit, onClose, onComplete, onRefresh }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Local state to prevent external interference
  const [editData, setEditData] = useState({
    prescription: '',
    notes: '',
    vitals: {
      bloodPressure: { systolic: '', diastolic: '' },
      temperature: '',
      pulse: '',
      weight: '',
      height: '',
      oxygenSaturation: ''
    }
  });
  
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [visitDocuments, setVisitDocuments] = useState([]);

  // Initialize data when visit changes (only once per visit)
  useEffect(() => {
    if (visit?._id) {
      console.log('🔄 Initializing consultation data for visit:', visit._id);
      
      setEditData({
        prescription: visit.prescription?.medicines?.map(med => med.name).join('\n') || '',
        notes: visit.doctorNotes?.examination || '',
        vitals: {
          bloodPressure: {
            systolic: visit.vitalSigns?.bloodPressure?.systolic || '',
            diastolic: visit.vitalSigns?.bloodPressure?.diastolic || ''
          },
          temperature: visit.vitalSigns?.temperature || '',
          pulse: visit.vitalSigns?.pulse || '',
          weight: visit.vitalSigns?.weight || '',
          height: visit.vitalSigns?.height || '',
          oxygenSaturation: visit.vitalSigns?.oxygenSaturation || ''
        }
      });

      // Fetch documents
      fetchDocuments();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit?._id]);

  const fetchDocuments = useCallback(async () => {
    if (!visit?._id) return;
    
    try {
      const response = await documentService.getVisitDocuments(visit._id);
      // Backend returns { documents: [...], total: ... }, so extract the documents array
      const documents = response?.documents || response || [];
      setVisitDocuments(Array.isArray(documents) ? documents : []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      setVisitDocuments([]); // Set empty array on error
    }
  }, [visit?._id]);

  const handleInputChange = useCallback((field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const handleVitalChange = useCallback((vitalField, value) => {
    if (vitalField.includes('.')) {
      const [parent, child] = vitalField.split('.');
      setEditData(prev => ({
        ...prev,
        vitals: {
          ...prev.vitals,
          [parent]: {
            ...prev.vitals[parent],
            [child]: value
          }
        }
      }));
    } else {
      setEditData(prev => ({
        ...prev,
        vitals: {
          ...prev.vitals,
          [vitalField]: value
        }
      }));
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!visit?._id) return;

    setSaving(true);
    try {
      const updates = {};
      
      // Save prescription if modified
      if (editData.prescription.trim() !== (visit.prescription?.medicines?.map(med => med.name).join('\n') || '')) {
        updates.prescription = editData.prescription.trim();
      }
      
      // Save notes if modified
      if (editData.notes.trim() !== (visit.doctorNotes?.examination || '')) {
        updates.doctorNotes = editData.notes.trim();
      }
      
      // Save vitals if any field is filled
      const vitals = editData.vitals;
      if (vitals.bloodPressure.systolic || vitals.bloodPressure.diastolic || 
          vitals.temperature || vitals.pulse || vitals.weight || 
          vitals.height || vitals.oxygenSaturation) {
        updates.vitalSigns = {
          bloodPressure: {
            systolic: parseInt(vitals.bloodPressure.systolic) || null,
            diastolic: parseInt(vitals.bloodPressure.diastolic) || null
          },
          temperature: parseFloat(vitals.temperature) || null,
          pulse: parseInt(vitals.pulse) || null,
          weight: parseFloat(vitals.weight) || null,
          height: parseFloat(vitals.height) || null,
          oxygenSaturation: parseFloat(vitals.oxygenSaturation) || null
        };
      }

      if (Object.keys(updates).length > 0) {
        await visitService.updateVisit(visit._id, updates);
        toast.success('Visit data saved successfully');
        setIsEditing(false);
        onRefresh?.();
      } else {
        toast.info('No changes to save');
        setIsEditing(false);
      }
      
    } catch (error) {
      console.error('Failed to save visit data:', error);
      toast.error('Failed to save: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit?._id, editData, onRefresh]);

  const handleFileUpload = useCallback(async () => {
    if (!selectedFiles.length || !visit?._id) return;

    setUploading(true);
    try {
      await documentService.uploadDocuments(visit._id, selectedFiles);
      toast.success(`${selectedFiles.length} document(s) uploaded successfully`);
      setSelectedFiles([]);
      await fetchDocuments();
    } catch (error) {
      console.error('Failed to upload documents:', error);
      toast.error('Failed to upload documents');
    } finally {
      setUploading(false);
    }
  }, [selectedFiles, visit?._id, fetchDocuments]);



  if (!visit) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-0 top-0 h-full w-[500px] bg-white shadow-2xl z-50 overflow-hidden flex flex-col border-l border-gray-200"
    >
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b bg-white">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Patient Consultation</h2>
          <p className="text-sm text-gray-600 mt-1">
            {visit.patient.name} • Token #{visit.tokenNumber}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center text-sm"
              >
                <Save className="h-3 w-3 mr-1" />
                {saving ? 'Saving...' : 'Save All'}
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-3 py-1 text-blue-600 hover:text-blue-800 transition-colors flex items-center text-sm"
            >
              <Edit className="h-3 w-3 mr-1" />
              Edit
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Patient Info Strip */}
      <div className="px-4 py-3 bg-gray-50 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 text-xs">
            <div>
              <span className="text-gray-500">Age:</span>
              <span className="font-medium ml-1">{visit.patient.age}y</span>
            </div>
            <div>
              <span className="text-gray-500">Phone:</span>
              <span className="font-medium ml-1">{visit.patient.phone}</span>
            </div>
            <div>
              <span className="text-gray-500">Time:</span>
              <span className="font-medium ml-1">{new Date(visit.visitDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
          {visit.queueStatus === 'current' && (
            <button
              onClick={onComplete}
              className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 transition-colors flex items-center"
            >
              <CheckCircle className="h-3 w-3 mr-1" />
              Complete
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b bg-white shadow-sm">
        <div className="flex overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview', icon: FileText },
            { key: 'prescription', label: 'Rx', icon: Pill },
            { key: 'notes', label: 'Notes', icon: FileText },
            { key: 'vitals', label: 'Vitals', icon: Activity },
            { key: 'documents', label: 'Docs', icon: Upload }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center px-3 py-3 font-medium transition-all whitespace-nowrap border-b-2 flex-shrink-0 ${
                activeTab === key
                  ? 'text-blue-600 border-blue-600 bg-blue-50'
                  : 'text-gray-600 border-transparent hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Icon className="h-4 w-4 mr-1" />
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'overview' && (
          <div className="p-4 space-y-4">
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Chief Complaints</h3>
              <p className="text-sm text-gray-600">{visit.symptoms || 'No complaints recorded'}</p>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Current Prescription</h3>
              <p className="text-sm text-gray-600">{editData.prescription || 'No prescription added'}</p>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Clinical Notes</h3>
              <p className="text-sm text-gray-600">{editData.notes || 'No notes added'}</p>
            </div>

            <div>
              <h3 className="font-medium text-gray-900 mb-2">Documents</h3>
              <p className="text-sm text-gray-600">{visitDocuments.length} document(s) attached</p>
            </div>


          </div>
        )}

        {activeTab === 'prescription' && (
          <div className="p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Medications (one per line)
            </label>
            <textarea
              value={editData.prescription}
              onChange={(e) => handleInputChange('prescription', e.target.value)}
              disabled={!isEditing}
              rows={12}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                !isEditing ? 'bg-gray-50 text-gray-700' : 'bg-white'
              }`}
              placeholder="Enter medications, one per line..."
            />
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Examination Notes
            </label>
            <textarea
              value={editData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              disabled={!isEditing}
              rows={12}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                !isEditing ? 'bg-gray-50 text-gray-700' : 'bg-white'
              }`}
              placeholder="Enter clinical examination notes, diagnosis, advice, etc..."
            />
          </div>
        )}

        {activeTab === 'vitals' && (
          <div className="p-4 space-y-4">
            {/* Blood Pressure */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Blood Pressure (mmHg)</label>
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="number"
                  value={editData.vitals.bloodPressure.systolic}
                  onChange={(e) => handleVitalChange('bloodPressure.systolic', e.target.value)}
                  disabled={!isEditing}
                  placeholder="120"
                  className={`w-20 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                    !isEditing ? 'bg-gray-100' : 'bg-white'
                  }`}
                />
                <span className="text-gray-500 font-bold">/</span>
                <input
                  type="number"
                  value={editData.vitals.bloodPressure.diastolic}
                  onChange={(e) => handleVitalChange('bloodPressure.diastolic', e.target.value)}
                  disabled={!isEditing}
                  placeholder="80"
                  className={`w-20 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                    !isEditing ? 'bg-gray-100' : 'bg-white'
                  }`}
                />
                <span className="text-xs text-gray-500 ml-2">mmHg</span>
              </div>
              <div className="text-xs text-gray-600">
                <span className="text-green-600">Normal: 120/80</span> • 
                <span className="text-yellow-600 ml-1">High: 140/90+</span> • 
                <span className="text-blue-600 ml-1">Low: 90/60-</span>
              </div>
            </div>

            {/* Temperature */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Temperature</label>
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="number"
                  step="0.1"
                  value={editData.vitals.temperature}
                  onChange={(e) => handleVitalChange('temperature', e.target.value)}
                  disabled={!isEditing}
                  placeholder="98.6"
                  className={`w-24 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                    !isEditing ? 'bg-gray-100' : 'bg-white'
                  }`}
                />
                <span className="text-xs text-gray-500">°F</span>
              </div>
              <div className="text-xs text-gray-600">
                <span className="text-green-600">Normal: 97.8-99.1°F</span> • 
                <span className="text-red-600 ml-1">Fever: 100.4°F+</span>
              </div>
            </div>

            {/* Pulse Rate */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Pulse Rate</label>
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="number"
                  value={editData.vitals.pulse}
                  onChange={(e) => handleVitalChange('pulse', e.target.value)}
                  disabled={!isEditing}
                  placeholder="72"
                  className={`w-24 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                    !isEditing ? 'bg-gray-100' : 'bg-white'
                  }`}
                />
                <span className="text-xs text-gray-500">bpm</span>
              </div>
              <div className="text-xs text-gray-600">
                <span className="text-green-600">Normal: 60-100 bpm</span> • 
                <span className="text-blue-600 ml-1">Athletic: 40-60 bpm</span>
              </div>
            </div>

            {/* Oxygen Saturation */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Oxygen Saturation</label>
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="number"
                  step="0.1"
                  value={editData.vitals.oxygenSaturation}
                  onChange={(e) => handleVitalChange('oxygenSaturation', e.target.value)}
                  disabled={!isEditing}
                  placeholder="98"
                  className={`w-24 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                    !isEditing ? 'bg-gray-100' : 'bg-white'
                  }`}
                />
                <span className="text-xs text-gray-500">%</span>
              </div>
              <div className="text-xs text-gray-600">
                <span className="text-green-600">Normal: 95-100%</span> • 
                <span className="text-yellow-600 ml-1">Low: 90-94%</span> • 
                <span className="text-red-600 ml-1">Critical: &lt;90%</span>
              </div>
            </div>

            {/* Weight & Height Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Weight</label>
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="number"
                    step="0.1"
                    value={editData.vitals.weight}
                    onChange={(e) => handleVitalChange('weight', e.target.value)}
                    disabled={!isEditing}
                    placeholder="70"
                    className={`w-20 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                      !isEditing ? 'bg-gray-100' : 'bg-white'
                    }`}
                  />
                  <span className="text-xs text-gray-500">kg</span>
                </div>
                <div className="text-xs text-gray-600">
                  <span className="text-green-600">BMI 18.5-24.9</span>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Height</label>
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="number"
                    step="0.1"
                    value={editData.vitals.height}
                    onChange={(e) => handleVitalChange('height', e.target.value)}
                    disabled={!isEditing}
                    placeholder="170"
                    className={`w-20 px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 ${
                      !isEditing ? 'bg-gray-100' : 'bg-white'
                    }`}
                  />
                  <span className="text-xs text-gray-500">cm</span>
                </div>
                <div className="text-xs text-gray-600">
                  <span className="text-blue-600">Adult average</span>
                </div>
              </div>
            </div>

            {/* BMI Calculation */}
            {editData.vitals.weight && editData.vitals.height && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="text-sm font-medium text-blue-900 mb-1">
                  BMI Calculation
                </div>
                <div className="text-lg font-bold text-blue-900">
                  {((parseFloat(editData.vitals.weight) / Math.pow(parseFloat(editData.vitals.height) / 100, 2)) || 0).toFixed(1)}
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  {(() => {
                    const bmi = (parseFloat(editData.vitals.weight) / Math.pow(parseFloat(editData.vitals.height) / 100, 2)) || 0;
                    if (bmi < 18.5) return "Underweight";
                    if (bmi < 25) return "Normal weight";
                    if (bmi < 30) return "Overweight";
                    return "Obese";
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Documents
              </label>
              <input
                type="file"
                multiple
                onChange={(e) => setSelectedFiles(Array.from(e.target.files))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
              {selectedFiles.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm text-gray-600">{selectedFiles.length} file(s) selected</p>
                  <button
                    onClick={handleFileUpload}
                    disabled={uploading}
                    className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : 'Upload All'}
                  </button>
                </div>
              )}
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-2">Attached Documents ({visitDocuments?.length || 0})</h4>
              <div className="space-y-2">
                {(visitDocuments || []).map((doc) => (
                  <div key={doc._id} className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm text-gray-700">{doc.originalName}</span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => window.open(`http://localhost:5000/api/v1/documents/${doc._id}/download?token=${localStorage.getItem('accessToken')}`, '_blank')}
                        className="p-1 text-blue-600 hover:text-blue-800"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = `http://localhost:5000/api/v1/documents/${doc._id}/download`;
                          link.download = doc.originalName;
                          link.click();
                        }}
                        className="p-1 text-green-600 hover:text-green-800"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ConsultationSidebar;
