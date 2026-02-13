const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const BookingSession = require('../models/BookingSession');
const BasicAIAnalysis = require('../models/BasicAIAnalysis');
const User = require('../models/User');
const emailService = require('../services/emailService');
const twilioService = require('../services/twilioService');
const { 
  authenticateToken, 
  requireDoctor,
  authorizeOwnerOrRoles,
  requireVerification
} = require('../middleware/auth');

const router = express.Router();

// ============= PUBLIC BOOKING ROUTES (No Auth Required) =============

// POST /api/v1/appointments/booking/session - Create booking session
router.post('/booking/session', async (req, res) => {
  try {
    const session = new BookingSession({
      status: 'started',
      currentStep: 1,
      sessionTracking: {
        source: req.body.source || 'web',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        device: {
          type: req.body.deviceType || 'unknown'
        }
      },
      timingInfo: {
        sessionStarted: new Date(),
        stepTimings: [{
          step: 1,
          startedAt: new Date()
        }]
      }
    });

    await session.save();

    res.status(201).json({
      sessionId: session.sessionId,
      currentStep: session.currentStep,
      expiresAt: session.expiresAt
    });

  } catch (error) {
    console.error('Create booking session error:', error);
    res.status(500).json({
      error: 'Failed to create booking session',
      message: error.message
    });
  }
});

// PUT /api/v1/appointments/booking/session/:sessionId - Update booking session
router.put('/booking/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { currentStep, data } = req.body;

    const session = await BookingSession.findOne({ 
      sessionId: sessionId.toUpperCase(),
      status: { $in: ['started', 'in_progress'] },
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(404).json({
        error: 'Session not found or expired'
      });
    }

    // Update session data
    if (data) {
      Object.assign(session.sessionData, data);
    }

    // Update step if provided
    if (currentStep) {
      await session.moveToStep(currentStep);
    }

    session.status = 'in_progress';
    await session.save();

    res.json({
      sessionId: session.sessionId,
      currentStep: session.currentStep,
      data: session.sessionData
    });

  } catch (error) {
    console.error('Update booking session error:', error);
    res.status(500).json({
      error: 'Failed to update booking session',
      message: error.message
    });
  }
});

// POST /api/v1/appointments/search-doctors - Search available doctors
router.post('/search-doctors', async (req, res) => {
  try {
    const { specialty, city, available, date } = req.body;

    const query = {
      role: 'doctor',
      isActive: true,
      verified: true
    };

    if (specialty) {
      query['professionalInfo.specializations.primary'] = new RegExp(specialty, 'i');
    }

    if (city) {
      query['practiceInfo.address.city'] = new RegExp(city, 'i');
    }

    const doctors = await User.find(query)
      .select('-password -refreshTokens -verificationCode')
      .populate('organizationInfo.organizationId', 'name type')
      .sort({ 'analytics.averageRating': -1, 'analytics.totalReviews': -1 })
      .limit(50);

    // Filter by availability if requested
    let availableDoctors = doctors;
    if (available && date) {
      // Check availability for each doctor
      availableDoctors = [];
      for (const doctor of doctors) {
        const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date(date).getDay()];
        if (doctor.practiceInfo?.workingHours?.[dayOfWeek]?.isWorking) {
          availableDoctors.push(doctor);
        }
      }
    }

    res.json({
      doctors: availableDoctors,
      total: availableDoctors.length
    });

  } catch (error) {
    console.error('Search doctors error:', error);
    res.status(500).json({
      error: 'Failed to search doctors',
      message: error.message
    });
  }
});

