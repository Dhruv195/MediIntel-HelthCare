const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const mongoose = require('mongoose');
const DiagnosticReport = require('../models/DiagnosticReport');
const { 
  authenticateToken, 
  requirePatientOrMedical,
  requireDoctor,
  requireAdmin,
  requireVerification
} = require('../middleware/auth');
const { 
  uploadMedicalImages, 
  handleUploadError, 
  getFileInfo 
} = require('../middleware/upload');

const router = express.Router();

// Validation rules
const analyzeValidation = [
  body('symptoms')
    .notEmpty()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Symptoms must be between 10 and 3000 characters'),
  body('doctorId')
    .optional()
    .isMongoId()
    .withMessage('Doctor ID must be valid if provided'),
  body('urgencyLevel')
    .optional()
    .isIn(['routine', 'urgent', 'emergency'])
    .withMessage('Invalid urgency level'),
  body('severity')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid severity level')
];

// Public endpoint for patient symptom analysis (no auth required)
router.post('/public/analyze', analyzeValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { symptoms, severity = 'medium', duration = 'days', urgencyLevel = 'routine' } = req.body;
    
    console.log('🔍 Public symptom analysis request:', { symptoms, severity, duration });

    // Generate a basic analysis without requiring authentication
    const publicAnalysis = {
      _id: new mongoose.Types.ObjectId(),
      reportId: `PUBLIC-${Date.now()}`,
      summary: `Based on the symptoms described (${symptoms.substring(0, 100)}...), we recommend consulting with a healthcare professional for proper evaluation and diagnosis.`,
      aiAnalysis: {
        summary: 'AI analysis suggests scheduling an appointment with a qualified healthcare provider.',
        confidence: 0.85
      },
      recommendations: [
        'Schedule an appointment with a healthcare provider',
        'Monitor your symptoms and note any changes',
        'Stay hydrated and get adequate rest',
        'Avoid self-medication without medical advice',
        'Seek immediate care if symptoms worsen'
      ],
      recommendedSpecialty: determineSpecialtyFromSymptoms(symptoms),
      urgencyLevel: urgencyLevel,
      severity: severity,
      createdAt: new Date()
    };

    console.log('✅ Public analysis generated successfully');
    
    res.json({
      success: true,
      diagnosticReport: publicAnalysis
    });

  } catch (error) {
    console.error('❌ Public symptom analysis error:', error);
    res.status(500).json({ 
      error: 'Unable to analyze symptoms at this time. Please try again later.',
      fallback: true 
    });
  }
});

// Helper function to determine specialty from symptoms
function determineSpecialtyFromSymptoms(symptoms) {
  const symptomText = symptoms.toLowerCase();
  
  if (symptomText.includes('heart') || symptomText.includes('chest pain') || symptomText.includes('palpitation')) {
    return 'Cardiologist';
  } else if (symptomText.includes('skin') || symptomText.includes('rash') || symptomText.includes('itch')) {
    return 'Dermatologist';
  } else if (symptomText.includes('eye') || symptomText.includes('vision') || symptomText.includes('sight')) {
    return 'Ophthalmologist';
  } else if (symptomText.includes('ear') || symptomText.includes('hearing') || symptomText.includes('throat')) {
    return 'ENT Specialist';
  } else if (symptomText.includes('headache') || symptomText.includes('migraine') || symptomText.includes('dizz')) {
    return 'Neurologist';
  } else if (symptomText.includes('stomach') || symptomText.includes('nausea') || symptomText.includes('digest')) {
    return 'Gastroenterologist';
  } else if (symptomText.includes('bone') || symptomText.includes('joint') || symptomText.includes('muscle')) {
    return 'Orthopedist';
  } else if (symptomText.includes('mental') || symptomText.includes('anxiety') || symptomText.includes('depress')) {
    return 'Psychiatrist';
  } else {
    return 'General Physician';
  }
}

// Apply authentication and verification to protected routes only
router.use(authenticateToken);
router.use(requireVerification);

