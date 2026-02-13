const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Organization = require('../models/Organization');
const BookingSession = require('../models/BookingSession');
const { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyRefreshToken,
  authenticateToken,
  requireVerification
} = require('../middleware/auth');
const verificationEmailService = require('../services/verificationEmailService');
const { sendWelcomeEmail } = require('../utils/email');
const twilioService = require('../services/twilioService');

const router = express.Router();

// Doctor Registration Validation
const doctorRegisterValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('phone')
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please provide a valid Indian mobile number'),
  body('registrationType')
    .isIn(['individual', 'organization'])
    .withMessage('Registration type must be individual or organization'),
  
  // Organization-specific validation
  body('organizationName')
    .if(body('registrationType').equals('organization'))
    .notEmpty()
    .withMessage('Organization name is required for organization registration'),
  body('organizationType')
    .if(body('registrationType').equals('organization'))
    .isIn(['clinic', 'hospital', 'nursing_home', 'diagnostic_center', 'dental_clinic', 'eye_clinic'])
    .withMessage('Invalid organization type'),
  
  // Professional info validation
  body('medicalLicenseNumber')
    .if(body('registrationType').equals('individual'))
    .notEmpty()
    .withMessage('Medical license number is required for individual doctors'),
  body('primarySpecialization')
    .if(body('registrationType').equals('individual'))
    .notEmpty()
    .withMessage('Primary specialization is required'),
  body('experience')
    .if(body('registrationType').equals('individual'))
    .isInt({ min: 0, max: 60 })
    .withMessage('Experience must be between 0 and 60 years'),
  
  // Address validation
  body('address').notEmpty().withMessage('Address is required'),
  body('city').notEmpty().withMessage('City is required'),
  body('state').notEmpty().withMessage('State is required'),
  body('pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid 6-digit pincode')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// POST /api/v1/auth/register/doctor - Doctor registration
router.post('/register/doctor', doctorRegisterValidation, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      name, email, password, phone, registrationType,
      organizationName, organizationType, gstNumber,
      medicalLicenseNumber, primarySpecialization, experience,
      address, city, state, pincode, website
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
      if (existingUser) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    // Check medical license uniqueness for individual doctors
    if (registrationType === 'individual' && medicalLicenseNumber) {
      const existingLicense = await User.findOne({
        'professionalInfo.medicalLicenseNumber': medicalLicenseNumber
      });
      if (existingLicense) {
        return res.status(409).json({
          error: 'Medical license number already registered'
        });
      }
    }

        // Create user first
    const userData = {
      name,
      email,
      password,
      role: registrationType === 'organization' ? 'admin' : 'doctor',
      practiceInfo: {
        clinicName: registrationType === 'individual' ? `${name}'s Clinic` : organizationName,
        address: {
          street: address,
          city,
          state,
          pincode
        }
      },
      organizationInfo: {
        type: registrationType,
        organizationId: null, // Will be updated after organization creation
        organizationRole: registrationType === 'organization' ? 'super_admin' : 'doctor',
        permissions: registrationType === 'organization' 
          ? ['user_management', 'billing_management', 'settings_management', 'patient_management', 'appointment_management', 'ai_features', 'analytics_view']
          : ['patient_management', 'appointment_management', 'ai_features'],
        joinedAt: new Date()
      },
      basicSettings: {
        emailNotifications: true,
        smsNotifications: true,
        language: 'en'
      },
      subscriptionInfo: {
        currentPlan: 'free_trial',
        isTrialActive: true,
        pricingModel: 'commission'
      },
      verified: false,
      isActive: true
    };

    // Add professional info only for individual doctors
    if (registrationType === 'individual') {
      userData.professionalInfo = {
        medicalLicenseNumber,
        specializations: {
          primary: primarySpecialization
        },
        experience: parseInt(experience) || 0,
        consultationFees: {
          inPerson: 500,
          video: 400,
          homeVisit: 800
        }
      };
    }
    // For organization registration, professional info is not required due to updated validation

    const user = new User(userData);

    const savedUser = await user.save();

    let organizationId = null;

    // Create organization if needed (after user is created)
    if (registrationType === 'organization') {
      const organization = new Organization({
        name: organizationName,
        displayName: organizationName,
        type: organizationType,
        registrationInfo: {
          gstNumber: gstNumber || undefined
        },
        contactInfo: {
        email,
          phone: { primary: phone },
          address: {
            street: address,
            city,
            state,
            pincode
          },
          website: website || undefined
        },
        subscription: {
          plan: 'starter',
          seats: {
            total: Math.min(parseInt(req.body.seats) || 5, 1000), // Ensure max 1000 seats
            used: 1
          },
          status: 'trial'
        },
        createdBy: savedUser._id, // Now we have the user ID
        admins: [{
          userId: savedUser._id,
          role: 'super_admin',
          addedAt: new Date()
        }],
        isActive: true
      });

      const savedOrg = await organization.save();
      organizationId = savedOrg._id;

      // Update user with organization ID
      savedUser.organizationInfo.organizationId = organizationId;
      await savedUser.save();
    }

    // Generate verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    savedUser.verificationCode = verificationCode;
    savedUser.verificationCodeExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await savedUser.save();

    // Send combined welcome + verification email using SendGrid
    try {
      if (registrationType === 'organization') {
        // Send combined welcome + verification for organizations
        await twilioService.sendWelcomeVerificationEmail({
          email: savedUser.email,
          name: savedUser.name,
          otp: verificationCode,
          organizationName: organizationName,
          userType: 'organization',
          expiryMinutes: 24 * 60 // 24 hours
        });
        console.log(`📧 Combined welcome + verification email sent to: ${savedUser.email} (organization)`);
      } else {
        // Send combined welcome + verification for individual doctors
        await twilioService.sendWelcomeVerificationEmail({
          email: savedUser.email,
          name: savedUser.name,
          otp: verificationCode,
          organizationName: `${savedUser.name}'s Practice`,
          userType: 'individual',
          expiryMinutes: 24 * 60 // 24 hours
        });
        console.log(`📧 Combined welcome + verification email sent to: ${savedUser.email} (individual)`);
      }
    } catch (emailError) {
      console.error('Failed to send welcome verification email:', emailError);
    }

    // Generate tokens
    const tokenPayload = {
      userId: savedUser._id,
      email: savedUser.email,
      role: savedUser.role,
      organizationType: savedUser.organizationInfo.type,
      organizationId: savedUser.organizationInfo.organizationId
    };
    
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save refresh token
    savedUser.refreshTokens.push({
      token: refreshToken,
      createdAt: new Date()
    });
    await savedUser.save();

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        organizationInfo: savedUser.organizationInfo,
        verified: savedUser.verified
      },
      tokens: {
        accessToken,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Registration failed',
      message: error.message
    });
  }
});