// GET /api/v1/appointments/doctor/:doctorId/availability - Get doctor availability
router.get('/doctor/:doctorId/availability', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    let doctor = null;
    
    // Try to find doctor in database, but handle ObjectId casting errors for demo doctors
    if (!doctorId.startsWith('demo-doctor-')) {
      try {
        doctor = await User.findById(doctorId);
      } catch (error) {
        console.log('❌ Error finding doctor in database:', error.message);
      }
    }
    
    // If doctor not found in database, check if it's a demo doctor
    if (!doctor && doctorId.startsWith('demo-doctor-')) {
      console.log('🔄 Demo doctor availability request for:', doctorId);
      
      // Create demo doctor data with working hours
      doctor = {
        _id: doctorId,
        name: `Dr. Demo ${doctorId.split('-')[2]}`,
        role: 'doctor',
        practiceInfo: {
          appointmentSettings: {
            slotDuration: 30,
            bufferTime: 5
          },
          workingHours: {
            monday: { isWorking: true, start: '09:00', end: '17:00' },
            tuesday: { isWorking: true, start: '09:00', end: '17:00' },
            wednesday: { isWorking: true, start: '09:00', end: '17:00' },
            thursday: { isWorking: true, start: '09:00', end: '17:00' },
            friday: { isWorking: true, start: '09:00', end: '17:00' },
            saturday: { isWorking: true, start: '10:00', end: '14:00' },
            sunday: { isWorking: false }
          }
        }
      };
    }
    
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        error: 'Doctor not found'
      });
    }

    const requestedDate = new Date(date || new Date());
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][requestedDate.getDay()];
    const workingHours = doctor.practiceInfo?.workingHours?.[dayOfWeek];

    if (!workingHours || !workingHours.isWorking) {
      return res.json({
        available: false,
        slots: []
      });
    }

    // Get existing appointments for the day
    const startOfDay = new Date(requestedDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(requestedDate);
    endOfDay.setHours(23, 59, 59, 999);

    // For demo doctors, simulate some existing appointments to make it realistic
    let existingAppointments = [];
    
    if (doctorId.startsWith('demo-doctor-')) {
      // Create some demo appointments to make slots more realistic
      const now = new Date();
      if (requestedDate.toDateString() === now.toDateString()) {
        // For today, block some past slots and a few future ones
        existingAppointments = [
          {
            appointmentDetails: {
              date: requestedDate,
              timeSlot: { start: '10:00', end: '10:30' },
              duration: 30
            }
          },
          {
            appointmentDetails: {
              date: requestedDate,
              timeSlot: { start: '14:00', end: '14:30' },
              duration: 30
            }
          }
        ];
      }
    } else {
      // For real doctors, query the database
      existingAppointments = await Appointment.find({
        doctorId, 
        'appointmentDetails.date': {
          $gte: startOfDay,
          $lte: endOfDay
        },
        status: { $nin: ['cancelled', 'no_show'] }
      });
    }

    // Generate available slots
    const slotDuration = doctor.practiceInfo?.appointmentSettings?.slotDuration || 30;
    const bufferTime = doctor.practiceInfo?.appointmentSettings?.bufferTime || 5;
    const slots = [];

    const [startHour, startMin] = workingHours.start.split(':').map(Number);
    const [endHour, endMin] = workingHours.end.split(':').map(Number);
    
    let currentTime = new Date(requestedDate);
    currentTime.setHours(startHour, startMin, 0, 0);
    
    const endTime = new Date(requestedDate);
    endTime.setHours(endHour, endMin, 0, 0);

    while (currentTime < endTime) {
      const slotStart = new Date(currentTime);
      const slotEnd = new Date(currentTime.getTime() + slotDuration * 60000);
      
      // Check if slot is available
      const isBooked = existingAppointments.some(apt => {
        const aptStart = new Date(apt.appointmentDetails.date);
        const [aptStartHour, aptStartMin] = apt.appointmentDetails.timeSlot.start.split(':').map(Number);
        aptStart.setHours(aptStartHour, aptStartMin, 0, 0);
        
        const aptEnd = new Date(aptStart.getTime() + apt.appointmentDetails.duration * 60000);
        
        return (slotStart < aptEnd && slotEnd > aptStart);
      });

      slots.push({
        start: `${slotStart.getHours().toString().padStart(2, '0')}:${slotStart.getMinutes().toString().padStart(2, '0')}`,
        end: `${slotEnd.getHours().toString().padStart(2, '0')}:${slotEnd.getMinutes().toString().padStart(2, '0')}`,
        available: !isBooked
      });

      currentTime = new Date(slotEnd.getTime() + bufferTime * 60000);
    }

    res.json({
      available: true,
      date: requestedDate,
      workingHours,
      slots
    });

  } catch (error) {
    console.error('Get doctor availability error:', error);
    res.status(500).json({
      error: 'Failed to get doctor availability',
      message: error.message
    });
  }
});

