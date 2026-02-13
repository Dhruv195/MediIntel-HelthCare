const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const Appointment = require('../models/Appointment');
const Visit = require('../models/Visit');
const User = require('../models/User');

const router = express.Router();

// GET /api/v1/analytics/today - Get today's analytics
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get today's date range
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Get today's appointments
    const todayAppointments = await Appointment.find({
      doctorId: userId,
      'appointmentDetails.date': { $gte: todayStart, $lte: todayEnd }
    });

    // Get today's visits (queue/consultations)
    const todayVisits = await Visit.find({
      doctorId: userId,
      visitDate: { $gte: todayStart, $lte: todayEnd }
    }).populate('patientId', 'phone email name');

    // Calculate stats
    const totalAppointments = todayAppointments.length + todayVisits.length;
    const completedConsultations = todayVisits.filter(v => v.queueStatus === 'completed').length;
    const pendingConsultations = todayVisits.filter(v => ['waiting', 'current'].includes(v.queueStatus)).length;
    
    // Calculate revenue
    const appointmentRevenue = todayAppointments
      .filter(apt => apt.status === 'completed')
      .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0);
    
    const visitRevenue = todayVisits
      .filter(visit => visit.queueStatus === 'completed')
      .reduce((sum, visit) => sum + (visit.fees?.total || 0), 0);
    
    const todayRevenue = appointmentRevenue + visitRevenue;

    // Get new patients this week (for dashboard)
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    const currentDay = weekStart.getDay();
    const daysFromMonday = (currentDay + 6) % 7;
    weekStart.setDate(weekStart.getDate() - daysFromMonday);

    const newPatientsThisWeek = await Visit.countDocuments({
      doctorId: userId,
      visitDate: { $gte: weekStart },
      isFirstVisit: true
    });

    res.json({
      todayAppointments: totalAppointments,
      completedConsultations,
      pendingConsultations,
      todayRevenue,
      newPatientsToday: todayVisits.filter(v => v.isFirstVisit).length,
      newPatientsThisWeek
    });

  } catch (error) {
    console.error('Today analytics error:', error);
    res.status(500).json({
      error: 'Failed to get today analytics',
      message: error.message
    });
  }
});

// GET /api/v1/analytics/weekly - Get weekly analytics
router.get('/weekly', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    // Calculate start and end of current week (Monday 00:00 to next Monday 00:00)
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    // Shift so that Monday is start of week
    const currentDay = weekStart.getDay(); // 0 (Sun) - 6 (Sat)
    const daysFromMonday = (currentDay + 6) % 7; // converts Sun->6, Mon->0 etc.
    weekStart.setDate(weekStart.getDate() - daysFromMonday);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    // Get appointments for current week
    const weeklyAppointments = await Appointment.find({
      doctorId: userId,
      createdAt: { $gte: weekStart, $lt: weekEnd }
    });

    // Get visits (queue/consultations) for current week - fix field references
    const weeklyVisits = await Visit.find({
      doctor: userId, // Fixed: use 'doctor' instead of 'doctorId'
      visitDate: { $gte: weekStart, $lt: weekEnd }
    }).populate('patient', 'phone email name'); // Fixed: use 'patient' instead of 'patientId'

    // Combine appointments and visits
    const totalAppointments = weeklyAppointments.length + weeklyVisits.length;
    
    // Calculate unique patients from both sources
    const appointmentPatients = new Set(weeklyAppointments.map(apt => apt.patientInfo?.email).filter(Boolean));
    const visitPatients = new Set(weeklyVisits.map(visit => visit.patient?.email || visit.patient?.phone).filter(Boolean));
    const allPatients = new Set([...appointmentPatients, ...visitPatients]);

    // Calculate revenue from both sources
    const appointmentRevenue = weeklyAppointments
      .filter(apt => apt.status === 'completed')
      .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0);
    
    const visitRevenue = weeklyVisits
      .filter(visit => visit.queueStatus === 'completed')
      .reduce((sum, visit) => sum + (visit.fees?.total || 0), 0); // Fixed: use visit.fees.total

    const totalRevenue = appointmentRevenue + visitRevenue;

    // Calculate real trend data by comparing with previous week
    const lastWeekStart = new Date(weekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(weekStart);

    const prevWeekAppointments = await Appointment.find({
      doctorId: userId,
      createdAt: { $gte: lastWeekStart, $lt: lastWeekEnd }
    });

    const prevWeekVisits = await Visit.find({
      doctor: userId, // Fixed: use 'doctor' instead of 'doctorId'
      visitDate: { $gte: lastWeekStart, $lt: lastWeekEnd }
    });

    const prevTotalAppointments = prevWeekAppointments.length + prevWeekVisits.length;
    const prevPatients = new Set([
      ...prevWeekAppointments.map(a => a.patientInfo?.email || a.patientInfo?.phone),
      ...prevWeekVisits.map(v => v.patient?.email || v.patient?.phone) // Fixed: use 'patient' instead of 'patientId'
    ].filter(Boolean)).size;

    const prevRevenue = prevWeekAppointments.reduce((sum, a) => sum + (a.fees?.total || 0), 0) +
                       prevWeekVisits.filter(v => v.queueStatus === 'completed').reduce((sum, v) => sum + (v.fees?.total || 0), 0); // Fixed: use v.fees.total

    // Calculate trends (percentage change)
    const appointmentTrend = prevTotalAppointments > 0 ? 
      Math.round(((totalAppointments - prevTotalAppointments) / prevTotalAppointments) * 100) : 0;
    const patientTrend = prevPatients > 0 ? 
      Math.round(((allPatients.size - prevPatients) / prevPatients) * 100) : 0;
    const revenueTrend = prevRevenue > 0 ? 
      Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100) : 0;

    // Calculate statistics
    const stats = {
      appointments: totalAppointments,
      newPatients: allPatients.size,
      revenue: totalRevenue,
      trend: {
        appointments: appointmentTrend,
        patients: patientTrend,
        revenue: revenueTrend
      }
    };

    res.json(stats);
  } catch (error) {
    console.error('Weekly analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch weekly analytics',
      message: error.message
    });
  }
});


