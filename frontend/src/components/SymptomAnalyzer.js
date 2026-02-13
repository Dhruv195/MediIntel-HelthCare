import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Heart,
  Brain,
  Eye,
  Wind,
  Salad,
  ChevronRight,
  ChevronDown,
  Plus,
  X
} from 'lucide-react';
import diagnosticService from '../services/diagnosticService';

const SymptomAnalyzer = ({ onAnalysisComplete, initialSymptoms = '', appointmentMode = false, doctorId = null }) => {
  const [currentStep, setCurrentStep] = useState(1);
  // Removed symptoms state since it's not used in the new flow
  // Removed selectedCategory since we now show all categories in accordion
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [customSymptoms, setCustomSymptoms] = useState([]);
  const [severity, setSeverity] = useState('low');
  const [duration, setDuration] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [openCategoryId, setOpenCategoryId] = useState(null);

  const symptomCategories = [
    {
      id: 'general',
      name: 'General Symptoms',
      icon: Activity,
      color: 'text-blue-600',
      symptoms: [
        'Fever', 'Fatigue', 'Weakness', 'Weight Loss', 'Weight Gain', 
        'Night Sweats', 'Chills', 'Loss of Appetite'
      ]
    },
    {
      id: 'respiratory',
      name: 'Respiratory',
      icon: Wind,
      color: 'text-green-600',
      symptoms: [
        'Cough', 'Shortness of Breath', 'Wheezing', 
        'Sore Throat', 'Runny Nose', 'Congestion', 'Sneezing'
      ]
    },
    {
      id: 'cardiovascular',
      name: 'Heart & Circulation',
      icon: Heart,
      color: 'text-red-600',
      symptoms: [
        'Chest Pain', 'Palpitations', 'Irregular Heartbeat', 'High Blood Pressure',
        'Swelling in Legs', 'Cold Hands/Feet', 'Racing Heart'
      ]
    },
    {
      id: 'neurological',
      name: 'Neurological',
      icon: Brain,
      color: 'text-purple-600',
      symptoms: [
        'Headache', 'Migraine', 'Dizziness', 'Memory Problems', 'Confusion',
        'Numbness', 'Tingling', 'Seizures', 'Balance Issues'
      ]
    },
    {
      id: 'gastrointestinal',
      name: 'Digestive',
      icon: Salad,
      color: 'text-orange-600',
      symptoms: [
        'Nausea', 'Vomiting', 'Diarrhea', 'Constipation', 'Abdominal Pain',
        'Bloating', 'Heartburn', 'Loss of Appetite', 'Indigestion'
      ]
    },
    {
      id: 'sensory',
      name: 'Eyes & Ears',
      icon: Eye,
      color: 'text-cyan-600',
      symptoms: [
        'Blurred Vision', 'Eye Pain', 'Dry Eyes', 'Hearing Loss',
        'Ear Pain', 'Ringing in Ears', 'Sensitivity to Light'
      ]
    }
  ];

  const severityLevels = [
    { value: 'low', label: 'Mild', color: 'text-green-600', description: 'Noticeable but not interfering with daily activities' },
    { value: 'medium', label: 'Moderate', color: 'text-yellow-600', description: 'Somewhat interfering with daily activities' },
    { value: 'high', label: 'Severe', color: 'text-red-600', description: 'Significantly interfering with daily activities' },
    { value: 'critical', label: 'Critical', color: 'text-red-800', description: 'Emergency - seek immediate medical attention' }
  ];

  const durationOptions = [
    { value: 'hours', label: 'Hours' },
    { value: 'days', label: '1-7 Days' },
    { value: 'weeks', label: '1-4 Weeks' },
    { value: 'months', label: '1+ Months' },
    { value: 'chronic', label: 'Chronic (6+ months)' }
  ];

  useEffect(() => {
    if (initialSymptoms) {
      // Try to parse and categorize initial symptoms
      parseInitialSymptoms(initialSymptoms);
    }
  }, [initialSymptoms]); // eslint-disable-line react-hooks/exhaustive-deps

  const parseInitialSymptoms = (symptomText) => {
    // Simple parsing to match symptoms with categories
    const words = symptomText.toLowerCase().split(/[,\s]+/);
    const foundSymptoms = new Set(); // Use Set to prevent duplicates
    
    symptomCategories.forEach(category => {
      category.symptoms.forEach(symptom => {
        if (words.some(word => symptom.toLowerCase().includes(word) || word.includes(symptom.toLowerCase().slice(0, 4)))) {
          foundSymptoms.add(symptom); // Set automatically prevents duplicates
        }
      });
    });
    
    console.log('🔍 Parsed initial symptoms:', Array.from(foundSymptoms));
    setSelectedSymptoms(Array.from(foundSymptoms)); // Convert Set back to Array
  };

  const handleSymptomToggle = (symptom) => {
    console.log('🔄 Toggling symptom:', symptom);
    setSelectedSymptoms(prev => {
      // Use Set to ensure no duplicates and proper removal
      const symptomsSet = new Set(prev);
      
      if (symptomsSet.has(symptom)) {
        // Remove the symptom
        symptomsSet.delete(symptom);
        console.log('❌ Removed symptom:', symptom);
      } else {
        // Add the symptom
        symptomsSet.add(symptom);
        console.log('✅ Added symptom:', symptom);
      }
      
      const newSymptoms = Array.from(symptomsSet);
      console.log('📋 All selected symptoms:', newSymptoms);
      return newSymptoms;
    });
  };

  const addCustomSymptom = () => {
    const customSymptom = document.getElementById('customSymptom').value.trim();
    if (customSymptom && !customSymptoms.includes(customSymptom) && !selectedSymptoms.includes(customSymptom)) {
      console.log('➕ Adding custom symptom:', customSymptom);
      setCustomSymptoms(prev => {
        // Use Set to ensure no duplicates
        const symptomsSet = new Set(prev);
        symptomsSet.add(customSymptom);
        const newSymptoms = Array.from(symptomsSet);
        console.log('✅ Updated custom symptoms:', newSymptoms);
        return newSymptoms;
      });
      document.getElementById('customSymptom').value = '';
    } else if (customSymptoms.includes(customSymptom) || selectedSymptoms.includes(customSymptom)) {
      console.log('⚠️ Symptom already exists:', customSymptom);
    }
  };

  const removeCustomSymptom = (symptom) => {
    console.log('🗑️ Removing custom symptom:', symptom);
    setCustomSymptoms(prev => {
      // Use Set for guaranteed removal
      const symptomsSet = new Set(prev);
      symptomsSet.delete(symptom);
      const newSymptoms = Array.from(symptomsSet);
      console.log('✅ Updated custom symptoms:', newSymptoms);
      return newSymptoms;
    });
  };

  const handleCategoryToggle = (categoryId) => {
    setOpenCategoryId(prevOpen => prevOpen === categoryId ? null : categoryId);
  };



  const handleAnalyze = async () => {
    try {
      setIsAnalyzing(true);
      setError(null);

      const allSymptoms = [...selectedSymptoms, ...customSymptoms];
      const symptomData = {
        symptoms: allSymptoms.join(', ') + (additionalInfo ? '. ' + additionalInfo : ''),
        severity,
        duration,
        category: 'mixed', // Since we now allow selection from multiple categories
        additionalInfo,
        doctorId: doctorId, // Backend will assign a doctor if none provided
        urgencyLevel: severity === 'critical' ? 'emergency' : severity === 'high' ? 'urgent' : 'routine'
      };

      console.log('🔍 Starting symptom analysis...', symptomData);

      try {
        const result = await diagnosticService.analyzeSymptoms(symptomData);
        
        // Check if we have a valid result with the expected structure
        if (!result || (!result.diagnosticReport && !result.aiAnalysis && !result.message)) {
          throw new Error('Invalid response from symptom analysis service');
        }
        
        // Handle different response formats from backend
        const analysisResult = result.diagnosticReport || result.aiAnalysis || result;
        setAnalysisResult(analysisResult);

        console.log('✅ Analysis completed successfully', analysisResult);

        // If in appointment mode, pass the analysis back
        if (appointmentMode && onAnalysisComplete) {
          onAnalysisComplete({
            symptoms: symptomData.symptoms,
            analysis: analysisResult,
            severity,
            duration,
            diagnosticReportId: analysisResult._id || analysisResult.reportId
          });
        }
      } catch (apiError) {
        console.warn('⚠️ API analysis failed, using fallback analysis', apiError);
        
        // NEVER redirect to login - provide fallback analysis
        const fallbackAnalysis = {
          _id: 'fallback-' + Date.now(),
          summary: `Based on your symptoms (${allSymptoms.join(', ')}), we recommend consulting with a healthcare professional for proper evaluation and treatment.`,
          recommendations: [
            'Consult with a qualified doctor for proper diagnosis',
            'Monitor your symptoms and note any changes',
            'Stay hydrated and get adequate rest',
            'Avoid self-medication without medical advice'
          ],
          recommendedSpecialty: determineSpecialtyFromSymptoms(allSymptoms),
          urgencyLevel: symptomData.urgencyLevel,
          confidence: 0.75
        };

        setAnalysisResult(fallbackAnalysis);

        console.log('🔄 Using fallback analysis', fallbackAnalysis);

        // If in appointment mode, pass the fallback analysis back
        if (appointmentMode && onAnalysisComplete) {
          onAnalysisComplete({
            symptoms: symptomData.symptoms,
            analysis: fallbackAnalysis,
            severity,
            duration,
            diagnosticReportId: fallbackAnalysis._id
          });
        }
      }

    } catch (err) {
      console.error('❌ Complete symptom analysis failure:', err);
      
      // NEVER show login-related errors to patients
      setError('Unable to complete analysis at this time. Please proceed with manual symptom description or try again later.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Helper function to determine specialty from symptoms
  const determineSpecialtyFromSymptoms = (symptoms) => {
    const symptomText = symptoms.join(' ').toLowerCase();
    
    if (symptomText.includes('heart') || symptomText.includes('chest') || symptomText.includes('palpitation')) {
      return 'Cardiologist';
    } else if (symptomText.includes('skin') || symptomText.includes('rash') || symptomText.includes('itch')) {
      return 'Dermatologist';
    } else if (symptomText.includes('eye') || symptomText.includes('vision') || symptomText.includes('sight')) {
      return 'Ophthalmologist';
    } else if (symptomText.includes('ear') || symptomText.includes('hearing') || symptomText.includes('throat')) {
      return 'ENT Specialist';
    } else if (symptomText.includes('headache') || symptomText.includes('migraine') || symptomText.includes('neurological')) {
      return 'Neurologist';
    } else if (symptomText.includes('stomach') || symptomText.includes('nausea') || symptomText.includes('digestive')) {
      return 'Gastroenterologist';
    } else {
      return 'General Physician';
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            {/* Symptom Categories */}
            <div className="space-y-4">
              {symptomCategories.map((category) => {
                const Icon = category.icon;
                const isOpen = openCategoryId === category.id;
                const categorySymptomCount = category.symptoms.filter(symptom => 
                  selectedSymptoms.includes(symptom)
                ).length;
                
                return (
                  <div key={category.id} className="symptom-category">
                    <div
                      className="symptom-category-header"
                      onClick={() => handleCategoryToggle(category.id)}
                    >
                      <div className="flex items-center">
                        <Icon className={`h-6 w-6 mr-3 ${category.color}`} />
                        <div>
                          <h4 className="font-semibold text-gray-900">{category.name}</h4>
                          {categorySymptomCount > 0 && (
                            <p className="text-sm text-blue-600 font-medium">
                              {categorySymptomCount} symptom{categorySymptomCount !== 1 ? 's' : ''} selected
                            </p>
                          )}
                        </div>
                      </div>
                      <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`} />
                    </div>
                    
                    {isOpen && (
                      <div className="symptom-category-content">
                        <div className="symptom-grid">
                          {category.symptoms.map((symptom) => (
                            <div
                              key={symptom}
                              className={`symptom-item ${
                                selectedSymptoms.includes(symptom) ? 'selected' : ''
                              }`}
                              onClick={() => handleSymptomToggle(symptom)}
                            >
                              <span>{symptom}</span>
                              {selectedSymptoms.includes(symptom) && (
                                <CheckCircle className="h-4 w-4 text-blue-600" />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Custom Symptoms */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-6">
              <h4 className="font-bold text-purple-900 mb-4 flex items-center">
                <Plus className="h-5 w-5 mr-2" />
                Add Custom Symptoms
              </h4>
              <div className="flex gap-3 mb-4">
                <input
                  id="customSymptom"
                  type="text"
                  placeholder="Describe your specific symptom..."
                  className="flex-1 px-4 py-3 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  onKeyPress={(e) => e.key === 'Enter' && addCustomSymptom()}
                />
                <button
                  onClick={addCustomSymptom}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 flex items-center gap-2 transition-all duration-200 font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
              {customSymptoms.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customSymptoms.map((symptom) => (
                    <span
                      key={symptom}
                      className="inline-flex items-center px-4 py-2 bg-white border-2 border-purple-300 text-purple-800 rounded-full text-sm font-medium shadow-sm"
                    >
                      {symptom}
                      <button
                        onClick={() => removeCustomSymptom(symptom)}
                        className="ml-2 text-purple-600 hover:text-red-600 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Symptoms Summary */}
            {(selectedSymptoms.length > 0 || customSymptoms.length > 0) && (
              <div className="selected-symptoms-summary">
                <h4 className="font-bold text-blue-900 mb-4 flex items-center">
                  <CheckCircle className="h-6 w-6 mr-2" />
                  Selected Symptoms ({selectedSymptoms.length + customSymptoms.length})
                </h4>
                <div className="selected-symptoms-grid">
                  {/* Standard symptoms */}
                  {selectedSymptoms.map((symptom) => (
                    <div
                      key={symptom}
                      className="selected-symptom-tag"
                      onClick={() => handleSymptomToggle(symptom)}
                    >
                      {symptom}
                      <X className="h-3 w-3" />
                    </div>
                  ))}
                  {/* Custom symptoms */}
                  {customSymptoms.map((symptom) => (
                    <div
                      key={`custom-${symptom}`}
                      className="selected-symptom-tag"
                      onClick={() => removeCustomSymptom(symptom)}
                    >
                      {symptom}
                      <span className="text-xs opacity-75">(custom)</span>
                      <X className="h-3 w-3" />
                    </div>
                  ))}
                </div>
                <p className="text-blue-700 text-sm mt-3 font-medium">
                  💡 Click on any symptom above to remove it from your selection
                </p>
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Severity & Duration</h3>
              
              {/* Severity */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  How severe are your symptoms?
                </label>
                <div className="space-y-2">
                  {severityLevels.map((level) => (
                    <label
                      key={level.value}
                      className={`flex items-start p-3 border rounded-lg cursor-pointer transition-all ${
                        severity === level.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="severity"
                        value={level.value}
                        checked={severity === level.value}
                        onChange={(e) => setSeverity(e.target.value)}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <span className={`font-medium ${level.color}`}>{level.label}</span>
                        <p className="text-sm text-gray-600">{level.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  How long have you been experiencing these symptoms?
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {durationOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`p-3 border rounded-lg cursor-pointer text-center transition-all ${
                        duration === option.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="duration"
                        value={option.value}
                        checked={duration === option.value}
                        onChange={(e) => setDuration(e.target.value)}
                        className="sr-only"
                      />
                      <span className="text-sm font-medium">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Additional info */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Information (Optional)
                </label>
                <textarea
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  rows={3}
                  placeholder="Any additional details about your symptoms, triggers, or patterns..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Analysis Results</h3>
              
              {isAnalyzing ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Analyzing your symptoms...</p>
                </div>
              ) : analysisResult ? (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">AI Analysis Summary</h4>
                    <p className="text-blue-800">{analysisResult.summary || analysisResult.aiAnalysis?.summary}</p>
                  </div>
                  
                  {analysisResult.recommendations && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <h4 className="font-semibold text-green-900 mb-2">Recommendations</h4>
                      <ul className="text-green-800 space-y-1">
                        {analysisResult.recommendations.map((rec, index) => (
                          <li key={index} className="flex items-start">
                            <CheckCircle className="h-4 w-4 mt-0.5 mr-2 flex-shrink-0" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {severity === 'critical' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center">
                        <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                        <h4 className="font-semibold text-red-900">Urgent Medical Attention Recommended</h4>
                      </div>
                      <p className="text-red-800 mt-2">
                        Based on the severity of your symptoms, we recommend seeking immediate medical attention.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={handleAnalyze}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  disabled={selectedSymptoms.length === 0 && customSymptoms.length === 0}
                >
                  <Activity className="h-5 w-5" />
                  Analyze Symptoms
                </button>
              )}
            </div>
          </motion.div>
        );

      default:
        return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return selectedSymptoms.length > 0 || customSymptoms.length > 0;
      case 2: return severity && duration;
      case 3: return true;
      default: return false;
    }
  };

  return (
    <div className="symptom-analyzer-wrapper">
      {/* Progress Steps */}
      <div className="symptom-analyzer-progress">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex-1 flex items-center">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 text-sm font-bold ${
                  currentStep >= step
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 border-blue-500 text-white shadow-lg'
                    : 'border-gray-300 text-gray-500 bg-white'
                }`}
              >
                {currentStep > step ? (
                  <CheckCircle className="h-6 w-6" />
                ) : (
                  step
                )}
              </div>
              {step < 3 && (
                <div
                  className={`flex-1 h-2 mx-4 rounded-full transition-all duration-300 ${
                    currentStep > step 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600' 
                      : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 text-center">
          <h3 className="text-lg font-bold text-gray-800">
            {currentStep === 1 && 'Select Your Symptoms'}
            {currentStep === 2 && 'Severity & Duration'}
            {currentStep === 3 && 'Analysis Results'}
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            {currentStep === 1 && 'Choose all symptoms you\'re experiencing'}
            {currentStep === 2 && 'Help us understand your condition better'}
            {currentStep === 3 && 'Review your symptom analysis'}
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="symptom-analyzer-error">
          <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0" />
          <div>
            <p className="font-semibold">Analysis Error</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Content area */}
      <div className="symptom-analyzer-content">
        {renderStepContent()}
      </div>
      
      {/* Navigation */}
      {currentStep < 3 && (
        <div className="symptom-analyzer-navigation">
          <button
            onClick={() => setCurrentStep(currentStep - 1)}
            disabled={currentStep === 1}
            className="btn-secondary"
          >
            <ChevronRight className="h-4 w-4 rotate-180" />
            Previous
          </button>
          <div className="text-center">
            <p className="text-sm text-gray-500">
              Step {currentStep} of 3
            </p>
          </div>
          <button
            onClick={() => setCurrentStep(currentStep + 1)}
            disabled={!canProceed()}
            className="btn-primary"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default SymptomAnalyzer;