// POST /api/v1/auth/login - User login
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email, role: { $ne: 'patient' } })
      .populate('organizationInfo.organizationId', 'name type subscription');
    
      if (!user) {
        return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        error: 'Account is deactivated. Please contact support.'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

        // Update last login and log login history
    user.lastLogin = new Date();
    
    // Add to login history
    const loginEntry = {
      loginTime: new Date(),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      device: req.headers['user-agent'] ? 
        (req.headers['user-agent'].includes('Mobile') ? 'Mobile' : 'Desktop') : 
        'Unknown',
      location: 'India', // Could be enhanced with IP geolocation
      success: true
    };
    
    user.loginHistory.unshift(loginEntry);
    
    // Keep only last 50 login attempts
    if (user.loginHistory.length > 50) {
      user.loginHistory = user.loginHistory.slice(0, 50);
    }
    
    await user.save();

    // Generate tokens
    const tokenPayload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      organizationType: user.organizationInfo?.type,
      organizationId: user.organizationInfo?.organizationId?._id || user.organizationInfo?.organizationId
    };
    
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save refresh token
    user.refreshTokens.push({
      token: refreshToken,
      createdAt: new Date(),
      deviceInfo: {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip
      }
    });
    
    // Limit refresh tokens to 5 per user
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }
    
    await user.save();

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationInfo: {
          ...user.organizationInfo.toObject(),
          organizationId: user.organizationInfo?.organizationId?._id || user.organizationInfo?.organizationId
        },
        subscriptionInfo: user.subscriptionInfo,
        verified: user.verified,
        analytics: user.analytics,
        requirePasswordChange: user.requirePasswordChange || false
      },
      tokens: {
        accessToken,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      message: error.message
    });
  }
});

