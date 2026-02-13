const express = require('express');
const mongoose = require('mongoose');
const { body, param, validationResult } = require('express-validator');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const { authenticateToken } = require('../middleware/auth');
const smsService = require('../services/smsService');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// ========== MARK CURRENT PATIENT AS COMPLETED ==========
router.put('/current/complete', async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { fees, diagnosis, notes, prescriptions, followUp } = req.body;

    // Find the current patient in queue
    const currentVisit = await Visit.findOne({
      doctorId,
      queueStatus: 'current'
    }).populate('patientId', 'name phone email');

    if (!currentVisit) {
      return res.status(404).json({
        error: 'No current patient in queue',
        message: 'There is no patient currently being consulted'
      });
    }

    // Update visit with completion details
    currentVisit.queueStatus = 'completed';
    currentVisit.completedAt = new Date();
    currentVisit.consultationDuration = currentVisit.startTime ? 
      Math.round((new Date() - currentVisit.startTime) / 1000 / 60) : 15; // default 15 minutes

    if (fees && fees.total) {
      currentVisit.fees = {
        consultationFee: fees.consultationFee || fees.total,
        additionalCharges: fees.additionalCharges || 0,
        discount: fees.discount || 0,
        total: fees.total
      };
      currentVisit.paymentStatus = 'pending';
    }

    if (diagnosis) {
      currentVisit.doctorNotes = currentVisit.doctorNotes || {};
      currentVisit.doctorNotes.diagnosis = diagnosis;
    }

    if (notes) {
      currentVisit.doctorNotes = currentVisit.doctorNotes || {};
      currentVisit.doctorNotes.notes = notes;
    }

    if (prescriptions && Array.isArray(prescriptions)) {
      currentVisit.prescription = currentVisit.prescription || {};
      currentVisit.prescription.medicines = prescriptions;
    }

    if (followUp) {
      currentVisit.followUp = followUp;
    }

    await currentVisit.save();

    // Move next patient to current if available
    const nextVisit = await Visit.findOne({
      doctorId,
      queueStatus: 'waiting'
    }).sort({ tokenNumber: 1 });

    if (nextVisit) {
      nextVisit.queueStatus = 'current';
      nextVisit.startTime = new Date();
      await nextVisit.save();
    }

    res.json({
      success: true,
      message: 'Patient consultation completed successfully',
      completedVisit: {
        ...currentVisit.toObject(),
        patient: currentVisit.patientId
      },
      nextPatient: nextVisit ? {
        ...nextVisit.toObject(),
        patient: nextVisit.patientId
      } : null
    });

  } catch (error) {
    console.error('Complete current patient error:', error);
    res.status(500).json({
      error: 'Failed to complete patient consultation',
      message: error.message
    });
  }
});