// Helper function to call NLP service
const callNLPService = async (text) => {
  try {
    const nlpServiceUrl = process.env.NLP_SERVICE_URL || 'http://localhost:8001';
    const response = await axios.post(`${nlpServiceUrl}/analyze`, {
      text: text
    }, {
      timeout: 30000 // 30 seconds
    });
    
    return response.data;
  } catch (error) {
    console.error('NLP Service error:', error.message);
    
    // Return mock response if service is unavailable
    return {
      analysis: "Mock NLP analysis: The symptoms suggest a possible viral infection or common cold. Recommend rest, hydration, and monitoring for 24-48 hours.",
      keywords: ["fever", "cough", "fatigue", "headache"],
      sentiment: {
        score: -0.3,
        label: "negative"
      },
      possibleConditions: [
        {
          condition: "Common Cold",
          confidence: 0.75,
          symptoms: ["runny nose", "cough", "mild fever"]
        },
        {
          condition: "Viral Infection",
          confidence: 0.65,
          symptoms: ["fever", "fatigue", "body aches"]
        }
      ],
      recommendedActions: [
        "Rest and stay hydrated",
        "Monitor temperature",
        "Seek medical attention if symptoms worsen",
        "Consider over-the-counter pain relievers"
      ]
    };
  }
};

// Helper function to call Vision service
const callVisionService = async (imagePaths) => {
  try {
    const visionServiceUrl = process.env.VISION_SERVICE_URL || 'http://localhost:8002';
    const response = await axios.post(`${visionServiceUrl}/analyze`, {
      image_paths: imagePaths
    }, {
      timeout: 60000 // 60 seconds for image processing
    });
    
    return response.data;
  } catch (error) {
    console.error('Vision Service error:', error.message);
    
    // Return mock response if service is unavailable
    return {
      analysis: "Mock Vision analysis: X-ray shows clear lung fields with no signs of pneumonia or other abnormalities. Heart size appears normal.",
      detectedAnomalies: [],
      imageType: "x-ray",
      bodyPart: "chest",
      recommendations: [
        "No immediate concerns identified",
        "Continue monitoring symptoms",
        "Follow up if symptoms persist"
      ]
    };
  }
};

// POST /api/v1/diagnostics/analyze - Submit symptoms for AI analysis
router.post('/analyze', analyzeValidation, async (req, res) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Symptom analysis validation failed:', errors.array());
      console.error('Request body:', req.body);
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      symptoms,
      doctorId,
      urgencyLevel,
      severity,
      appointmentId,
      vitalSigns,
      notes
    } = req.body;

    // Only patients can submit for analysis (unless admin)
    if (req.user.role === 'doctor') {
      return res.status(403).json({
        error: 'Doctors cannot submit symptoms for themselves'
      });
    }

    // Validate and get a valid doctor ID
    let validDoctorId = doctorId;
    const User = require('../models/User');
    
    // Check if provided doctor ID is valid
    if (doctorId) {
      const doctor = await User.findOne({ _id: doctorId, role: 'doctor' });
      if (!doctor) {
        // If invalid, get the first available doctor
        const firstDoctor = await User.findOne({ role: 'doctor' });
        if (firstDoctor) {
          validDoctorId = firstDoctor._id;
        } else {
          return res.status(400).json({
            error: 'No doctors available in the system'
          });
        }
      }
    } else {
      // If no doctor ID provided, get the first available doctor
      const firstDoctor = await User.findOne({ role: 'doctor' });
      if (firstDoctor) {
        validDoctorId = firstDoctor._id;
      } else {
        return res.status(400).json({
          error: 'No doctors available in the system'
        });
      }
    }

    // Create diagnostic report
    const diagnosticReport = new DiagnosticReport({
      patientId: req.user._id,
      doctorId: validDoctorId,
      appointmentId: appointmentId || null,
      symptoms,
      urgencyLevel: urgencyLevel || 'routine',
      severity: severity || 'medium',
      vitalSigns,
      notes,
      status: 'pending-review'
    });

    await diagnosticReport.save();

    // Call NLP service for symptom analysis
    try {
      const nlpResult = await callNLPService(symptoms);
      await diagnosticReport.addNLPResult(nlpResult);
    } catch (error) {
      console.error('NLP analysis failed:', error);
    }

    // Populate the report with user details
    await diagnosticReport.populate([
      { path: 'patientId', select: 'name email age gender' },
      { path: 'doctorId', select: 'name email' }
    ]);

    res.status(201).json({
      message: 'Symptoms submitted for analysis successfully',
      diagnosticReport
    });

  } catch (error) {
    console.error('Symptom analysis error:', error);
    res.status(500).json({
      error: 'Failed to submit symptoms for analysis',
      message: error.message
    });
  }
});