// POST /api/v1/auth/refresh - Refresh access token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token is required'
      });
    }

    // Verify refresh token
    const decoded = await verifyRefreshToken(refreshToken);
    
    // Find user with this refresh token
    const user = await User.findOne({
      'refreshTokens.token': refreshToken,
      role: { $ne: 'patient' }
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid refresh token'
      });
    }

    // Generate new access token
    const tokenPayload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      organizationType: user.organizationInfo?.type,
      organizationId: user.organizationInfo?.organizationId?._id || user.organizationInfo?.organizationId
    };
    
    const accessToken = generateAccessToken(tokenPayload);

    res.json({
      tokens: {
        accessToken
      }
    });

  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      error: 'Invalid refresh token'
    });
  }
});

// POST /api/v1/auth/logout - User logout
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      // Remove specific refresh token
      req.user.refreshTokens = req.user.refreshTokens.filter(
        tokenObj => tokenObj.token !== refreshToken
      );
    } else {
      // Remove all refresh tokens for this user
      req.user.refreshTokens = [];
    }

    await req.user.save();

    res.json({
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      message: error.message
    });
  }
});

// POST /api/v1/auth/verify-email - Verify email with code
router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        error: 'Email and verification code are required'
      });
    }

    const user = await User.findOne({
      email,
      verificationCode: code,
      verificationCodeExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        error: 'Invalid or expired verification code'
      });
    }

    // Mark user as verified
    user.verified = true;
    user.verificationCode = null;
    user.verificationCodeExpires = null;
    user.verificationCodeAttempts = 0;
    await user.save();

    // No need to send welcome email here since it was already sent during registration
    // The welcome message was combined with the verification email
    console.log(`📧 Account verified successfully for ${user.email} - welcome message was sent during registration`)

    res.json({
      message: 'Email verified successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verified: user.verified
      }
    });

  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      error: 'Email verification failed',
      message: error.message
    });
  }
});

// POST /api/v1/auth/resend-verification - Resend verification email
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Email is required'
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    if (user.verified) {
      return res.status(400).json({
        error: 'Email already verified'
      });
    }

    // Check rate limiting
    if (user.verificationCodeExpires && user.verificationCodeExpires > new Date()) {
      const timeLeft = Math.ceil((user.verificationCodeExpires - new Date()) / 1000 / 60);
      return res.status(429).json({
        error: `Please wait ${timeLeft} minutes before requesting a new code`
      });
    }

    // Generate new verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = verificationCode;
    user.verificationCodeExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    user.verificationCodeAttempts = 0;
    await user.save();

    // Send verification email using SendGrid for all users (resend - OTP only)
    try {
      if (user.organizationInfo?.type === 'organization') {
        // Get organization name for email-only verification
        let organizationName = 'Your Organization';
        if (user.organizationInfo?.organizationId) {
          try {
            const Organization = require('../models/Organization');
            const org = await Organization.findById(user.organizationInfo.organizationId);
            if (org) organizationName = org.name;
          } catch (error) {
            console.error('Error fetching organization:', error);
          }
        }

        // Use email-only verification for organizations (improved subject line)
        await twilioService.sendVerificationOTP({
          email: user.email,
          otp: verificationCode,
          organizationName: organizationName,
          expiryMinutes: 24 * 60 // 24 hours
        });
        console.log(`📧 Email-only verification OTP resent to: ${user.email}`);
      } else {
        // Use SendGrid verification for individual doctors too (improved subject line)
        await twilioService.sendVerificationOTP({
          email: user.email,
          otp: verificationCode,
          organizationName: `${user.name}'s Practice`,
          expiryMinutes: 24 * 60 // 24 hours
        });
        console.log(`📧 Individual doctor verification OTP resent to: ${user.email}`);
      }
    } catch (emailError) {
      console.error('Failed to resend verification email:', emailError);
      throw emailError; // Re-throw to trigger error response
    }

    res.json({
      message: 'Verification email sent successfully'
    });

  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      error: 'Failed to resend verification email',
      message: error.message
    });
  }
});

// GET /api/v1/auth/me - Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -refreshTokens -verificationCode')
      .populate('organizationInfo.organizationId', 'name type subscription');

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user: {
        ...user.toObject(),
        organizationInfo: user.organizationInfo ? {
          ...user.organizationInfo.toObject(),
          organizationId: user.organizationInfo?.organizationId?._id || user.organizationInfo?.organizationId
        } : null
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user information',
      message: error.message
    });
  }
});

// Password change is handled in /users/change-password route