// ========== GET ALL VISITS (for appointments page) ==========
router.get('/', async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { page = 1, limit = 10, status, startDate, endDate } = req.query;
    
    // Build query - fix field reference
    let query = { doctor: doctorId }; // Fixed: use 'doctor' instead of 'doctorId'
    
    // Add status filter if provided
    if (status) {
      const statusArray = status.split(',');
      query.queueStatus = { $in: statusArray };
    }
    
    // Add date filters
    if (startDate || endDate) {
      query.visitDate = {};
      if (startDate) query.visitDate.$gte = new Date(startDate);
      if (endDate) query.visitDate.$lte = new Date(endDate);
    }
    
    // Execute query with pagination - fix populate reference
    const visits = await Visit.find(query)
      .populate('patient', 'name phone email age gender') // Fixed: use 'patient' instead of 'patientId'
      .sort({ visitDate: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Visit.countDocuments(query);
    
    res.json({
      visits: visits.map(visit => ({
        ...visit.toObject(),
        patient: visit.patient // Fixed: use visit.patient directly
      })),
      pagination: {
        current: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error('Get visits error:', error);
    res.status(500).json({
      error: 'Failed to fetch visits',
      message: error.message
    });
  }
});

// ========== GET TODAY'S QUEUE ==========
router.get('/queue/today', async (req, res) => {
  try {
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    
    // Properly handle doctorId parameter
    let doctorId = req.query.doctorId;
    
    // If doctorId is "undefined" string or empty, set to null
    if (!doctorId || doctorId === 'undefined' || doctorId === 'null') {
      doctorId = null;
    }
    
    // If no specific doctor and user is doctor, use their ID
    if (!doctorId && req.user.role === 'doctor') {
      doctorId = req.user._id;
    }
    
    console.log('🔍 Queue request - clinicId:', clinicId, 'doctorId:', doctorId, 'userRole:', req.user.role);
    
    const queue = await Visit.getTodayQueue(clinicId, doctorId);
    
    // Group by status
    const grouped = {
      current: queue.find(v => v.queueStatus === 'with_doctor'),
      waiting: queue.filter(v => v.queueStatus === 'waiting'),
      completed: queue.filter(v => v.queueStatus === 'completed'),
      stats: {
        total: queue.length,
        waiting: queue.filter(v => v.queueStatus === 'waiting').length,
        completed: queue.filter(v => v.queueStatus === 'completed').length,
        avgWaitTime: 0,
        avgConsultationTime: 0
      }
    };
    
    // Calculate average times
    const completedVisits = queue.filter(v => v.queueStatus === 'completed' && v.waitingTime);
    if (completedVisits.length > 0) {
      grouped.stats.avgWaitTime = Math.round(
        completedVisits.reduce((sum, v) => sum + v.waitingTime, 0) / completedVisits.length
      );
      
      const withDuration = completedVisits.filter(v => v.consultationDuration);
      if (withDuration.length > 0) {
        grouped.stats.avgConsultationTime = Math.round(
          withDuration.reduce((sum, v) => sum + v.consultationDuration, 0) / withDuration.length
        );
      }
    }
    
    res.json(grouped);
  } catch (error) {
    console.error('Queue fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch queue', 
      message: error.message 
    });
  }
});

// ========== GET VISIT DETAILS ==========
router.get('/:id', 
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const visit = await Visit.findById(req.params.id)
        .populate('patient')
        .populate('doctor', 'name professionalInfo.specializations.primary')
        .populate('documents')
        .populate('createdBy', 'name');
      
      if (!visit) {
        return res.status(404).json({ 
          error: 'Visit not found' 
        });
      }
      
      // Get previous visits of the patient
      const previousVisits = await Visit.find({
        patient: visit.patient._id,
        _id: { $ne: visit._id },
        visitDate: { $lt: visit.visitDate }
      })
      .sort({ visitDate: -1 })
      .limit(5)
      .populate('doctor', 'name');
      
      res.json({
        visit,
        previousVisits
      });
    } catch (error) {
      console.error('Visit details error:', error);
      res.status(500).json({ 
        error: 'Failed to get visit details', 
        message: error.message 
      });
    }
  }
);

// ========== UPDATE VISIT STATUS ==========
router.put('/:id/status', 
  param('id').isMongoId(),
  body('status').isIn(['waiting', 'with_doctor', 'completed', 'cancelled', 'no_show']),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }
      
      const visit = await Visit.findById(req.params.id)
        .populate('patient', 'name phone consent');
      
      if (!visit) {
        return res.status(404).json({ 
          error: 'Visit not found' 
        });
      }
      
      const previousStatus = visit.queueStatus;
      
      // Update status based on action
      switch (req.body.status) {
        case 'with_doctor':
          await visit.startConsultation();
          break;
        case 'completed':
          await visit.completeConsultation();
          // Send completion SMS if consent given
          if (visit.patient.consent.sms && visit.patient.phone) {
            await smsService.sendVisitComplete(visit);
          }
          break;
        case 'cancelled':
          visit.queueStatus = 'cancelled';
          visit.isCancelled = true;
          visit.cancellationReason = req.body.reason;
          await visit.save();
          break;
        default:
          visit.queueStatus = req.body.status;
          await visit.save();
      }
      
      // Log the status change
      visit.modifiedBy.push({
        user: req.user._id,
        timestamp: new Date(),
        action: `Status changed from ${previousStatus} to ${req.body.status}`
      });
      await visit.save();
      
      res.json({
        message: 'Visit status updated successfully',
        visit
      });
    } catch (error) {
      console.error('Visit status update error:', error);
      res.status(500).json({ 
        error: 'Failed to update visit status', 
        message: error.message 
      });
    }
  }
);