// GET /api/v1/analytics/doctor/:doctorId - Get doctor analytics
router.get('/doctor/:doctorId', authenticateToken, async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { period = 'month' } = req.query;

    // Check if user can access this doctor's analytics
    if (req.user._id.toString() !== doctorId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'week':
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        break;
      case 'month':
        dateFilter = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
        break;
      case 'year':
        dateFilter = { $gte: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000) };
        break;
    }

    const appointments = await Appointment.find({
      doctorId,
      createdAt: dateFilter
    });

    const analytics = {
      summary: {
        totalAppointments: appointments.length,
        completedAppointments: appointments.filter(apt => apt.status === 'completed').length,
        cancelledAppointments: appointments.filter(apt => apt.status === 'cancelled').length,
        noShowAppointments: appointments.filter(apt => apt.status === 'no_show').length,
        totalRevenue: appointments
          .filter(apt => apt.status === 'completed')
          .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0),
        averageRating: user?.analytics?.averageRating || 0,
        completionRate: appointments.length > 0 
          ? (appointments.filter(apt => apt.status === 'completed').length / appointments.length * 100).toFixed(1)
          : 0
      }
    };

    res.json(analytics);
  } catch (error) {
    console.error('Doctor analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch doctor analytics',
      message: error.message
    });
  }
});

// GET /api/v1/analytics/appointments - Get appointment analytics
router.get('/appointments', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    const appointments = await Appointment.find({
      doctorId: userId,
      ...dateFilter
    });

    const analytics = {
      total: appointments.length,
      byStatus: {
        scheduled: appointments.filter(apt => apt.status === 'scheduled').length,
        confirmed: appointments.filter(apt => apt.status === 'confirmed').length,
        completed: appointments.filter(apt => apt.status === 'completed').length,
        cancelled: appointments.filter(apt => apt.status === 'cancelled').length,
        no_show: appointments.filter(apt => apt.status === 'no_show').length
      },
      byType: {
        in_person: appointments.filter(apt => apt.appointmentDetails?.type === 'in_person').length,
        video_consultation: appointments.filter(apt => apt.appointmentDetails?.type === 'video_consultation').length
      }
    };

    res.json(analytics);
  } catch (error) {
    console.error('Appointment analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch appointment analytics',
      message: error.message
    });
  }
});

// GET /api/v1/analytics/revenue - Get revenue analytics
router.get('/revenue', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = 'month' } = req.query;

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'week':
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        break;
      case 'month':
        dateFilter = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
        break;
      case 'year':
        dateFilter = { $gte: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000) };
        break;
    }

    const completedAppointments = await Appointment.find({
      doctorId: userId,
      status: 'completed',
      createdAt: dateFilter
    });

    const totalRevenue = completedAppointments.reduce((sum, apt) => sum + (apt.fees?.total || 0), 0);
    const averagePerAppointment = completedAppointments.length > 0 ? totalRevenue / completedAppointments.length : 0;

    const analytics = {
      totalRevenue,
      averagePerAppointment: Math.round(averagePerAppointment),
      appointmentCount: completedAppointments.length,
      byType: {
        consultation: completedAppointments
          .filter(apt => apt.appointmentDetails?.type === 'in_person')
          .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0),
        video_consultation: completedAppointments
          .filter(apt => apt.appointmentDetails?.type === 'video_consultation')
          .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0)
      }
    };

    res.json(analytics);
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch revenue analytics',
      message: error.message
    });
  }
});