// POST /api/v1/appointments/booking/send-otp - Send OTP for booking
router.post('/booking/send-otp', async (req, res) => {
  try {
    const { sessionId, email, phone } = req.body;

    const session = await BookingSession.findOne({
      sessionId: sessionId.toUpperCase(),
      status: 'in_progress',
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(404).json({
        error: 'Session not found or expired'
      });
    }

    // Generate OTP
    const otp = session.generateOTP();
    await session.save();

    // Send OTP via email
    try {
      await emailService.sendBookingOTP(email, otp, session.sessionData.patientInfo?.firstName);
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
    }

    // TODO: Send OTP via SMS if configured

    res.json({
      message: 'OTP sent successfully',
      expiresIn: 600 // 10 minutes
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      error: 'Failed to send OTP',
      message: error.message
    });
  }
});

// POST /api/v1/appointments/booking/confirm - Confirm booking with OTP
router.post('/booking/confirm', async (req, res) => {
  try {
    const { sessionId, otp, bookingData } = req.body;

    const session = await BookingSession.findOne({
      sessionId: sessionId.toUpperCase(),
      status: 'in_progress',
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(404).json({
        error: 'Session not found or expired'
      });
    }

    // Verify OTP
    const otpResult = session.verifyOTP(otp);
    if (!otpResult.success) {
      await session.save();
      return res.status(400).json({
        error: otpResult.error
      });
    }

    // Create appointment
    const appointment = new Appointment({
      doctorId: bookingData.doctorSelection.selectedDoctorId,
      patientInfo: bookingData.patientInfo,
      appointmentDetails: {
        date: new Date(bookingData.scheduling.preferredDate),
        timeSlot: bookingData.scheduling.selectedSlot,
        duration: bookingData.scheduling.selectedSlot?.duration || 30,
        type: bookingData.scheduling.appointmentType,
        urgency: bookingData.symptoms.severity >= 7 ? 'urgent' : 'routine',
        timeWindow: bookingData.scheduling.timeWindow,
        preferredLanguage: bookingData.patientInfo.preferredLanguage || 'en'
      },
      bookingInfo: {
        source: session.sessionTracking.source,
        sessionId: session.sessionId,
        otpVerified: true,
        ipAddress: session.sessionTracking.ipAddress,
        userAgent: session.sessionTracking.userAgent,
        device: session.sessionTracking.device,
        bookingNotes: bookingData.review.notes
      },
      medicalInfo: {
        symptoms: bookingData.symptoms.description,
        symptomCategories: bookingData.symptoms.categories,
        severity: bookingData.symptoms.severity,
        duration: bookingData.symptoms.duration,
        currentMedications: bookingData.symptoms.currentMedications,
        allergies: bookingData.symptoms.allergies.map(a => ({ allergen: a })),
        chronicConditions: bookingData.symptoms.chronicConditions,
        additionalNotes: bookingData.review.notes
      },
      status: 'confirmed',
      fees: {
        consultationFee: bookingData.doctorSelection.selectedDoctor?.professionalInfo?.consultationFees?.inPerson || 500,
        total: bookingData.doctorSelection.selectedDoctor?.professionalInfo?.consultationFees?.inPerson || 500
      }
    });

    await appointment.save();
    
    // Create AI analysis if symptoms provided
    if (bookingData.symptoms.description) {
      try {
        const aiAnalysis = new BasicAIAnalysis({
          appointmentId: appointment._id,
          doctorId: appointment.doctorId,
          patientIdentifier: bookingData.patientInfo.email,
          inputData: {
            symptoms: bookingData.symptoms.description,
            severity: bookingData.symptoms.severity,
            duration: bookingData.symptoms.duration,
            patientAge: bookingData.patientInfo.age,
            patientGender: bookingData.patientInfo.gender
          },
          status: 'processing'
        });

        await aiAnalysis.save();

        // TODO: Trigger AI analysis processing
      } catch (aiError) {
        console.error('Failed to create AI analysis:', aiError);
      }
    }

    // Complete session
    await session.completeSession(appointment._id);

    // Send confirmation notifications (Email, SMS, WhatsApp)
    const doctor = await User.findById(appointment.doctorId);
    
    try {
      // Send comprehensive notifications using Twilio (ALWAYS SEND regardless of consent)
      console.log(`📬 Sending appointment notifications to ${bookingData.patientInfo.name} (ALWAYS SEND - regardless of consent)`);
      
      // Calculate queue position and estimated wait time for scheduled appointments
      const appointmentDate = new Date(appointment.appointmentDetails.date);
      const isToday = appointmentDate.toDateString() === new Date().toDateString();
      
      let queuePosition = null;
      let estimatedWaitTime = null;
      
      if (isToday) {
        // For today's appointments, calculate queue position
        const todayAppointments = await Appointment.find({
          doctorId: appointment.doctorId,
          'appointmentDetails.date': {
            $gte: new Date().setHours(0, 0, 0, 0),
            $lte: new Date().setHours(23, 59, 59, 999)
          },
          status: { $in: ['confirmed', 'in_progress'] }
        }).sort({ 'appointmentDetails.timeSlot.start': 1 });
        
        queuePosition = todayAppointments.findIndex(apt => apt._id.toString() === appointment._id.toString()) + 1;
        estimatedWaitTime = queuePosition * 15; // 15 minutes per patient
      }

      const notificationResults = await twilioService.sendAppointmentConfirmation({
        patientEmail: bookingData.patientInfo.email,
        patientPhone: bookingData.patientInfo.phone,
        patientName: bookingData.patientInfo.name,
        doctorName: doctor?.name || 'Doctor',
        appointmentDate: new Date(appointment.appointmentDetails.date).toLocaleDateString('en-IN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        appointmentTime: appointment.appointmentDetails.timeSlot.start,
        queueToken: appointment.bookingInfo.bookingId.slice(-6).toUpperCase(),
        clinicName: doctor?.practiceInfo?.clinicName || 'MediIntel Clinic',
        clinicAddress: doctor?.practiceInfo?.address || '',
        appointmentId: appointment._id.toString(),
        queuePosition: queuePosition,
        estimatedWaitTime: estimatedWaitTime,
        forceNotification: true // Force notification regardless of consent
      });

      console.log('📬 Notification results:', notificationResults);

      // Fallback to legacy email service if Twilio fails
      if (notificationResults.every(r => !r.success)) {
        console.log('📧 Falling back to legacy email service...');
        await emailService.sendAppointmentConfirmation(
          appointment,
          bookingData.patientInfo,
          doctor
        );
      }
      
      // Doctor notification (Email only for now)
      await emailService.sendDoctorNotification(
        appointment,
        bookingData.patientInfo,
        doctor
      );
    } catch (notificationError) {
      console.error('❌ Failed to send notifications:', notificationError);
      
      // Fallback to legacy email service
      try {
        await emailService.sendAppointmentConfirmation(
          appointment,
          bookingData.patientInfo,
          doctor
        );
      } catch (fallbackError) {
        console.error('❌ Fallback email also failed:', fallbackError);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointmentId: appointment._id,
      bookingId: appointment.bookingInfo.bookingId,
      appointment: {
        date: appointment.appointmentDetails.date,
        time: appointment.appointmentDetails.timeSlot,
        doctor: {
          name: doctor?.name,
          specialty: doctor?.professionalInfo?.specializations?.primary,
          clinicName: doctor?.practiceInfo?.clinicName
        }
      }
    });

  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(500).json({
      error: 'Failed to confirm booking',
      message: error.message
    });
  }
});

// ============= AUTHENTICATED ROUTES (Doctor/Admin Access) =============

// Apply authentication to all routes below
router.use(authenticateToken);
router.use(requireVerification);

// GET /api/v1/appointments - Get appointments
router.get('/', async (req, res) => {
  try {
    const { 
      status, 
      startDate, 
      endDate,
      urgency,
      page = 1, 
      limit = 20,
      search 
    } = req.query;

    // Build query based on user role
    let query = {};
    
    if (req.user.role === 'doctor') {
      query.doctorId = req.user._id;
    } else if (req.user.role === 'admin') {
      // Admin can see all appointments
    } else if (req.user.organizationInfo?.permissions?.includes('appointment_management')) {
      // Get all doctors in the organization
      const orgDoctors = await User.find({
        'organizationInfo.organizationId': req.user.organizationInfo.organizationId,
        role: 'doctor'
      }).select('_id');
      
      query.doctorId = { $in: orgDoctors.map(d => d._id) };
    } else {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    if (status) {
        query.status = status;
      }

    if (urgency) {
      query['appointmentDetails.urgency'] = urgency;
    }

    if (startDate || endDate) {
      query['appointmentDetails.date'] = {};
      if (startDate) {
        query['appointmentDetails.date'].$gte = new Date(startDate);
      }
      if (endDate) {
        query['appointmentDetails.date'].$lte = new Date(endDate);
      }
    }

    if (search) {
      query.$or = [
        { 'patientInfo.firstName': new RegExp(search, 'i') },
        { 'patientInfo.lastName': new RegExp(search, 'i') },
        { 'patientInfo.email': new RegExp(search, 'i') },
        { 'patientInfo.phone': new RegExp(search, 'i') },
        { 'bookingInfo.bookingId': new RegExp(search, 'i') }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const appointments = await Appointment.find(query)
      .populate('doctorId', 'name email professionalInfo practiceInfo')
      .sort({ 'appointmentDetails.date': -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    res.json({
      appointments,
      pagination: {
        current: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      error: 'Failed to get appointments',
      message: error.message
    });
  }
});

// GET /api/v1/appointments/today - Get today's appointments
router.get('/today', requireDoctor, async (req, res) => {
  try {
    const appointments = await Appointment.findTodaysAppointments(req.user._id);

    res.json({
      appointments,
      total: appointments.length
    });

  } catch (error) {
    console.error('Get today appointments error:', error);
    res.status(500).json({
      error: 'Failed to get today\'s appointments',
      message: error.message
    });
  }
});

// GET /api/v1/appointments/analytics/summary - Get appointment analytics
router.get('/analytics/summary', requireDoctor, async (req, res) => {
  try {
    const { period = 'week' } = req.query;
    
    let startDate = new Date();
    if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === 'year') {
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const appointments = await Appointment.find({
      doctorId: req.user._id,
      'appointmentDetails.date': { $gte: startDate }
    });

    const summary = {
      total: appointments.length,
      completed: appointments.filter(a => a.status === 'completed').length,
      cancelled: appointments.filter(a => a.status === 'cancelled').length,
      noShow: appointments.filter(a => a.status === 'no_show').length,
      revenue: appointments
        .filter(a => a.status === 'completed')
        .reduce((sum, a) => sum + (a.fees?.total || 0), 0),
      averageConsultationTime: appointments
        .filter(a => a.consultation?.actualDuration)
        .reduce((sum, a, _, arr) => sum + a.consultation.actualDuration / arr.length, 0)
    };

    res.json(summary);

  } catch (error) {
    console.error('Get appointment analytics error:', error);
    res.status(500).json({
      error: 'Failed to get appointment analytics',
      message: error.message
    });
  }
});

// GET /api/v1/appointments/:id - Get appointment details (MUST be after specific routes)
router.get('/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctorId', 'name email professionalInfo practiceInfo');

    if (!appointment) {
      return res.status(404).json({
        error: 'Appointment not found'
      });
    }

    // Check access
    if (req.user.role === 'doctor' && appointment.doctorId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    // Check for AI analysis
    const aiAnalysis = await BasicAIAnalysis.findOne({ appointmentId: appointment._id });

    res.json({
      appointment,
      aiAnalysis: aiAnalysis ? {
        available: true,
        urgencyScore: aiAnalysis.urgencyAssessment?.urgencyScore,
        primarySpecialty: aiAnalysis.specialtyRecommendation?.primary?.specialty,
        keySymptoms: aiAnalysis.symptomProcessing?.extractedSymptoms?.slice(0, 5),
        accessed: aiAnalysis.accessInfo?.doctorAccessed
      } : null
    });

  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({
      error: 'Failed to get appointment',
      message: error.message
    });
  }
});

// PUT /api/v1/appointments/:id - Update appointment
router.put('/:id', [
  body('status')
    .optional()
    .isIn(['pending', 'confirmed', 'scheduled', 'in_progress', 'completed', 'cancelled', 'no_show'])
    .withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        error: 'Appointment not found'
      });
    }

    // Check access
    if (req.user.role === 'doctor' && appointment.doctorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    const {
      status,
      consultation,
      prescriptions,
      recommendations,
      followUp
    } = req.body;

    // Update status with history
    if (status && status !== appointment.status) {
      appointment.addStatusHistory(status, req.body.statusReason, req.user._id);
    }

    // Update consultation details
    if (consultation) {
      appointment.consultation = {
        ...appointment.consultation,
        ...consultation,
        actualEndTime: status === 'completed' ? new Date() : appointment.consultation.actualEndTime
      };
    }

    // Update prescriptions
    if (prescriptions) {
      appointment.consultation.prescriptions = prescriptions;
    }

    // Update recommendations
    if (recommendations) {
      appointment.consultation.recommendations = recommendations;
    }

    // Update follow-up
    if (followUp !== undefined) {
      appointment.consultation.followUp = followUp;
    }

    await appointment.save();

    res.json({
      message: 'Appointment updated successfully',
      appointment
    });

  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({
      error: 'Failed to update appointment',
      message: error.message
    });
  }
});

// POST /api/v1/appointments/:id/cancel - Cancel appointment
router.post('/:id/cancel', async (req, res) => {
  try {
    const { reason } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        error: 'Appointment not found'
      });
    }

    // Check access
    if (req.user.role === 'doctor' && appointment.doctorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    if (!appointment.canBeCancelled()) {
      return res.status(400).json({
        error: 'Appointment cannot be cancelled at this time'
      });
    }

    appointment.addStatusHistory('cancelled', reason || 'Cancelled by doctor', req.user._id);
    await appointment.save();

    // Send cancellation notification to patient
    try {
      await emailService.sendAppointmentCancellation(
        appointment,
        appointment.patientInfo,
        req.user
      );
    } catch (emailError) {
      console.error('Failed to send cancellation email:', emailError);
    }

    res.json({
      message: 'Appointment cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      error: 'Failed to cancel appointment',
      message: error.message
    });
  }
});

// POST /api/v1/appointments/:id/reschedule - Reschedule appointment
router.post('/:id/reschedule', [
  body('date').isISO8601().withMessage('Valid date is required'),
  body('timeSlot.start').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid start time is required'),
  body('timeSlot.end').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid end time is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        error: 'Appointment not found'
      });
    }

    // Check access
    if (req.user.role === 'doctor' && appointment.doctorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    if (!appointment.canBeModified()) {
      return res.status(400).json({
        error: 'Appointment cannot be rescheduled at this time'
      });
    }

    const { date, timeSlot, reason } = req.body;

    // Check new slot availability
    const conflictingAppointment = await Appointment.findOne({
      doctorId: appointment.doctorId,
      _id: { $ne: appointment._id },
      'appointmentDetails.date': new Date(date),
      'appointmentDetails.timeSlot.start': timeSlot.start,
      status: { $nin: ['cancelled', 'no_show'] }
    });

    if (conflictingAppointment) {
      return res.status(409).json({
        error: 'Selected time slot is not available'
      });
    }

    // Update appointment
    appointment.appointmentDetails.date = new Date(date);
    appointment.appointmentDetails.timeSlot = timeSlot;
    appointment.addStatusHistory('rescheduled', reason || 'Rescheduled by doctor', req.user._id);
    
    await appointment.save();

    // Send rescheduling notification
    try {
      await emailService.sendAppointmentRescheduled(
        appointment,
        appointment.patientInfo,
        req.user
      );
    } catch (emailError) {
      console.error('Failed to send rescheduling email:', emailError);
    }

    res.json({
      message: 'Appointment rescheduled successfully',
      appointment
    });

  } catch (error) {
    console.error('Reschedule appointment error:', error);
    res.status(500).json({
      error: 'Failed to reschedule appointment',
      message: error.message
    });
  }
});

module.exports = router;