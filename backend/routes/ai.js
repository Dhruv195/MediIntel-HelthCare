const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const BasicAIAnalysis = require('../models/BasicAIAnalysis');
const Appointment = require('../models/Appointment');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/v1/ai/doctor-insights - Get AI insights for doctor dashboard
router.get('/doctor-insights', async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get recent appointments for insights
    const recentAppointments = await Appointment.find({
      doctorId: userId,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    }).limit(10);

    // Mock AI insights based on appointments
    const insights = {
      patientPreparation: [
        "Review patient medical history before consultation",
        "Check for any medication allergies mentioned in booking",
        "Prepare relevant diagnostic tools based on symptoms"
      ],
      workloadOptimization: "Consider scheduling buffer time between high-complexity cases to maintain quality care",
      revenueAnalysis: `${recentAppointments.length} appointments this week showing steady patient flow`
    };

    // Add dynamic insights if we have appointment data
    if (recentAppointments.length > 0) {
      const urgentCases = recentAppointments.filter(apt => 
        apt.appointmentDetails?.urgency === 'urgent'
      ).length;
      
      if (urgentCases > 0) {
        insights.patientPreparation.unshift(
          `${urgentCases} urgent case${urgentCases > 1 ? 's' : ''} requiring immediate attention`
        );
      }
    }

    res.json(insights);
  } catch (error) {
    console.error('Get doctor insights error:', error);
    res.status(500).json({
      error: 'Failed to get AI insights',
      message: error.message
    });
  }
});

// GET /api/v1/ai/analysis/:appointmentId - Get AI analysis for specific appointment
router.get('/analysis/:appointmentId', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user._id;

    // Verify appointment belongs to doctor
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctorId: userId
    });

    if (!appointment) {
      return res.status(404).json({
        error: 'Appointment not found'
      });
    }

    // Get AI analysis
    const analysis = await BasicAIAnalysis.findOne({ 
      appointmentId 
    });

    if (!analysis) {
      return res.status(404).json({
        error: 'AI analysis not available for this appointment'
      });
    }

    // Mark as accessed by doctor
    if (!analysis.accessInfo.doctorAccessed) {
      analysis.accessInfo.doctorAccessed = true;
      analysis.accessInfo.doctorAccessedAt = new Date();
      await analysis.save();
    }

    res.json({
      analysis: {
        urgencyScore: analysis.urgencyAssessment?.urgencyScore,
        urgencyLevel: analysis.urgencyAssessment?.urgencyLevel,
        specialtyRecommendation: analysis.specialtyRecommendation,
        keySymptoms: analysis.symptomProcessing?.extractedSymptoms,
        riskFactors: analysis.urgencyAssessment?.riskFactors,
        recommendations: analysis.urgencyAssessment?.recommendations,
        confidence: analysis.confidence,
        processedAt: analysis.createdAt
      }
    });
  } catch (error) {
    console.error('Get AI analysis error:', error);
    res.status(500).json({
      error: 'Failed to get AI analysis',
      message: error.message
    });
  }
});

// POST /api/v1/ai/analyze-symptoms - Analyze symptoms (mock for Phase 1)
router.post('/analyze-symptoms', async (req, res) => {
  try {
    const { symptoms, patientInfo, language = 'en' } = req.body;

    if (!symptoms) {
      return res.status(400).json({
        error: 'Symptoms are required'
      });
    }

    // Mock AI analysis (in production, this would call actual AI service)
    const keywords = symptoms.toLowerCase();
    let specialty = 'General Medicine';
    let urgencyLevel = 'routine';
    let urgencyScore = 3;
    let confidence = 0.85;

    // Simple keyword-based analysis
    if (keywords.includes('chest pain') || keywords.includes('heart') || keywords.includes('breathing')) {
      specialty = 'Cardiology';
      urgencyLevel = 'urgent';
      urgencyScore = 8;
      confidence = 0.92;
    } else if (keywords.includes('severe headache') || keywords.includes('vision') || keywords.includes('neurological')) {
      specialty = 'Neurology';
      urgencyLevel = 'urgent';
      urgencyScore = 7;
      confidence = 0.88;
    } else if (keywords.includes('skin') || keywords.includes('rash') || keywords.includes('itching')) {
      specialty = 'Dermatology';
      confidence = 0.90;
    } else if (keywords.includes('stomach') || keywords.includes('digestion') || keywords.includes('abdomen')) {
      specialty = 'Gastroenterology';
      confidence = 0.87;
    }

    const analysis = {
      specialtyRecommendation: {
        primary: { specialty, confidence },
        secondary: [
          { specialty: 'General Medicine', confidence: 0.75 }
        ]
      },
      urgencyAssessment: {
        urgencyLevel,
        urgencyScore,
        riskFactors: urgencyLevel === 'urgent' ? [
          { factor: 'Symptoms require immediate medical attention', severity: 'high' }
        ] : [],
        recommendations: [
          urgencyLevel === 'urgent' 
            ? 'Seek medical attention within 24 hours'
            : 'Schedule an appointment at your convenience'
        ]
      },
      symptomProcessing: {
        extractedSymptoms: symptoms.split(/[,.]/).filter(s => s.trim()).slice(0, 5),
        keySymptoms: symptoms.split(/[,.]/).filter(s => s.trim()).slice(0, 3),
        language: language
      },
      confidence,
      processedAt: new Date()
    };

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Analyze symptoms error:', error);
    res.status(500).json({
      error: 'Failed to analyze symptoms',
      message: error.message
    });
  }
});

module.exports = router;