// ========== UPDATE VISIT DETAILS ==========
router.put('/:id', 
  authenticateToken,
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const visit = await Visit.findById(req.params.id);
      
      if (!visit) {
        return res.status(404).json({ 
          error: 'Visit not found' 
        });
      }
      
      // Update allowed fields with proper type conversion
      const updateData = req.body;
      
      // Handle simple fields
      const simpleFields = ['chiefComplaints', 'symptoms', 'vitalSigns', 'fees', 'followUp', 'referral'];
      simpleFields.forEach(field => {
        if (updateData[field] !== undefined) {
          visit[field] = updateData[field];
        }
      });

      // Handle prescription with type conversion
      if (updateData.prescription) {
        if (typeof updateData.prescription === 'string') {
          visit.prescription = {
            ...visit.prescription,
            medicines: [{
              name: updateData.prescription,
              dosage: '',
              frequency: '',
              duration: '',
              instructions: ''
            }],
            prescribedBy: req.user._id,
            prescribedAt: new Date()
          };
        } else {
          visit.prescription = {
            ...visit.prescription,
            ...updateData.prescription,
            prescribedBy: req.user._id,
            prescribedAt: new Date()
          };
        }
      }

      // Handle doctor notes with type conversion
      if (updateData.doctorNotes || updateData.notes) {
        const notes = updateData.doctorNotes || updateData.notes;
        
        if (typeof notes === 'string') {
          if (!visit.doctorNotes) {
            visit.doctorNotes = {};
          }
          
          const timestamp = new Date().toLocaleString('en-IN');
          const newNote = `[${timestamp}]\n${notes}`;
          
          visit.doctorNotes.examination = visit.doctorNotes.examination ? 
            `${visit.doctorNotes.examination}\n\n${newNote}` : 
            newNote;
        } else {
          visit.doctorNotes = {
            ...visit.doctorNotes,
            ...notes
          };
        }
      }
      
      // Log modification
      visit.modifiedBy.push({
        user: req.user._id,
        timestamp: new Date(),
        action: 'Visit details updated'
      });
      
      await visit.save();
      
      res.json({
        message: 'Visit updated successfully',
        visit
      });
    } catch (error) {
      console.error('Visit update error:', error);
      res.status(500).json({ 
        error: 'Failed to update visit', 
        message: error.message 
      });
    }
  }
);

// ========== UPDATE PAYMENT STATUS ==========
router.put('/:id/payment', 
  param('id').isMongoId(),
  body('paymentStatus').isIn(['pending', 'partial', 'paid', 'refunded']),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }
      
      const visit = await Visit.findById(req.params.id);
      
      if (!visit) {
        return res.status(404).json({ 
          error: 'Visit not found' 
        });
      }
      
      await visit.updatePaymentStatus(req.body.paymentStatus, {
        transactionId: req.body.transactionId,
        paidAmount: req.body.paidAmount,
        paidAt: new Date(),
        receivedBy: req.user._id,
        paymentMethod: req.body.paymentMethod
      });
      
      res.json({
        message: 'Payment status updated successfully',
        visit
      });
    } catch (error) {
      console.error('Payment update error:', error);
      res.status(500).json({ 
        error: 'Failed to update payment status', 
        message: error.message 
      });
    }
  }
);