// POST /api/v1/auth/forgot-password - Request password reset OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return res.status(400).json({
        error: 'Email or phone number is required'
      });
    }

    // Build query to find user by email or phone
    const query = { role: { $ne: 'patient' } };
    if (email) {
      query.email = email;
    } else if (phone) {
      query.phone = phone;
    }

    const user = await User.findOne(query);

    if (!user) {
      // Don't reveal if user exists
      return res.json({
        message: 'If the email/phone exists, a password reset code has been sent'
      });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordToken = otp;
    user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    // Get organization name for OTP
    let organizationName = 'MediIntel';
    if (user.organizationInfo?.organizationId) {
      try {
        const Organization = require('../models/Organization');
        const org = await Organization.findById(user.organizationInfo.organizationId);
        if (org) organizationName = org.name;
      } catch (error) {
        console.error('Error fetching organization:', error);
      }
    }

    // Send OTP via email/SMS with improved subject line
    try {
      await twilioService.sendOTP({
        email: user.email,
        phone: user.phone,
        otp: otp,
        purpose: 'password_reset',
        organizationName: organizationName,
        expiryMinutes: 10
      });
      console.log(`📧 Password reset OTP sent to ${user.email || user.phone}`);
    } catch (emailError) {
      console.error('Failed to send reset OTP:', emailError);
      // Don't fail the request if OTP sending fails
    }

    res.json({
      message: 'If the email/phone exists, a password reset code has been sent',
      otpSent: true
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      error: 'Failed to process password reset request',
      message: error.message
    });
  }
});

// POST /api/v1/auth/reset-password - Reset password with OTP
router.post('/reset-password', async (req, res) => {
  try {
    const { otp, newPassword, email, phone } = req.body;

    if (!otp || !newPassword) {
      return res.status(400).json({
        error: 'OTP and new password are required'
      });
    }

    if (!email && !phone) {
      return res.status(400).json({
        error: 'Email or phone number is required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters long'
      });
    }

    // Build query to find user by email or phone
    const query = { 
      role: { $ne: 'patient' },
      resetPasswordToken: otp,
      resetPasswordExpires: { $gt: new Date() }
    };
    
    if (email) {
      query.email = email;
    } else if (phone) {
      query.phone = phone;
    }

    const user = await User.findOne(query);

    if (!user) {
      return res.status(400).json({
        error: 'Invalid or expired OTP'
      });
    }

    // Update password (will be hashed by pre-save middleware)
    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.requirePasswordChange = false; // Reset password change requirement
    await user.save();

    // Clear all refresh tokens to force re-login
    user.refreshTokens = [];
    await user.save();

    // Send confirmation email
    try {
      let organizationName = 'MediIntel';
      if (user.organizationInfo?.organizationId) {
        try {
          const Organization = require('../models/Organization');
          const org = await Organization.findById(user.organizationInfo.organizationId);
          if (org) organizationName = org.name;
        } catch (error) {
          console.error('Error fetching organization:', error);
        }
      }

      await twilioService.sendEmail({
        to: user.email,
        subject: `${organizationName} - Your Password Has Been Reset`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border: 2px solid #4CAF50; border-radius: 10px; overflow: hidden;">
            <div style="background: #4CAF50; color: white; padding: 20px; text-align: center;">
              <h1 style="margin: 0;">🔐 Password Reset Successful</h1>
              <p style="margin: 5px 0; opacity: 0.9;">${organizationName}</p>
            </div>
            
            <div style="padding: 30px; background: #f9f9f9;">
              <h2 style="color: #333;">Hello ${user.name}!</h2>
              
              <p style="font-size: 16px; line-height: 1.6; color: #555;">
                Your password has been successfully reset. You can now login with your new password.
              </p>
              
              <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h4 style="color: #2e7d32; margin-top: 0;">🔒 Security Notice:</h4>
                <ul style="color: #2e7d32; margin: 0; padding-left: 20px;">
                  <li>All existing sessions have been logged out</li>
                  <li>You'll need to login again with your new password</li>
                  <li>If you didn't make this change, contact support immediately</li>
                </ul>
              </div>
              
              <div style="text-align: center; margin: 20px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="background: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                  Login Now
                </a>
              </div>
            </div>
            
            <div style="background: #333; color: white; padding: 15px; text-align: center;">
              <p style="margin: 0; font-size: 12px;">
                ${organizationName} - Secure Password Management
              </p>
            </div>
          </div>
        `
      });
      console.log(`📧 Password reset confirmation sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send confirmation email:', emailError);
    }

    res.json({
      message: 'Password reset successful. Please login with your new password.'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      error: 'Failed to reset password',
      message: error.message
    });
  }
});

module.exports = router;