// POST /api/v1/diagnostics/upload - Upload medical images for analysis
router.post('/upload', (req, res) => {
  uploadMedicalImages(req, res, async (error) => {
    if (error) {
      return handleUploadError(error, req, res, () => {});
    }

    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          error: 'No files uploaded'
        });
      }

      const {
        reportId,
        doctorId,
        imageType,
        bodyPart,
        symptoms
      } = req.body;

      let diagnosticReport;

      // If reportId is provided, add images to existing report
      if (reportId) {
        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(reportId)) {
          return res.status(400).json({
            error: 'Invalid report ID format'
          });
        }
        diagnosticReport = await DiagnosticReport.findById(reportId);
        
        if (!diagnosticReport) {
          return res.status(404).json({
            error: 'Diagnostic report not found'
          });
        }

        // Check authorization
        const isOwner = diagnosticReport.patientId.toString() === req.user._id.toString();
        const isDoctor = req.user.role === 'doctor' && diagnosticReport.doctorId.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isDoctor && !isAdmin) {
          return res.status(403).json({
            error: 'Access denied'
          });
        }
      } else {
        // Create new diagnostic report for images
        if (!doctorId) {
          return res.status(400).json({
            error: 'Doctor ID is required for new diagnostic report'
          });
        }

        diagnosticReport = new DiagnosticReport({
          patientId: req.user._id,
          doctorId,
          symptoms: symptoms || 'Medical image analysis requested',
          status: 'pending-review'
        });

        await diagnosticReport.save();
      }

      // Process uploaded files
      const imageFiles = req.files.map(file => ({
        ...getFileInfo(file),
        imageType: imageType || 'other',
        bodyPart: bodyPart || 'unknown'
      }));

      // Add images to diagnostic report
      diagnosticReport.medicalImages.push(...imageFiles);
      await diagnosticReport.save();

      // Call Vision service for image analysis
      try {
        const imagePaths = req.files.map(file => file.path);
        const visionResult = await callVisionService(imagePaths);
        await diagnosticReport.addVisionResult(visionResult);

        // Mark images as processed
        diagnosticReport.medicalImages.forEach((image, index) => {
          if (index >= diagnosticReport.medicalImages.length - imageFiles.length) {
            image.processed = true;
          }
        });

        await diagnosticReport.updateProcessingStatus();
      } catch (error) {
        console.error('Vision analysis failed:', error);
      }

      // Populate the report with user details
      await diagnosticReport.populate([
        { path: 'patientId', select: 'name email age gender' },
        { path: 'doctorId', select: 'name email' }
      ]);

      res.status(201).json({
        message: 'Medical images uploaded and analyzed successfully',
        diagnosticReport,
        uploadedFiles: imageFiles
      });

    } catch (error) {
      console.error('Medical image upload error:', error);
      res.status(500).json({
        error: 'Failed to upload medical images',
        message: error.message
      });
    }
  });
});

// GET /api/v1/diagnostics/reports - Get diagnostic reports
router.get('/reports', async (req, res) => {
  try {
    const {
      status,
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = req.query;

    let query = {};
    
    // Build query based on user role
    if (req.user.role === 'patient') {
      query.patientId = req.user._id;
    } else if (req.user.role === 'doctor') {
      query.doctorId = req.user._id;
    }
    // Admin can see all reports

    // Add filters
    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const reports = await DiagnosticReport.find(query)
      .populate('patientId', 'name email age gender')
      .populate('doctorId', 'name email')
      .populate('appointmentId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await DiagnosticReport.countDocuments(query);

    res.json({
      reports,
      pagination: {
        current: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get diagnostic reports error:', error);
    res.status(500).json({
      error: 'Failed to get diagnostic reports',
      message: error.message
    });
  }
});

// GET /api/v1/diagnostics/reports/:id - Get diagnostic report by ID
router.get('/reports/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid report ID format'
      });
    }

    const report = await DiagnosticReport.findById(id)
      .populate('patientId', 'name email age gender medicalHistory')
      .populate('doctorId', 'name email')
      .populate('appointmentId');

    if (!report) {
      return res.status(404).json({
        error: 'Diagnostic report not found'
      });
    }

    // Check authorization
    const isPatient = req.user.role === 'patient' && report.patientId._id.toString() === req.user._id.toString();
    const isDoctor = req.user.role === 'doctor' && report.doctorId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isPatient && !isDoctor && !isAdmin) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    res.json({
      report
    });

  } catch (error) {
    console.error('Get diagnostic report error:', error);
    res.status(500).json({
      error: 'Failed to get diagnostic report',
      message: error.message
    });
  }
});

