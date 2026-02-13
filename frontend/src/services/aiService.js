import api from './api';

const aiService = {
  // Analyze symptoms
  analyzeSymptoms: async ({ symptoms, age, gender, language = 'en' }) => {
    try {
      const response = await api.post('/ai/analyze-symptoms', {
        symptoms,
        patientInfo: { age, gender },
        language
      });
      return response.data;
    } catch (error) {
      console.error('Analyze symptoms error:', error);
      throw error.response?.data || error;
    }
  },

  // Get doctor AI analysis
  getDoctorAIAnalysis: async (appointmentId) => {
    try {
      const response = await api.get(`/ai/analysis/${appointmentId}`);
      return response.data;
    } catch (error) {
      console.error('Get AI analysis error:', error);
      throw error.response?.data || error;
    }
  },

  // Generate patient history summary
  generatePatientSummary: async (patientIdentifier) => {
    try {
      const response = await api.post('/ai/patient-summary', {
        patientIdentifier
      });
      return response.data;
    } catch (error) {
      console.error('Generate patient summary error:', error);
      throw error.response?.data || error;
    }
  },

  // Analyze medical images
  analyzeMedicalImage: async (imageFile, imageType) => {
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('imageType', imageType);

      const response = await api.post('/ai/analyze-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Analyze medical image error:', error);
      throw error.response?.data || error;
    }
  },

  // Get treatment recommendations
  getTreatmentRecommendations: async (diagnosisId, patientInfo) => {
    try {
      const response = await api.post('/ai/treatment-recommendations', {
        diagnosisId,
        patientInfo
      });
      return response.data;
    } catch (error) {
      console.error('Get treatment recommendations error:', error);
      throw error.response?.data || error;
    }
  },

  // Get doctor insights for dashboard
  getDoctorInsights: async () => {
    try {
      const response = await api.get('/ai/doctor-insights');
      return response.data;
    } catch (error) {
      console.error('Get doctor insights error:', error);
      // Return mock data for now
      return {
        patientPreparation: [
          "Patient John has a history of hypertension - monitor blood pressure",
          "Review previous MRI results for Sarah before consultation",
          "Patient Michael's symptoms suggest follow-up needed on diabetes management"
        ],
        workloadOptimization: "Consider scheduling shorter follow-up appointments between 2-3 PM to optimize patient flow",
        revenueAnalysis: "Video consultations showing 15% higher completion rates this week"
      };
    }
  },

  // Mock AI responses for Phase 1
  getMockSymptomAnalysis: (symptoms) => {
    const keywords = symptoms.toLowerCase();
    let specialty = 'General Physician';
    let urgency = 'routine';
    let confidence = 0.85;

    // Simple keyword matching for specialty
    if (keywords.includes('heart') || keywords.includes('chest pain') || keywords.includes('breathing')) {
      specialty = 'Cardiology';
      urgency = 'urgent';
      confidence = 0.92;
    } else if (keywords.includes('skin') || keywords.includes('rash') || keywords.includes('itching')) {
      specialty = 'Dermatology';
      confidence = 0.88;
    } else if (keywords.includes('child') || keywords.includes('baby') || keywords.includes('infant')) {
      specialty = 'Pediatrics';
      confidence = 0.90;
    } else if (keywords.includes('ear') || keywords.includes('throat') || keywords.includes('nose')) {
      specialty = 'ENT';
      confidence = 0.87;
    } else if (keywords.includes('stomach') || keywords.includes('digestion') || keywords.includes('abdomen')) {
      specialty = 'Gastroenterology';
      confidence = 0.86;
    }

    return {
      specialtyRecommendation: {
        primary: { specialty, confidence },
        secondary: [
          { specialty: 'General Physician', confidence: 0.75 }
        ]
      },
      urgencyAssessment: {
        urgencyLevel: urgency,
        urgencyScore: urgency === 'urgent' ? 8 : 3,
        recommendations: [
          urgency === 'urgent' 
            ? 'Seek medical attention within 24 hours'
            : 'Schedule an appointment at your convenience'
        ]
      },
      symptomProcessing: {
        extractedSymptoms: symptoms.split(/[,.]/).filter(s => s.trim()).slice(0, 5),
        keySymptoms: symptoms.split(/[,.]/).filter(s => s.trim()).slice(0, 3)
      },
      confidence: confidence
    };
  }
};

export default aiService;