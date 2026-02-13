const express = require('express');
const { body, validationResult } = require('express-validator');
const Organization = require('../models/Organization');
const User = require('../models/User');
const { authenticateToken, requireOrganizationAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const twilioService = require('../services/twilioService');

const router = express.Router();

// Apply authentication to all organization routes
router.use(authenticateToken);

// GET /api/v1/organizations/:id - Get organization details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Check if user belongs to this organization or is admin
    if (req.user.organizationInfo?.organizationId?.toString() !== id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const organization = await Organization.findById(id)
      .populate('admins.userId', 'name email role')
      .populate('createdBy', 'name email');

    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Recalculate seat count for accurate display
    const activeUsers = await User.countDocuments({
      'organizationInfo.organizationId': id,
      isActive: true,
      'organizationInfo.invitationStatus': { $ne: 'removed' }
    });
    
    // Update the organization with correct seat count
    if (organization.subscription.seats.used !== activeUsers) {
      organization.subscription.seats.used = activeUsers;
      await organization.save();
    }

    res.json({ organization });
  } catch (error) {
    console.error('Get organization error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch organization', 
      message: error.message 
    });
  }
});

// PUT /api/v1/organizations/:id - Update organization details
router.put('/:id', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow updating sensitive fields
    delete updates._id;
    delete updates.createdBy;
    delete updates.subscription;

    const organization = await Organization.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json({ 
      message: 'Organization updated successfully',
      organization 
    });
  } catch (error) {
    console.error('Update organization error:', error);
    res.status(500).json({ 
      error: 'Failed to update organization', 
      message: error.message 
    });
  }
});

// GET /api/v1/organizations/:id/members - Get organization members
router.get('/:id/members', async (req, res) => {
  try {
    const { id } = req.params;
    const { role, status, search } = req.query;

    // Check if user belongs to this organization or is admin
    if (req.user.organizationInfo?.organizationId?.toString() !== id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Build query
    const query = {
      'organizationInfo.organizationId': id,
      isActive: true
    };

    if (role && role !== 'all') {
      query['organizationInfo.organizationRole'] = role;
    }

    if (status && status !== 'all') {
      if (status === 'active') {
        query.userStatus = 'active';
      } else if (status === 'invited') {
        query.userStatus = 'invited';
      } else if (status === 'inactive') {
        query.userStatus = 'inactive';
      } else if (status === 'suspended') {
        query.userStatus = 'suspended';
      }
    }

    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const members = await User.find(query)
      .select('-password -refreshTokens -verificationCode')
      .sort({ createdAt: -1 });

    res.json({ 
      members,
      total: members.length 
    });
  } catch (error) {
    console.error('Get organization members error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch members', 
      message: error.message 
    });
  }
});