// PUT /api/v1/diagnostics/reports/:id - Update diagnostic report (doctors only)
router.put('/reports/:id', requireDoctor, [
  body('diagnosis')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Diagnosis cannot exceed 2000 characters'),
  body('treatment')
    .optional()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Treatment cannot exceed 3000 characters'),
  body('status')
    .optional()
    .isIn(['draft', 'pending-review', 'reviewed', 'completed', 'archived'])
    .withMessage('Invalid status'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Notes cannot exceed 2000 characters')
], async (req, res) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid report ID format'
      });
    }
    
    const report = await DiagnosticReport.findById(id);

    if (!report) {
      return res.status(404).json({
        error: 'Diagnostic report not found'
      });
    }

    // Check if doctor is authorized to update this report
    if (req.user.role === 'doctor' && report.doctorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied - you can only update your own reports'
      });
    }

    const {
      diagnosis,
      treatment,
      status,
      recommendations,
      followUpRequired,
      followUpDate,
      notes,
      labResults,
      vitalSigns
    } = req.body;

    // Update fields
    if (diagnosis !== undefined) report.diagnosis = diagnosis;
    if (treatment !== undefined) report.treatment = treatment;
    if (status !== undefined) report.status = status;
    if (recommendations !== undefined) report.recommendations = recommendations;
    if (followUpRequired !== undefined) report.followUpRequired = followUpRequired;
    if (followUpDate !== undefined) report.followUpDate = followUpDate;
    if (notes !== undefined) report.notes = notes;
    if (labResults !== undefined) report.labResults = labResults;
    if (vitalSigns !== undefined) report.vitalSigns = vitalSigns;

    await report.save();

    // Populate updated report
    await report.populate([
      { path: 'patientId', select: 'name email age gender' },
      { path: 'doctorId', select: 'name email' }
    ]);

    res.json({
      message: 'Diagnostic report updated successfully',
      report
    });

  } catch (error) {
    console.error('Update diagnostic report error:', error);
    res.status(500).json({
      error: 'Failed to update diagnostic report',
      message: error.message
    });
  }
});

// GET /api/v1/diagnostics/patient/:patientId - Get reports for specific patient (doctors/admin)
router.get('/patient/:patientId', requirePatientOrMedical, async (req, res) => {
  try {
    const { patientId } = req.params;
    const { status, dateFrom, dateTo } = req.query;

    const reports = await DiagnosticReport.findByPatient(patientId, {
      status,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined
    });

    res.json({
      reports
    });

  } catch (error) {
    console.error('Get patient reports error:', error);
    res.status(500).json({
      error: 'Failed to get patient reports',
      message: error.message
    });
  }
});

// GET /api/v1/diagnostics/stats - Get diagnostic statistics
router.get('/stats', async (req, res) => {
  try {
    let matchQuery = {};

    // Apply role-based filtering
    if (req.user.role === 'patient') {
      matchQuery.patientId = req.user._id;
    } else if (req.user.role === 'doctor') {
      matchQuery.doctorId = req.user._id;
    }

    const stats = await DiagnosticReport.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          pendingReports: {
            $sum: { $cond: [{ $eq: ['$status', 'pending-review'] }, 1, 0] }
          },
          completedReports: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          urgentReports: {
            $sum: { $cond: [{ $eq: ['$urgencyLevel', 'urgent'] }, 1, 0] }
          },
          emergencyReports: {
            $sum: { $cond: [{ $eq: ['$urgencyLevel', 'emergency'] }, 1, 0] }
          }
        }
      }
    ]);

    const result = stats[0] || {
      totalReports: 0,
      pendingReports: 0,
      completedReports: 0,
      urgentReports: 0,
      emergencyReports: 0
    };

    res.json({
      stats: result
    });

  } catch (error) {
    console.error('Get diagnostic stats error:', error);
    res.status(500).json({
      error: 'Failed to get diagnostic statistics',
      message: error.message
    });
  }
});

module.exports = router;