// ========== GET NEXT PATIENT IN QUEUE ==========
router.get('/queue/next', async (req, res) => {
  try {
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    const doctorId = req.user.role === 'doctor' ? req.user._id : req.query.doctorId;
    
    if (!doctorId) {
      return res.status(400).json({ 
        error: 'Doctor ID required' 
      });
    }
    
    // Check if doctor has current patient
    const currentPatient = await Visit.findOne({
      clinic: clinicId,
      doctor: doctorId,
      queueStatus: 'with_doctor',
      visitDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    }).populate('patient', 'name phone age gender');
    
    if (currentPatient) {
      return res.json({
        hasCurrentPatient: true,
        currentPatient,
        message: 'Doctor already has a patient'
      });
    }
    
    // Get next waiting patient
    const nextPatient = await Visit.findOne({
      clinic: clinicId,
      doctor: doctorId,
      queueStatus: 'waiting',
      visitDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    })
    .sort({ tokenNumber: 1 })
    .populate('patient', 'name phone age gender');
    
    if (!nextPatient) {
      return res.json({
        hasNextPatient: false,
        message: 'No patients in queue'
      });
    }
    
    res.json({
      hasNextPatient: true,
      nextPatient
    });
  } catch (error) {
    console.error('Next patient error:', error);
    res.status(500).json({ 
      error: 'Failed to get next patient', 
      message: error.message 
    });
  }
});

// ========== CALL NEXT PATIENT ==========
router.post('/queue/call-next', async (req, res) => {
  try {
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    const doctorId = req.user.role === 'doctor' ? req.user._id : req.body.doctorId;
    
    if (!doctorId) {
      return res.status(400).json({ 
        error: 'Doctor ID required' 
      });
    }
    
    // Complete current patient if any
    const currentPatient = await Visit.findOne({
      clinic: clinicId,
      doctor: doctorId,
      queueStatus: 'with_doctor',
      visitDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    });
    
    if (currentPatient && !currentPatient.consultationEndTime) {
      await currentPatient.completeConsultation();
    }
    
    // Get next patient
    const nextPatient = await Visit.findOne({
      clinic: clinicId,
      doctor: doctorId,
      queueStatus: 'waiting',
      visitDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    })
    .sort({ tokenNumber: 1 })
    .populate('patient', 'name phone age gender');
    
    if (!nextPatient) {
      return res.json({
        called: false,
        message: 'No patients in queue'
      });
    }
    
    // Start consultation for next patient
    await nextPatient.startConsultation();
    
    res.json({
      called: true,
      patient: nextPatient,
      tokenNumber: nextPatient.displayToken
    });
  } catch (error) {
    console.error('Call next patient error:', error);
    res.status(500).json({ 
      error: 'Failed to call next patient', 
      message: error.message 
    });
  }
});

// ========== GET VISIT STATISTICS ==========
router.get('/stats/:period', async (req, res) => {
  try {
    const clinicId = req.user.organizationInfo?.organizationId || req.user._id;
    const { period } = req.params; // today, week, month
    
    let startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    
    switch (period) {
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'today':
      default:
        // Already set to today
    }
    
    const stats = await Visit.aggregate([
      {
        $match: {
          clinic: mongoose.Types.ObjectId(clinicId),
          visitDate: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalVisits: { $sum: 1 },
          completedVisits: {
            $sum: { $cond: [{ $eq: ['$queueStatus', 'completed'] }, 1, 0] }
          },
          totalRevenue: { $sum: '$fees.total' },
          paidRevenue: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$fees.total', 0] }
          },
          avgWaitTime: { $avg: '$waitingTime' },
          avgConsultationTime: { $avg: '$consultationDuration' }
        }
      }
    ]);
    
    res.json(stats[0] || {
      totalVisits: 0,
      completedVisits: 0,
      totalRevenue: 0,
      paidRevenue: 0,
      avgWaitTime: 0,
      avgConsultationTime: 0
    });
  } catch (error) {
    console.error('Visit stats error:', error);
    res.status(500).json({ 
      error: 'Failed to get visit statistics', 
      message: error.message 
    });
  }
});

