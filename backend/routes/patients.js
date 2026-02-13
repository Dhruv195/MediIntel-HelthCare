const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Patient = require('../models/Patient');
const Visit = require('../models/Visit');
const Document = require('../models/Document');
const User = require('../models/User');
const twilioService = require('../services/twilioService');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// ========== NOTIFICATION HELPER ==========
async function sendPatientRegistrationNotifications(patient, clinicId, registeredByUser) {
  try {
    // Get clinic consent for this patient
    const consent = patient.getConsentForClinic(clinicId);
    
    // Only send notifications if patient has given consent
    if (!consent.sms && !consent.whatsapp && !consent.email) {
      console.log(`📱 No consent given for patient ${patient.name} - skipping notifications`);
      return;
    }
    
    // Get clinic/doctor information
    const doctor = await User.findById(registeredByUser._id).populate('organizationInfo.organizationId');
    const clinicName = doctor?.organizationInfo?.organizationId?.name || doctor?.practiceInfo?.clinicName || 'MediIntel Clinic';
    
    console.log(`📬 Sending registration notifications to ${patient.name} (consent: SMS:${consent.sms}, WhatsApp:${consent.whatsapp}, Email:${consent.email})`);
    
    // Prepare notification content
    const welcomeSubject = `Welcome to ${clinicName}!`;
    const welcomeMessage = `Hi ${patient.name}! Welcome to ${clinicName}. You have been successfully registered in our system. You can now book appointments and receive important health updates. For any assistance, please contact our reception.`;
    
    const welcomeEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Welcome to ${clinicName}!</h1>
          <p style="margin: 5px 0; opacity: 0.9;">Patient Registration Successful</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Hello ${patient.name}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #555;">
            We're delighted to welcome you to our healthcare family. Your registration has been successfully completed.
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
            <h3 style="color: #333; margin-top: 0;">Your Registration Details</h3>
            <p><strong>Name:</strong> ${patient.name}</p>
            <p><strong>Phone:</strong> ${patient.phone}</p>
            ${patient.email ? `<p><strong>Email:</strong> ${patient.email}</p>` : ''}
            <p><strong>Registered at:</strong> ${clinicName}</p>
            <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString('en-IN')}</p>
          </div>
          
          <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="color: #1976d2; margin-top: 0;">What's Next?</h4>
            <ul style="color: #555; margin: 0; padding-left: 20px;">
              <li>You can now book appointments online or by calling us</li>
              <li>You'll receive appointment confirmations and reminders</li>
              <li>Access your medical records and reports</li>
              <li>Get important health updates and notifications</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            <p style="color: #888; font-size: 14px;">
              Thank you for choosing ${clinicName} for your healthcare needs.
            </p>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">This is an automated message from ${clinicName}</p>
          <p style="margin: 5px 0; opacity: 0.7;">Patient ID: ${patient._id}</p>
        </div>
      </div>
    `;
    
    const results = [];
    
    // Send Email if consent given
    if (consent.email && patient.email) {
      try {
        const emailResult = await twilioService.sendEmail({
          to: patient.email,
          subject: welcomeSubject,
          html: welcomeEmailHtml
        });
        results.push({ type: 'email', success: true, result: emailResult });
        console.log(`📧 Registration email sent to ${patient.email}`);
      } catch (error) {
        results.push({ type: 'email', success: false, error: error.message });
        console.error(`❌ Registration email failed for ${patient.email}:`, error.message);
      }
    }
    
    // Send SMS if consent given
    if (consent.sms && patient.phone) {
      try {
        const smsResult = await twilioService.sendSMS({
          to: patient.phone,
          message: welcomeMessage
        });
        results.push({ type: 'sms', success: true, result: smsResult });
        console.log(`📱 Registration SMS sent to ${patient.phone}`);
      } catch (error) {
        results.push({ type: 'sms', success: false, error: error.message });
        console.error(`❌ Registration SMS failed for ${patient.phone}:`, error.message);
      }
    }
    
    // Send WhatsApp if consent given
    if (consent.whatsapp && patient.phone) {
      try {
        const whatsappResult = await twilioService.sendWhatsApp({
          to: patient.phone,
          message: welcomeMessage
        });
        results.push({ type: 'whatsapp', success: true, result: whatsappResult });
        console.log(`📱 Registration WhatsApp sent to ${patient.phone}`);
      } catch (error) {
        results.push({ type: 'whatsapp', success: false, error: error.message });
        console.error(`❌ Registration WhatsApp failed for ${patient.phone}:`, error.message);
      }
    }
    
    return results;
    
  } catch (error) {
    console.error('❌ Error in patient registration notifications:', error);
    throw error;
  }
}

// ========== VISIT CONFIRMATION NOTIFICATIONS ==========
async function sendVisitConfirmationNotifications(visit, patient, createdByUser) {
  try {
    // Get clinic/doctor information
    const doctor = await User.findById(visit.doctor).populate('organizationInfo.organizationId');
    const clinicName = doctor?.organizationInfo?.organizationId?.name || doctor?.practiceInfo?.clinicName || 'MediIntel Clinic';
    
    console.log(`📬 Sending visit confirmation notifications to ${patient.name} (ALWAYS SEND - regardless of consent)`);
    
    // Calculate queue position and estimated wait time
    const Visit = require('../models/Visit');
    const todayVisits = await Visit.find({
      doctor: visit.doctor,
      visitDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lte: new Date().setHours(23, 59, 59, 999)
      },
      queueStatus: { $in: ['waiting', 'with_doctor'] }
    }).sort({ tokenNumber: 1 });
    
    const queuePosition = todayVisits.findIndex(v => v._id.toString() === visit._id.toString()) + 1;
    const estimatedWaitTime = queuePosition * 15; // 15 minutes per patient
    
    // Prepare notification content
    const visitDate = new Date(visit.visitDate).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    // Use the enhanced appointment confirmation method with time slots
    const notificationResults = await twilioService.sendAppointmentConfirmation({
      patientEmail: patient.email,
      patientPhone: patient.phone,
      patientName: patient.name,
      doctorName: doctor?.name || 'Doctor',
      appointmentDate: visitDate,
      appointmentTime: 'TBD', // Will trigger queue-based estimation
      queueToken: visit.tokenNumber,
      clinicName: clinicName,
      clinicAddress: doctor?.practiceInfo?.address || '',
      appointmentId: visit._id.toString(),
      queuePosition: queuePosition,
      estimatedWaitTime: estimatedWaitTime,
      forceNotification: true // Force notification regardless of consent
    });
    
    console.log('📬 Visit notification results:', notificationResults);
    return notificationResults;
    
  } catch (error) {
    console.error('❌ Error in visit confirmation notifications:', error);
    throw error;
  }
}

// ========== VALIDATION RULES ==========
const patientValidation = [
  body('phone')
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please provide a valid Indian mobile number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('age')
    .optional()
    .isInt({ min: 0, max: 150 })
    .withMessage('Age must be between 0 and 150'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('Invalid gender')
];

const visitValidation = [
  body('symptoms')
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('Symptoms must be between 3 and 500 characters'),
  body('doctorId')
    .isMongoId()
    .withMessage('Invalid doctor ID'),
  body('consultationFee')
    .isFloat({ min: 0 })
    .withMessage('Consultation fee must be a positive number')
];

// ========== GET ALL PATIENTS ==========
router.get('/', async (req, res) => {
  try {
    const { 
      search, 
      status, 
      sortBy = 'recent', 
      page = 1, 
      limit = 50 
    } = req.query;
    
    // Determine clinic based on user's organization
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    
    // Build base query - support both old and new clinic structures
    const query = {
      $or: [
        { clinic: clinicId }, // Backward compatibility
        { 'clinics.clinicId': clinicId, 'clinics.isActive': true } // New multi-clinic structure
      ]
    };
    
    // Add search filter - improved fuzzy search
    if (search && search.trim()) {
      const searchTerm = search.trim();
      const phoneDigits = searchTerm.replace(/\D/g, '');
      
      query.$or = [
        // Name search - split by words for better matching
        { name: new RegExp(searchTerm.split(' ').join('.*'), 'i') },
        // Phone number search - exact and partial matches
        ...(phoneDigits ? [
          { phone: { $regex: phoneDigits, $options: 'i' } },
          { phone: { $regex: `^${phoneDigits}`, $options: 'i' } },
          { phone: { $regex: `${phoneDigits}$`, $options: 'i' } }
        ] : []),
        // Email search
        { email: new RegExp(searchTerm, 'i') },
        // Patient ID search (if it looks like an ID)
        ...(searchTerm.length >= 3 ? [
          { _id: { $regex: searchTerm, $options: 'i' } }
        ] : [])
      ];
      
      // Remove duplicates from $or array
      query.$or = query.$or.filter((item, index, self) => 
        index === self.findIndex(t => JSON.stringify(t) === JSON.stringify(item))
      );
    }
    
    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'name':
        sortOptions = { name: 1 };
        break;
      case 'age':
        sortOptions = { age: 1 };
        break;
      case 'visits':
        sortOptions = { totalVisits: -1 };
        break;
      case 'recent':
      default:
        sortOptions = { lastVisitDate: -1, createdAt: -1 };
    }
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const patients = await Patient.find(query)
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip(skip)
      .lean();
    
    // Get total count
    const total = await Patient.countDocuments(query);
    
    // Calculate stats
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const allPatients = await Patient.find({ clinic: clinicId }).lean();
    const stats = {
      total: allPatients.length,
      active: allPatients.filter(p => p.lastVisitDate && new Date(p.lastVisitDate) > weekAgo).length,
      newThisMonth: allPatients.filter(p => new Date(p.createdAt) > thisMonth).length,
      returningPatients: allPatients.filter(p => p.totalVisits > 1).length
    };
    
    res.json({
      patients,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Patients list error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patients', 
      message: error.message 
    });
  }
});

// ========== SEARCH/GET PATIENT BY PHONE ==========
router.get('/search', async (req, res) => {
  try {
    const { q, phone } = req.query;
    
    // Determine clinic based on user's organization
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    
    let patient = null;
    
    if (phone) {
      // Direct phone lookup - check if patient exists globally first
      const phoneNumber = phone.replace(/\D/g, '').slice(-10);
      patient = await Patient.findOne({ phone: phoneNumber })
        .populate('visitHistory')
        .populate('documents');
      
      if (patient) {
        // Check if patient is active in current clinic
        const isActiveInClinic = patient.isActiveInClinic(clinicId);
        if (!isActiveInClinic) {
          // Patient exists but not in this clinic - return for auto-population
          return res.json({ 
            found: true, 
            patient: {
              _id: patient._id,
              name: patient.name,
              phone: patient.phone,
              age: patient.age,
              gender: patient.gender,
              email: patient.email,
              bloodGroup: patient.bloodGroup,
              address: patient.address,
              allergies: patient.allergies,
              chronicConditions: patient.chronicConditions,
              emergencyContact: patient.emergencyContact
            },
            existsInOtherClinic: true,
            message: 'Patient exists in another clinic - details auto-populated'
          });
        }
        
        // Patient exists and is active in current clinic
        // Get recent visits with more details
        const recentVisits = await Visit.find({ 
          patient: patient._id 
        })
        .populate('doctor', 'name')
        .sort({ visitDate: -1 })
        .limit(5);
        
        return res.json({ 
          found: true, 
          patient,
          recentVisits 
        });
      }
    } else if (q) {
      // Search by phone or name
      const patients = await Patient.searchPatients(q, clinicId);
      return res.json({ 
        found: patients.length > 0, 
        patients 
      });
    }
    
    res.json({ found: false });
  } catch (error) {
    console.error('Patient search error:', error);
    res.status(500).json({ 
      error: 'Failed to search patients', 
      message: error.message 
    });
  }
});

// ========== CREATE NEW PATIENT ==========
router.post('/', patientValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    const phoneNumber = req.body.phone.replace(/\D/g, '').slice(-10);
    
    // Check if patient already exists globally (any organization)
    let patient = await Patient.findOne({ phone: phoneNumber });
    
    if (patient) {
      // Patient exists - check if already associated with current clinic
      const isAlreadyInClinic = patient.isActiveInClinic(clinicId);
      
      if (isAlreadyInClinic) {
        return res.status(409).json({ 
          error: 'Patient with this phone number already exists in this clinic',
          patient: patient,
          isExisting: true
        });
      }
      
      // Patient exists but not in this clinic - add to this clinic
      console.log(`📋 Adding existing patient ${patient.name} to clinic ${clinicId}`);
      
      const consentData = {
        sms: req.body.consentSMS || false,
        whatsapp: req.body.consentWhatsapp || false,
        email: req.body.consentEmail || false
      };
      
      // Add patient to new clinic with updated consent
      await patient.addToClinic(clinicId, req.user._id, consentData);
      
      // Update patient basic info if provided (optional updates)
      if (req.body.name && req.body.name !== patient.name) patient.name = req.body.name;
      if (req.body.age && req.body.age !== patient.age) patient.age = req.body.age;
      if (req.body.gender && req.body.gender !== patient.gender) patient.gender = req.body.gender;
      if (req.body.email && req.body.email !== patient.email) patient.email = req.body.email;
      if (req.body.bloodGroup && req.body.bloodGroup !== patient.bloodGroup) patient.bloodGroup = req.body.bloodGroup;
      
      await patient.save();
      
      // Send notifications if consent given
      try {
        await sendPatientRegistrationNotifications(patient, clinicId, req.user);
      } catch (notificationError) {
        console.error('❌ Failed to send registration notifications:', notificationError);
      }
      
      return res.status(200).json({
        message: 'Patient added to clinic successfully',
        patient: patient,
        isExisting: true,
        addedToClinic: true
      });
    }
    
    // Create new patient
    patient = new Patient({
      ...req.body,
      phone: phoneNumber,
      clinic: clinicId,
      registeredBy: req.user._id,
      consent: {
        sms: req.body.consentSMS || false,
        whatsapp: req.body.consentWhatsapp || false,
        email: req.body.consentEmail || false,
        consentDate: new Date()
      },
      clinics: [{
        clinicId: clinicId,
        registeredBy: req.user._id,
        consent: {
          sms: req.body.consentSMS || false,
          whatsapp: req.body.consentWhatsapp || false,
          email: req.body.consentEmail || false,
          consentDate: new Date()
        }
      }]
    });
    
    await patient.save();
    
    console.log(`✅ Created new patient ${patient.name} for clinic ${clinicId}`);
    
    // Send notifications if consent given
    try {
      await sendPatientRegistrationNotifications(patient, clinicId, req.user);
    } catch (notificationError) {
      console.error('❌ Failed to send registration notifications:', notificationError);
    }
    
    res.status(201).json({
      message: 'Patient registered successfully',
      patient
    });
  } catch (error) {
    console.error('Patient creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create patient', 
      message: error.message 
    });
  }
});

// ========== UPDATE PATIENT ==========
router.put('/:id', 
  param('id').isMongoId(),
  patientValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }
      
      const patient = await Patient.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true, runValidators: true }
      );
      
      if (!patient) {
        return res.status(404).json({ 
          error: 'Patient not found' 
        });
      }
      
      res.json({
        message: 'Patient updated successfully',
        patient
      });
    } catch (error) {
      console.error('Patient update error:', error);
      res.status(500).json({ 
        error: 'Failed to update patient', 
        message: error.message 
      });
    }
  }
);

// ========== GET PATIENT DETAILS WITH HISTORY ==========
router.get('/:id', 
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const patient = await Patient.findById(req.params.id);
      
      if (!patient) {
        return res.status(404).json({ 
          error: 'Patient not found' 
        });
      }
      
      // Get all visits
      const visits = await Visit.find({ patient: patient._id })
        .populate('doctor', 'name professionalInfo.specializations.primary')
        .populate('documents')
        .sort({ visitDate: -1 });
      
      // Get all documents
      const documents = await Document.findByPatient(patient._id);
      
      // Calculate statistics
      const stats = {
        totalVisits: visits.length,
        lastVisitDate: visits[0]?.visitDate,
        totalSpent: visits.reduce((sum, visit) => sum + (visit.fees?.total || 0), 0),
        pendingPayments: visits.filter(v => v.paymentStatus === 'pending').length
      };
      
      res.json({
        patient,
        visits,
        documents,
        stats
      });
    } catch (error) {
      console.error('Patient details error:', error);
      res.status(500).json({ 
        error: 'Failed to get patient details', 
        message: error.message 
      });
    }
  }
);

// ========== CREATE NEW VISIT ==========
router.post('/:patientId/visits', 
  param('patientId').isMongoId(),
  visitValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }
      
      const patient = await Patient.findById(req.params.patientId);
      if (!patient) {
        return res.status(404).json({ 
          error: 'Patient not found' 
        });
      }
      
      const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
      
      // Generate token number
      const tokenNumber = await Visit.getNextToken(clinicId);
      
      // Create visit
      const visit = new Visit({
        patient: patient._id,
        doctor: req.body.doctorId,
        clinic: clinicId,
        tokenNumber,
        chiefComplaints: req.body.symptoms,
        visitType: req.body.visitType || 'consultation',
        fees: {
          consultationFee: req.body.consultationFee,
          total: req.body.consultationFee
        },
        createdBy: req.user._id
      });
      
      await visit.save();
      
      // Update patient
      await patient.addVisit(visit._id);
      
      // Populate doctor details for response
      await visit.populate('doctor', 'name professionalInfo.specializations.primary');
      await visit.populate('patient', 'name phone age gender');
      
      // Send visit confirmation notifications (ALWAYS send regardless of consent)
      try {
        await sendVisitConfirmationNotifications(visit, patient, req.user);
      } catch (notificationError) {
        console.error('❌ Failed to send visit notifications:', notificationError);
        // Don't fail the visit creation if notifications fail
      }
      
      res.status(201).json({
        message: 'Visit created successfully',
        visit,
        tokenNumber: visit.displayToken
      });
    } catch (error) {
      console.error('Visit creation error:', error);
      res.status(500).json({ 
        error: 'Failed to create visit', 
        message: error.message 
      });
    }
  }
);

// ========== UPDATE PATIENT CONSENT ==========
router.put('/:id/consent', 
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const patient = await Patient.findById(req.params.id);
      
      if (!patient) {
        return res.status(404).json({ 
          error: 'Patient not found' 
        });
      }
      
      await patient.updateConsent(req.body);
      
      res.json({
        message: 'Consent updated successfully',
        consent: patient.consent
      });
    } catch (error) {
      console.error('Consent update error:', error);
      res.status(500).json({ 
        error: 'Failed to update consent', 
        message: error.message 
      });
    }
  }
);

// ========== GET TODAY'S PATIENTS ==========
router.get('/clinic/today', async (req, res) => {
  try {
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    
    // Get today's visits
    const todayVisits = await Visit.getTodayQueue(clinicId, req.query.doctorId)
      .populate('patient', 'name phone age gender lastVisitDate');
    
    // Group by queue status
    const queue = {
      waiting: todayVisits.filter(v => v.queueStatus === 'waiting'),
      withDoctor: todayVisits.filter(v => v.queueStatus === 'with_doctor'),
      completed: todayVisits.filter(v => v.queueStatus === 'completed'),
      total: todayVisits.length
    };
    
    res.json({
      date: new Date(),
      queue,
      visits: todayVisits
    });
  } catch (error) {
    console.error('Today patients error:', error);
    res.status(500).json({ 
      error: 'Failed to get today\'s patients', 
      message: error.message 
    });
  }
});

// ========== BULK IMPORT PATIENTS ==========
router.post('/import', async (req, res) => {
  try {
    const { patients } = req.body;
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    
    if (!Array.isArray(patients) || patients.length === 0) {
      return res.status(400).json({ 
        error: 'No patients data provided' 
      });
    }
    
    const results = {
      imported: 0,
      skipped: 0,
      errors: []
    };
    
    for (const patientData of patients) {
      try {
        // Check if patient exists
        const phone = patientData.phone?.replace(/\D/g, '').slice(-10);
        if (!phone || phone.length !== 10) {
          results.errors.push({
            row: patientData,
            error: 'Invalid phone number'
          });
          results.skipped++;
          continue;
        }
        
        const existing = await Patient.findOne({ phone, clinic: clinicId });
        if (existing) {
          results.skipped++;
          continue;
        }
        
        // Create patient
        const patient = new Patient({
          ...patientData,
          phone,
          clinic: clinicId,
          registeredBy: req.user._id
        });
        
        await patient.save();
        results.imported++;
      } catch (error) {
        results.errors.push({
          row: patientData,
          error: error.message
        });
      }
    }
    
    res.json({
      message: 'Import completed',
      results
    });
  } catch (error) {
    console.error('Patient import error:', error);
    res.status(500).json({ 
      error: 'Failed to import patients', 
      message: error.message 
    });
  }
});

module.exports = router;