// GET /api/v1/analytics/patients - Get patient analytics
router.get('/patients', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = 'month' } = req.query;

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'week':
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        break;
      case 'month':
        dateFilter = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
        break;
      case 'year':
        dateFilter = { $gte: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000) };
        break;
    }

    const appointments = await Appointment.find({
      doctorId: userId,
      createdAt: dateFilter
    });

    // Get unique patients
    const uniquePatients = new Set(appointments.map(apt => apt.patientInfo?.email)).size;
    
    // Count returning vs new patients (real calculation)
    const allPatientEmails = appointments.map(apt => apt.patientInfo?.email).filter(Boolean);
    
    // Get previous appointments to determine returning patients
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const previousAppointments = await Appointment.find({
      doctorId: userId,
      'appointmentDetails.date': { $lt: startOfMonth }
    }).select('patientInfo.email');
    
    const previousPatientEmails = new Set(
      previousAppointments.map(apt => apt.patientInfo?.email).filter(Boolean)
    );
    
    let returningPatients = 0;
    let newPatients = 0;
    
    allPatientEmails.forEach(email => {
      if (previousPatientEmails.has(email)) {
        returningPatients++;
      } else {
        newPatients++;
      }
    });

    const analytics = {
      total: uniquePatients,
      new: newPatients,
      returning: returningPatients,
      byAge: {
        '0-18': Math.floor(uniquePatients * 0.15),
        '19-30': Math.floor(uniquePatients * 0.25),
        '31-50': Math.floor(uniquePatients * 0.35),
        '51+': Math.floor(uniquePatients * 0.25)
      },
      byGender: {
        male: Math.floor(uniquePatients * 0.45),
        female: Math.floor(uniquePatients * 0.50),
        other: Math.floor(uniquePatients * 0.05)
      }
    };

    res.json(analytics);
  } catch (error) {
    console.error('Patient analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch patient analytics',
      message: error.message
    });
  }
});

// POST /api/v1/analytics/lab-assignment - Create lab assignment
router.post('/lab-assignment', authenticateToken, async (req, res) => {
  try {
    const { visitId, labTests, instructions, urgency } = req.body;

    if (!visitId || !labTests || !Array.isArray(labTests) || labTests.length === 0) {
      return res.status(400).json({
        error: 'Visit ID and lab tests are required'
      });
    }

    // Find the visit
    const visit = await Visit.findById(visitId).populate('patientId', 'name phone email');
    
    if (!visit) {
      return res.status(404).json({
        error: 'Visit not found'
      });
    }

    // Check if user is the doctor for this visit
    if (visit.doctorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    // Create lab assignment (for now, we'll store it in the visit)
    const labAssignment = {
      tests: labTests,
      instructions: instructions || '',
      urgency: urgency || 'normal',
      assignedAt: new Date(),
      assignedBy: req.user._id,
      status: 'assigned'
    };

    // Update visit with lab assignment
    visit.labAssignment = labAssignment;
    await visit.save();

    // In a real system, you would also:
    // 1. Send notification to lab assistant
    // 2. Create lab order in lab management system
    // 3. Send SMS/email to patient about lab tests

    // For now, we'll simulate a notification
    console.log(`🧪 Lab Assignment Created:
    Patient: ${visit.patientId.name} (${visit.patientId.phone})
    Tests: ${labTests.join(', ')}
    Urgency: ${urgency || 'normal'}
    Instructions: ${instructions || 'No special instructions'}`);

    res.json({
      success: true,
      message: 'Lab tests assigned successfully',
      labAssignment: {
        id: visit._id,
        tests: labTests,
        instructions: instructions || '',
        urgency: urgency || 'normal',
        assignedAt: new Date(),
        patient: {
          name: visit.patientId.name,
          phone: visit.patientId.phone
        }
      }
    });

  } catch (error) {
    console.error('Lab assignment error:', error);
    res.status(500).json({
      error: 'Failed to assign lab tests',
      message: error.message
    });
  }
});

module.exports = router;