// PUT /api/v1/visits/:id/payment - Update payment status
router.put('/:id/payment', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, paymentMethod, notes } = req.body;

    // Validate payment status
    const validStatuses = ['pending', 'partial', 'paid', 'refunded'];
    if (!validStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        error: 'Invalid payment status',
        validStatuses
      });
    }

    const visit = await Visit.findById(id);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    // Update payment information
    visit.paymentStatus = paymentStatus;
    if (paymentMethod) {
      visit.paymentMethod = paymentMethod;
    }
    if (paymentStatus === 'paid') {
      visit.paymentDate = new Date();
    }

    // Add payment note if provided
    if (notes) {
      visit.paymentNotes = notes;
    }

    await visit.save();

    console.log(`💰 Payment status updated for visit ${id}: ${paymentStatus}`);

    res.json({
      message: 'Payment status updated successfully',
      visit: {
        _id: visit._id,
        paymentStatus: visit.paymentStatus,
        paymentMethod: visit.paymentMethod,
        paymentDate: visit.paymentDate,
        fees: visit.fees
      }
    });

  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({
      error: 'Failed to update payment status',
      message: error.message
    });
  }
});



// POST /api/v1/visits/:id/follow-up - Schedule follow-up appointment
router.post('/:id/follow-up', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { followUpDate } = req.body;

    if (!followUpDate) {
      return res.status(400).json({
        error: 'Follow-up date is required'
      });
    }

    const visit = await Visit.findById(id).populate('patient doctor');
    
    if (!visit) {
      return res.status(404).json({
        error: 'Visit not found'
      });
    }

    // Update visit with follow-up info
    visit.followUp = {
      required: true,
      suggestedDate: new Date(followUpDate),
      reason: 'Follow-up consultation',
      isScheduled: false
    };
    
    // Add to visit notes properly (doctorNotes is an object)
    if (!visit.doctorNotes) {
      visit.doctorNotes = {};
    }
    if (!visit.doctorNotes.followUpInstructions) {
      visit.doctorNotes.followUpInstructions = '';
    }
    visit.doctorNotes.followUpInstructions += `\nFollow-up scheduled for: ${new Date(followUpDate).toLocaleDateString('en-IN')}`;

    await visit.save();

    console.log(`📅 Follow-up scheduled for visit ${id}: ${followUpDate}`);

    res.json({
      message: 'Follow-up scheduled successfully',
      visit: {
        _id: visit._id,
        followUp: visit.followUp,
        doctorNotes: visit.doctorNotes
      }
    });

  } catch (error) {
    console.error('Schedule follow-up error:', error);
    res.status(500).json({
      error: 'Failed to schedule follow-up',
      message: error.message
    });
  }
});

// PUT /api/v1/visits/:id/prescription - Update prescription
router.put('/:id/prescription', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { prescription } = req.body;

    const visit = await Visit.findById(id);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    // Update prescription
    visit.prescription = prescription;
    await visit.save();

    console.log(`💊 Prescription updated for visit ${id}`);

    res.json({
      message: 'Prescription updated successfully',
      prescription: visit.prescription
    });

  } catch (error) {
    console.error('Update prescription error:', error);
    res.status(500).json({
      error: 'Failed to update prescription',
      message: error.message
    });
  }
});

// PUT /api/v1/visits/:id/vitals - Update vital signs
router.put('/:id/vitals', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { vitals } = req.body;

    const visit = await Visit.findById(id);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    // Update vitals
    visit.vitalSigns = vitals;
    await visit.save();

    console.log(`🩺 Vitals updated for visit ${id}`);

    res.json({
      message: 'Vitals updated successfully',
      vitals: visit.vitalSigns
    });

  } catch (error) {
    console.error('Update vitals error:', error);
    res.status(500).json({
      error: 'Failed to update vitals',
      message: error.message
    });
  }
});

// PUT /api/v1/visits/:id/notes - Update doctor notes
router.put('/:id/notes', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const visit = await Visit.findById(id);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    // Update doctor notes
    if (!visit.doctorNotes) {
      visit.doctorNotes = {};
    }
    visit.doctorNotes = { ...visit.doctorNotes, ...notes };
    await visit.save();

    console.log(`📝 Notes updated for visit ${id}`);

    res.json({
      message: 'Notes updated successfully',
      doctorNotes: visit.doctorNotes
    });

  } catch (error) {
    console.error('Update notes error:', error);
    res.status(500).json({
      error: 'Failed to update notes',
      message: error.message
    });
  }
});

module.exports = router;
