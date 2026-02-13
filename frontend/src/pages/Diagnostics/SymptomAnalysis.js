import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Send,
  User,
  Thermometer,
  Heart,
  Info,
  CheckCircle
} from 'lucide-react';
import diagnosticService from '../../services/diagnosticService';
import userService from '../../services/userService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const SymptomAnalysis = () => {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [formData, setFormData] = useState({
    symptoms: '',
    doctorId: '',
    urgencyLevel: 'routine',
    severity: 'medium',
    temperature: '',
    bloodPressureSystolic: '',
    bloodPressureDiastolic: '',
    heartRate: '',
    symptomDuration: '',
    medications: '',
    notes: ''
  });

  const urgencyLevels = [
    { value: 'routine', label: 'Routine', color: 'bg-green-100 text-green-800' },
    { value: 'urgent', label: 'Urgent', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'emergency', label: 'Emergency', color: 'bg-red-100 text-red-800' }
  ];

  const severityLevels = [
    { value: 'low', label: 'Mild', color: 'text-green-600' },
    { value: 'medium', label: 'Moderate', color: 'text-yellow-600' },
    { value: 'high', label: 'Severe', color: 'text-orange-600' },
    { value: 'critical', label: 'Critical', color: 'text-red-600' }
  ];

  const commonSymptoms = [
    'Fever', 'Cough', 'Headache', 'Fatigue', 'Nausea', 'Chest Pain',
    'Shortness of Breath', 'Dizziness', 'Sore Throat', 'Body Aches'
  ];

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const response = await userService.getDoctors();
      setDoctors(response.users || []);
    } catch (err) {
      console.error('Failed to fetch doctors:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError(null);
  };

  const addSymptom = (symptom) => {
    const currentSymptoms = formData.symptoms.trim();
    const newSymptoms = currentSymptoms 
      ? `${currentSymptoms}, ${symptom.toLowerCase()}`
      : symptom;
    setFormData({ ...formData, symptoms: newSymptoms });
  };

  const validateForm = () => {
    if (!formData.symptoms || formData.symptoms.length < 10) {
      setError('Please describe your symptoms in detail (at least 10 characters)');
      return false;
    }
    if (!formData.doctorId) {
      setError('Please select a doctor for consultation');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setLoading(true);
      setError(null);

      const submitData = {
        symptoms: formData.symptoms,
        doctorId: formData.doctorId,
        urgencyLevel: formData.urgencyLevel,
        severity: formData.severity,
        notes: formData.notes
      };

      // Add vital signs if provided
      const vitalSigns = {};
      if (formData.temperature) {
        vitalSigns.temperature = {
          value: parseFloat(formData.temperature),
          unit: 'celsius'
        };
      }
      if (formData.bloodPressureSystolic && formData.bloodPressureDiastolic) {
        vitalSigns.bloodPressure = {
          systolic: parseInt(formData.bloodPressureSystolic),
          diastolic: parseInt(formData.bloodPressureDiastolic),
          unit: 'mmHg'
        };
      }
      if (formData.heartRate) {
        vitalSigns.heartRate = {
          value: parseInt(formData.heartRate),
          unit: 'bpm'
        };
      }

      if (Object.keys(vitalSigns).length > 0) {
        submitData.vitalSigns = vitalSigns;
      }

      // Add additional info to notes
      const additionalNotes = [];
      if (formData.symptomDuration) {
        additionalNotes.push(`Duration: ${formData.symptomDuration}`);
      }
      if (formData.medications) {
        additionalNotes.push(`Current Medications: ${formData.medications}`);
      }

      if (additionalNotes.length > 0) {
        submitData.notes = submitData.notes 
          ? `${submitData.notes}\n\n${additionalNotes.join('\n')}`
          : additionalNotes.join('\n');
      }

      const response = await diagnosticService.analyzeSymptoms(submitData);
      
      setSuccess(true);
      
      // Navigate to the diagnostic report after 2 seconds
      setTimeout(() => {
        navigate(`/diagnostics/reports/${response.diagnosticReport._id}`);
      }, 2000);
      
    } catch (err) {
      console.error('Failed to submit symptoms:', err);
      setError(err.message || 'Failed to submit symptoms. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <motion.div
        className="max-w-2xl mx-auto text-center py-12"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Symptoms Submitted Successfully!</h2>
        <p className="text-gray-600 mb-4">
          Your symptoms have been analyzed by our AI system. Redirecting to your report...
        </p>
        <LoadingSpinner />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Symptom Analysis</h1>
        <p className="text-gray-600 mt-1">
          Describe your symptoms for AI-powered analysis and medical consultation
        </p>
      </div>

      {/* Info Alert */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start">
        <Info className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">How it works:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Describe your symptoms in detail</li>
            <li>Our AI will analyze your symptoms and suggest possible conditions</li>
            <li>A doctor will review the analysis and provide medical advice</li>
            <li>You'll receive a comprehensive diagnostic report</li>
          </ul>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Symptoms */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Activity className="h-5 w-5 mr-2 text-primary-600" />
            Describe Your Symptoms
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Main Symptoms *
              </label>
              <textarea
                name="symptoms"
                value={formData.symptoms}
                onChange={handleInputChange}
                rows={5}
                placeholder="Please describe your symptoms in detail. Include when they started, how they feel, and any patterns you've noticed..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                {formData.symptoms.length}/3000 characters
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">
                Quick add common symptoms:
              </p>
              <div className="flex flex-wrap gap-2">
                {commonSymptoms.map((symptom) => (
                  <button
                    key={symptom}
                    type="button"
                    onClick={() => addSymptom(symptom)}
                    className="px-3 py-1 text-sm border border-gray-300 rounded-full hover:bg-gray-50 transition-colors"
                  >
                    + {symptom}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  How long have you had these symptoms?
                </label>
                <input
                  type="text"
                  name="symptomDuration"
                  value={formData.symptomDuration}
                  onChange={handleInputChange}
                  placeholder="e.g., 2 days, 1 week"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Severity Level
                </label>
                <div className="flex gap-2">
                  {severityLevels.map((level) => (
                    <label
                      key={level.value}
                      className={`flex-1 text-center p-2 border rounded-lg cursor-pointer transition-all ${
                        formData.severity === level.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="severity"
                        value={level.value}
                        checked={formData.severity === level.value}
                        onChange={handleInputChange}
                        className="sr-only"
                      />
                      <span className={`text-sm font-medium ${level.color}`}>
                        {level.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Vital Signs */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Heart className="h-5 w-5 mr-2 text-red-600" />
            Vital Signs (Optional)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Thermometer className="inline h-4 w-4 mr-1" />
                Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                name="temperature"
                value={formData.temperature}
                onChange={handleInputChange}
                placeholder="e.g., 37.5"
                min="35"
                max="42"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Blood Pressure (mmHg)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  name="bloodPressureSystolic"
                  value={formData.bloodPressureSystolic}
                  onChange={handleInputChange}
                  placeholder="Systolic"
                  min="70"
                  max="250"
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <span className="self-center">/</span>
                <input
                  type="number"
                  name="bloodPressureDiastolic"
                  value={formData.bloodPressureDiastolic}
                  onChange={handleInputChange}
                  placeholder="Diastolic"
                  min="40"
                  max="150"
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Heart Rate (bpm)
              </label>
              <input
                type="number"
                name="heartRate"
                value={formData.heartRate}
                onChange={handleInputChange}
                placeholder="e.g., 72"
                min="40"
                max="200"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Medications
              </label>
              <input
                type="text"
                name="medications"
                value={formData.medications}
                onChange={handleInputChange}
                placeholder="List any medications..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Doctor Selection and Urgency */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <User className="h-5 w-5 mr-2 text-blue-600" />
            Consultation Preferences
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Doctor for Consultation *
              </label>
              <select
                name="doctorId"
                value={formData.doctorId}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="">Choose a doctor...</option>
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    Dr. {doctor.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Urgency Level
              </label>
              <div className="flex gap-2">
                {urgencyLevels.map((level) => (
                  <label
                    key={level.value}
                    className={`flex-1 text-center p-3 border rounded-lg cursor-pointer transition-all ${
                      formData.urgencyLevel === level.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="urgencyLevel"
                      value={level.value}
                      checked={formData.urgencyLevel === level.value}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${level.color}`}>
                      {level.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows={3}
                placeholder="Any other information you'd like to share with the doctor..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary flex items-center gap-2"
          >
            {loading ? (
              <>
                <LoadingSpinner size="sm" />
                Analyzing...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                Submit for Analysis
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default SymptomAnalysis;