const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authenticateToken, requireVerification } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/profiles/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `profile-${req.user._id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only JPEG, JPG, and PNG images are allowed'));
    }
  }
});

// Profile update validation
const profileUpdateValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please provide a valid Indian mobile number'),
  body('age')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Age must be between 1 and 120'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other', 'prefer-not-to-say'])
    .withMessage('Invalid gender value'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address cannot exceed 500 characters'),
  body('emergencyContact')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Emergency contact cannot exceed 200 characters')
];

// GET /api/v1/users/profile - Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -refreshTokens -verificationCode')
      .populate('organizationInfo.organizationId', 'name type');

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Format the response to include all relevant fields
    const profileData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.practiceInfo?.address?.phone || user.phone || '',
      age: user.age || '',
      gender: user.gender || '',
      address: user.practiceInfo?.address ? 
        `${user.practiceInfo.address.street}, ${user.practiceInfo.address.city}, ${user.practiceInfo.address.state} - ${user.practiceInfo.address.pincode}` : 
        user.address || '',
      emergencyContact: user.emergencyContact || '',
      medicalHistory: user.medicalHistory || [],
      profileImage: user.profileMedia?.profilePhoto?.url || null,
      organizationInfo: user.organizationInfo,
      professionalInfo: user.professionalInfo,
      practiceInfo: user.practiceInfo,
      subscriptionInfo: user.subscriptionInfo,
      basicSettings: user.basicSettings,
      analytics: user.analytics,
      verified: user.verified,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    };

    res.json({
      user: profileData
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile',
      message: error.message
    });
  }
});

// PUT /api/v1/users/profile - Update current user profile
router.put('/profile', authenticateToken, profileUpdateValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      name,
      phone,
      age,
      gender,
      address,
      emergencyContact,
      medicalHistory
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Update basic fields
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (age !== undefined) user.age = parseInt(age) || null;
    if (gender !== undefined) user.gender = gender;
    if (address !== undefined) user.address = address;
    if (emergencyContact !== undefined) user.emergencyContact = emergencyContact;
    if (medicalHistory !== undefined) user.medicalHistory = medicalHistory;

    await user.save();

    // Return updated profile
    const updatedUser = await User.findById(user._id)
      .select('-password -refreshTokens -verificationCode')
      .populate('organizationInfo.organizationId', 'name type');

    // Format the response
    const profileData = {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      phone: updatedUser.phone || '',
      age: updatedUser.age || '',
      gender: updatedUser.gender || '',
      address: updatedUser.address || '',
      emergencyContact: updatedUser.emergencyContact || '',
      medicalHistory: updatedUser.medicalHistory || [],
      profileImage: updatedUser.profileMedia?.profilePhoto?.url || null,
      organizationInfo: updatedUser.organizationInfo,
      professionalInfo: updatedUser.professionalInfo,
      practiceInfo: updatedUser.practiceInfo,
      subscriptionInfo: updatedUser.subscriptionInfo,
      basicSettings: updatedUser.basicSettings,
      analytics: updatedUser.analytics,
      verified: updatedUser.verified,
      isActive: updatedUser.isActive,
      createdAt: updatedUser.createdAt,
      lastLogin: updatedUser.lastLogin
    };

    res.json({
      message: 'Profile updated successfully',
      user: profileData
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      message: error.message
    });
  }
});

// POST /api/v1/users/profile/upload-image - Upload profile image
router.post('/profile/upload-image', authenticateToken, upload.single('profileImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No image file uploaded'
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Update user profile image
    user.profileMedia = {
      profilePhoto: {
        url: `/uploads/profiles/${req.file.filename}`,
        publicId: req.file.filename,
        uploadedAt: new Date()
      }
    };

    await user.save();

    res.json({
      message: 'Profile image uploaded successfully',
      profileImage: user.profileMedia.profilePhoto.url
    });

  } catch (error) {
    console.error('Upload profile image error:', error);
    res.status(500).json({
      error: 'Failed to upload profile image',
      message: error.message
    });
  }
});

// GET /api/v1/users/role/:role - Get users by role (admin only)
router.get('/role/:role', authenticateToken, async (req, res) => {
  try {
    const { role } = req.params;
    const validRoles = ['doctor', 'admin', 'nurse', 'receptionist'];

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        error: 'Invalid role specified'
      });
    }

    // Only admins can view all users
    if (req.user.role !== 'admin' && req.user.organizationInfo?.organizationRole !== 'super_admin') {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    const users = await User.find({ role, isActive: true })
      .select('name email role professionalInfo practiceInfo organizationInfo')
      .populate('organizationInfo.organizationId', 'name type');

    res.json({
      users
    });

  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({
      error: 'Failed to fetch users',
      message: error.message
    });
  }
});

// GET /users/login-history - Get user login history
router.get('/login-history', authenticateToken, async (req, res) => {
  try {
    console.log('📚 Login history request from user:', req.user?._id);
    const userId = req.user._id;
    const { limit = 10 } = req.query;

    const user = await User.findById(userId)
      .select('loginHistory')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return the most recent login history
    const loginHistory = user.loginHistory
      .slice(0, parseInt(limit))
      .map(entry => ({
        loginTime: entry.loginTime,
        ipAddress: entry.ipAddress,
        device: entry.device,
        location: entry.location,
        success: entry.success
      }));

    res.json({ 
      loginHistory,
      total: user.loginHistory.length
    });
  } catch (error) {
    console.error('Error fetching login history:', error);
    res.status(500).json({ 
      error: 'Failed to fetch login history', 
      message: error.message 
    });
  }
});

// GET /api/v1/users/:id - Get user by ID (admin only)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Only admins can view other users
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    const user = await User.findById(req.params.id)
      .select('-password -refreshTokens -verificationCode')
      .populate('organizationInfo.organizationId', 'name type');

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user
    });

  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      error: 'Failed to fetch user',
      message: error.message
    });
  }
});

// PUT /users/change-password - Change user password
router.put('/change-password', authenticateToken, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Update password and clear password change requirement
    console.log(`🔐 Password change for user ${user.email}: Setting new password`);
    user.password = newPassword;
    user.requirePasswordChange = false; // Clear the flag
    user.userStatus = 'active'; // Update status from 'invited' to 'active'
    user.temporaryPassword = null; // Clear temporary password
    await user.save();
    console.log(`🔐 Password change for user ${user.email}: Password updated successfully`);

    res.json({ 
      message: 'Password changed successfully',
      success: true 
    });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ 
      error: 'Failed to change password', 
      message: error.message 
    });
  }
});

// PUT /users/practice-settings - Update practice settings
router.put('/practice-settings', authenticateToken, async (req, res) => {
  try {
    const { slotDuration, bufferTime, advanceBookingDays, consultationFees } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role !== 'doctor') {
      return res.status(403).json({ error: 'Only doctors can update practice settings' });
    }

    // Update practice settings
    if (!user.practiceInfo) {
      user.practiceInfo = {};
    }
    if (!user.practiceInfo.appointmentSettings) {
      user.practiceInfo.appointmentSettings = {};
    }
    if (!user.professionalInfo) {
      user.professionalInfo = {};
    }
    if (!user.professionalInfo.consultationFees) {
      user.professionalInfo.consultationFees = {};
    }

    user.practiceInfo.appointmentSettings.slotDuration = parseInt(slotDuration) || 30;
    user.practiceInfo.appointmentSettings.bufferTime = parseInt(bufferTime) || 5;
    user.practiceInfo.appointmentSettings.advanceBookingDays = parseInt(advanceBookingDays) || 30;
    user.professionalInfo.consultationFees.inPerson = parseInt(consultationFees) || 500;

    await user.save();

    res.json({ 
      message: 'Practice settings updated successfully',
      success: true,
      practiceSettings: {
        slotDuration: user.practiceInfo.appointmentSettings.slotDuration,
        bufferTime: user.practiceInfo.appointmentSettings.bufferTime,
        advanceBookingDays: user.practiceInfo.appointmentSettings.advanceBookingDays,
        consultationFees: user.professionalInfo.consultationFees.inPerson
      }
    });
  } catch (error) {
    console.error('Error updating practice settings:', error);
    res.status(500).json({ 
      error: 'Failed to update practice settings', 
      message: error.message 
    });
  }
});

// PUT /users/notification-settings - Update notification settings
router.put('/notification-settings', authenticateToken, async (req, res) => {
  try {
    const { 
      emailNotifications, 
      smsNotifications, 
      appointmentReminders, 
      marketingEmails, 
      securityAlerts 
    } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update notification settings
    if (!user.basicSettings) {
      user.basicSettings = {};
    }

    user.basicSettings.emailNotifications = emailNotifications !== undefined ? emailNotifications : true;
    user.basicSettings.smsNotifications = smsNotifications !== undefined ? smsNotifications : true;
    user.basicSettings.appointmentReminders = appointmentReminders !== undefined ? appointmentReminders : true;
    user.basicSettings.marketingEmails = marketingEmails !== undefined ? marketingEmails : false;
    user.basicSettings.securityAlerts = securityAlerts !== undefined ? securityAlerts : true;

    await user.save();

    res.json({ 
      message: 'Notification settings updated successfully',
      success: true,
      settings: {
        emailNotifications: user.basicSettings.emailNotifications,
        smsNotifications: user.basicSettings.smsNotifications,
        appointmentReminders: user.basicSettings.appointmentReminders,
        marketingEmails: user.basicSettings.marketingEmails,
        securityAlerts: user.basicSettings.securityAlerts
      }
    });
  } catch (error) {
    console.error('Error updating notification settings:', error);
    res.status(500).json({ 
      error: 'Failed to update notification settings', 
      message: error.message 
    });
  }
});

// PUT /users/preferences - Update user preferences
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const { language, timezone, dateFormat, timeFormat } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update preferences
    if (!user.basicSettings) {
      user.basicSettings = {};
    }

    user.basicSettings.language = language || 'en';
    user.basicSettings.timezone = timezone || 'Asia/Kolkata';
    user.basicSettings.dateFormat = dateFormat || 'DD/MM/YYYY';
    user.basicSettings.timeFormat = timeFormat || '12';

    await user.save();

    res.json({ 
      message: 'Preferences updated successfully',
      success: true,
      preferences: {
        language: user.basicSettings.language,
        timezone: user.basicSettings.timezone,
        dateFormat: user.basicSettings.dateFormat,
        timeFormat: user.basicSettings.timeFormat
      }
    });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ 
      error: 'Failed to update preferences', 
      message: error.message 
    });
  }
});

// GET /api/v1/users/doctors - Search doctors (Public access for booking)
router.get('/doctors', async (req, res) => {
  try {
    console.log('🔍 Doctors search request:', req.query);

    const { specialty, city, symptoms, search, available } = req.query;
    
    // Build query for real doctors from database
    const query = {
      role: 'doctor',
      isActive: true,
      verified: true
    };
    
    // Add filters
    if (specialty) {
      query['professionalInfo.specializations.primary'] = new RegExp(specialty, 'i');
    }
    
    if (city) {
      query['practiceInfo.address.city'] = new RegExp(city, 'i');
    }
    
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { 'practiceInfo.clinicName': new RegExp(search, 'i') }
      ];
    }
    
    const doctors = await User.find(query)
      .select('name email professionalInfo practiceInfo analytics profileMedia')
      .populate('organizationInfo.organizationId', 'name type')
      .sort({ 'analytics.averageRating': -1, 'analytics.totalAppointments': -1 })
      .limit(50);
    
    // If no real doctors found, return demo doctors for development
    if (doctors.length === 0) {
      const demoResponse = {
        doctors: [
          {
            _id: 'demo-doctor-1',
            name: 'Dr. Rajesh Kumar',
            role: 'doctor',
            email: 'rajesh@demo.com',
            professionalInfo: { 
              specializations: { primary: 'General Physician' },
              consultationFees: { inPerson: 500 }
            },
            practiceInfo: { consultationFee: 500 },
            practiceSettings: { consultationFee: 500 },
            isActive: true,
            verified: true
          },
          {
            _id: 'demo-doctor-2',
            name: 'Dr. Priya Sharma',
            role: 'doctor',
            email: 'priya@demo.com',
            professionalInfo: { 
              specializations: { primary: 'Pediatrician' },
              consultationFees: { inPerson: 600 }
            },
            practiceInfo: { consultationFee: 600 },
            practiceSettings: { consultationFee: 600 },
            isActive: true,
            verified: true
          }
        ],
        total: 2,
        isDemoData: true
      };
      
      console.log('⚠️ No real doctors found, returning demo data');
      return res.json(demoResponse);
    }
    
    console.log(`✅ Found ${doctors.length} real doctors`);
    res.json({ 
      doctors,
      total: doctors.length 
    });
  } catch (error) {
    console.error('Search doctors error:', error);
    res.status(500).json({ 
      error: 'Failed to search doctors', 
      message: error.message 
    });
  }
});

// GET /api/v1/users/doctors/for-registration - Get doctors for patient registration (MUST BE BEFORE /:id route)
router.get('/doctors/for-registration', authenticateToken, async (req, res) => {
  try {
    console.log('🔍 Patient Registration - Fetching doctors for user:', req.user?.role);
    
    // For patient registration, we need doctors from the same organization OR individual doctors
    let query = {
      role: 'doctor',
      isActive: true,
      verified: true
    };
    
    console.log('🔍 User organization info:', req.user?.organizationInfo);
    
    // If user is part of an organization, filter by organization
    if (req.user?.organizationInfo?.organizationId) {
      query['organizationInfo.organizationId'] = req.user.organizationInfo.organizationId;
      console.log('🏢 Filtering by organization:', req.user.organizationInfo.organizationId);
    } else if (req.user?.organizationInfo?.type === 'individual') {
      // For individual practice, return the doctor themselves
      query._id = req.user._id;
      console.log('👨‍⚕️ Individual doctor - returning self:', req.user._id);
    } else if (req.user?.role === 'doctor') {
      // Fallback for any doctor without organization info
      query._id = req.user._id;
      console.log('🔄 Fallback - doctor without org info:', req.user._id);
    }
    
    const doctors = await User.find(query)
      .select('name email role professionalInfo.specializations professionalInfo.consultationFees practiceInfo.consultationFees practiceSettings.consultationFee')
      .limit(50);
    
    console.log(`✅ Found ${doctors.length} doctors for patient registration`);
    
    res.json({
      success: true,
      doctors: doctors,
      total: doctors.length
    });
    
  } catch (error) {
    console.error('❌ Error fetching doctors for registration:', error);
    res.status(500).json({
      error: 'Failed to fetch doctors',
      message: error.message
    });
  }
});

// GET /api/v1/users/doctors/:id - Get doctor details
router.get('/doctors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const doctor = await User.findOne({
      _id: id,
      role: 'doctor',
      isActive: true
    })
    .select('-password -refreshTokens -verificationCode')
    .populate('organizationInfo.organizationId', 'name type address');
    
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    
    res.json({ doctor });
  } catch (error) {
    console.error('Get doctor error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch doctor details', 
      message: error.message 
    });
  }
});

// GET /api/v1/users/specialties - Get all specialties
router.get('/specialties', async (req, res) => {
  try {
    const specialties = await User.distinct('professionalInfo.specializations.primary', {
      role: 'doctor',
      isActive: true
    });
    
    // Add common specialties if not in database
    const commonSpecialties = [
      'General Physician',
      'Pediatrician',
      'Gynecologist',
      'Dermatologist',
      'Orthopedist',
      'Cardiologist',
      'Neurologist',
      'ENT Specialist',
      'Ophthalmologist',
      'Psychiatrist',
      'Dentist',
      'Ayurveda',
      'Homeopath'
    ];
    
    const allSpecialties = [...new Set([...specialties.filter(s => s), ...commonSpecialties])];
    allSpecialties.sort();
    
    res.json({ specialties: allSpecialties });
  } catch (error) {
    console.error('Get specialties error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch specialties', 
      message: error.message 
    });
  }
});

module.exports = router;