// POST /api/v1/organizations/:id/invite - Invite user to organization
router.post('/:id/invite', requireOrganizationAdmin, [
  body('email').isEmail().withMessage('Valid email is required'),
  body('temporaryPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['doctor', 'nurse', 'receptionist', 'admin']).withMessage('Invalid role'),
  body('name').notEmpty().withMessage('Name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id: organizationId } = req.params;
    const { email, temporaryPassword, role, name, permissions } = req.body;

    // Check if organization exists
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Check seat availability
    if (organization.subscription.seats.used >= organization.subscription.seats.total) {
      return res.status(400).json({ 
        error: 'No available seats. Please upgrade your subscription.' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Determine organization role based on user role
    let organizationRole = role;
    if (role === 'admin') {
      organizationRole = 'admin'; // Organization admin
    }

    // Create new user with temporary password
    const newUser = new User({
      name,
      email,
      password: temporaryPassword,
      role: role === 'admin' ? 'doctor' : role, // Admin is still a doctor in system role
      organizationInfo: {
        type: 'organization',
        organizationId: organizationId,
        organizationRole: organizationRole,
        permissions: permissions || getDefaultPermissions(organizationRole),
        invitedBy: req.user._id,
        invitedAt: new Date(),
        joinedAt: new Date(),
        invitationStatus: 'accepted'
      },
      verified: true, // Pre-verified since invited by admin
      isActive: true,
      userStatus: 'invited', // Mark as invited initially
      requirePasswordChange: true, // Flag to force password change on first login
      temporaryPassword: temporaryPassword, // Store for admin reference
      statusChangedBy: req.user._id,
      statusChangedAt: new Date(),
      basicSettings: {
        emailNotifications: true,
        smsNotifications: true,
        language: 'en'
      },
      subscriptionInfo: {
        currentPlan: 'organization_member',
        isTrialActive: false
      }
    });

    // Add professional info for doctors
    if (role === 'doctor') {
      newUser.professionalInfo = {
        experience: 0,
        consultationFees: {
          inPerson: 500,
          video: 400
        }
      };
    }

    await newUser.save();

    // Recalculate organization seat count
    const activeUsers = await User.countDocuments({
      'organizationInfo.organizationId': organizationId,
      isActive: true,
      'organizationInfo.invitationStatus': { $ne: 'removed' }
    });
    organization.subscription.seats.used = activeUsers;
    await organization.save();

    // Send welcome invitation email
    try {
      await twilioService.sendUserInvitationEmail({
        userEmail: email,
        userName: name,
        inviterName: req.user.name,
        organizationName: organization.name,
        userRole: role,
        temporaryPassword: temporaryPassword,
        loginUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login`
      });
      console.log(`📧 User invitation email sent to: ${email} (${role} at ${organization.name})`);
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      // Don't fail the invitation if email fails
    }

    res.status(201).json({
      message: 'User invited successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        organizationRole: newUser.organizationInfo.organizationRole,
        requirePasswordChange: newUser.requirePasswordChange
      }
    });

  } catch (error) {
    console.error('Invite user error:', error);
    res.status(500).json({ 
      error: 'Failed to invite user', 
      message: error.message 
    });
  }
});

// DELETE /api/v1/organizations/:id/members/:userId - Remove user from organization
router.delete('/:id/members/:userId', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id: organizationId, userId } = req.params;

    // Don't allow self-removal
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot remove yourself from organization' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user belongs to this organization
    if (user.organizationInfo?.organizationId?.toString() !== organizationId) {
      return res.status(400).json({ error: 'User does not belong to this organization' });
    }

    // Remove user from organization
    user.isActive = false;
    user.organizationInfo.invitationStatus = 'removed';
    await user.save();

    // Recalculate organization seat count
    const organization = await Organization.findById(organizationId);
    if (organization) {
      const activeUsers = await User.countDocuments({
        'organizationInfo.organizationId': organizationId,
        isActive: true,
        'organizationInfo.invitationStatus': { $ne: 'removed' }
      });
      organization.subscription.seats.used = activeUsers;
      await organization.save();
    }

    res.json({ 
      message: 'User removed successfully' 
    });
  } catch (error) {
    console.error('Remove user error:', error);
    res.status(500).json({ 
      error: 'Failed to remove user', 
      message: error.message 
    });
  }
});

// PUT /api/v1/organizations/:id/members/:userId/role - Update user role
router.put('/:id/members/:userId/role', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id: organizationId, userId } = req.params;
    const { role, permissions } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user belongs to this organization
    if (user.organizationInfo?.organizationId?.toString() !== organizationId) {
      return res.status(400).json({ error: 'User does not belong to this organization' });
    }

    // Update user role and permissions
    if (role) {
      user.organizationInfo.organizationRole = role;
      user.role = role === 'admin' ? 'doctor' : role; // System role
    }

    if (permissions) {
      user.organizationInfo.permissions = permissions;
    }

    await user.save();

    res.json({ 
      message: 'User role updated successfully',
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        organizationRole: user.organizationInfo.organizationRole,
        permissions: user.organizationInfo.permissions
      }
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ 
      error: 'Failed to update user role', 
      message: error.message 
    });
  }
});

// PUT /api/v1/organizations/:id/members/:userId/status - Update user status
router.put('/:id/members/:userId/status', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id: organizationId, userId } = req.params;
    const { status } = req.body;

    // Validate status
    if (!['invited', 'active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be: invited, active, inactive, or suspended' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user belongs to this organization
    if (user.organizationInfo?.organizationId?.toString() !== organizationId) {
      return res.status(400).json({ error: 'User does not belong to this organization' });
    }

    // Don't allow changing own status
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot change your own status' });
    }

    // Update user status
    const oldStatus = user.userStatus;
    user.userStatus = status;
    user.statusChangedBy = req.user._id;
    user.statusChangedAt = new Date();

    // If marking as inactive, also set isActive to false
    if (status === 'inactive' || status === 'suspended') {
      user.isActive = false;
    } else {
      user.isActive = true;
    }

    await user.save();

    res.json({ 
      message: `User status updated from ${oldStatus} to ${status}`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        userStatus: user.userStatus,
        isActive: user.isActive,
        statusChangedAt: user.statusChangedAt
      }
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ 
      error: 'Failed to update user status', 
      message: error.message 
    });
  }
});

// GET /api/v1/organizations/:id/settings - Get organization settings
router.get('/:id/settings', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user belongs to this organization
    if (req.user.organizationInfo?.organizationId?.toString() !== id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const organization = await Organization.findById(id)
      .select('settings practiceSettings');

    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json({ 
      settings: organization.settings || {},
      practiceSettings: organization.practiceSettings || {
        appointmentSettings: {
          slotDuration: 30,
          bufferTime: 5,
          advanceBookingDays: 30
        }
      }
    });
  } catch (error) {
    console.error('Get organization settings error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch settings', 
      message: error.message 
    });
  }
});

// PUT /api/v1/organizations/:id/settings - Update organization settings
router.put('/:id/settings', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { settings, practiceSettings } = req.body;

    const organization = await Organization.findById(id);
    if (!organization) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    if (settings) {
      organization.settings = { ...organization.settings, ...settings };
    }

    if (practiceSettings) {
      organization.practiceSettings = { ...organization.practiceSettings, ...practiceSettings };
    }

    await organization.save();

    res.json({ 
      message: 'Settings updated successfully',
      settings: organization.settings,
      practiceSettings: organization.practiceSettings
    });
  } catch (error) {
    console.error('Update organization settings error:', error);
    res.status(500).json({ 
      error: 'Failed to update settings', 
      message: error.message 
    });
  }
});

// GET /api/v1/organizations/:id/analytics - Get organization analytics
router.get('/:id/analytics', requireOrganizationAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = 'month' } = req.query;

    // Get all doctors in the organization
    const doctors = await User.find({
      'organizationInfo.organizationId': id,
      role: 'doctor',
      isActive: true
    }).select('_id name');

    // Import models for calculations
    const Appointment = require('../models/Appointment');
    const Visit = require('../models/Visit');
    const Patient = require('../models/Patient');

    // Calculate date range based on period
    const now = new Date();
    let startDate;
    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1); // This year
    }

    const doctorIds = doctors.map(d => d._id);

    // Get appointments and visits for all doctors in the organization
    const [appointments, visits, totalPatients] = await Promise.all([
      Appointment.find({
        doctorId: { $in: doctorIds },
        createdAt: { $gte: startDate }
      }),
      Visit.find({
        doctorId: { $in: doctorIds },
        createdAt: { $gte: startDate }
      }),
      Patient.countDocuments({
        clinic: { $in: doctorIds }
      })
    ]);

    // Calculate total revenue
    const appointmentRevenue = appointments
      .filter(apt => apt.status === 'completed')
      .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0);
    
    const visitRevenue = visits
      .filter(visit => visit.queueStatus === 'completed')
      .reduce((sum, visit) => sum + (visit.fees?.total || 0), 0);

    const totalRevenue = appointmentRevenue + visitRevenue;
    const totalAppointments = appointments.length + visits.length;

    // Calculate per-doctor analytics
    const doctorAnalytics = await Promise.all(doctors.map(async (doctor) => {
      const doctorAppointments = appointments.filter(apt => apt.doctorId.toString() === doctor._id.toString());
      const doctorVisits = visits.filter(visit => visit.doctorId.toString() === doctor._id.toString());
      
      const doctorRevenue = doctorAppointments
        .filter(apt => apt.status === 'completed')
        .reduce((sum, apt) => sum + (apt.fees?.total || 0), 0) +
        doctorVisits
        .filter(visit => visit.queueStatus === 'completed')
        .reduce((sum, visit) => sum + (visit.fees?.total || 0), 0);

      return {
        id: doctor._id,
        name: doctor.name,
        appointments: doctorAppointments.length + doctorVisits.length,
        revenue: doctorRevenue,
        rating: 4.5 // Default rating - would be calculated from feedback in real implementation
      };
    }));

    const analytics = {
      totalDoctors: doctors.length,
      totalAppointments,
      appointmentsThisMonth: totalAppointments,
      totalRevenue,
      revenueThisMonth: totalRevenue,
      totalPatients,
      averageRating: 4.5, // Default - would be calculated from actual feedback
      doctorAnalytics
    };

    res.json({ analytics });
  } catch (error) {
    console.error('Get organization analytics error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch analytics', 
      message: error.message 
    });
  }
});

// Helper function to get default permissions
function getDefaultPermissions(role) {
  const permissionMap = {
    'super_admin': [
      'user_management', 'billing_management', 'settings_management',
      'patient_management', 'appointment_management', 'ai_features', 'analytics_view'
    ],
    'admin': [
      'user_management', 'settings_management', 'patient_management',
      'appointment_management', 'ai_features', 'analytics_view'
    ],
    'doctor': [
      'patient_management', 'appointment_management', 'ai_features'
    ],
    'nurse': [
      'patient_management', 'appointment_management'
    ],
    'receptionist': [
      'appointment_management'
    ]
  };
  
  return permissionMap[role] || [];
}

module.exports = router;
