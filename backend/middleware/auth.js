const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT access token
const generateAccessToken = (payload) => {
  const secret = process.env.JWT_SECRET || 'mediintel-default-secret-key-for-development';
  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRE || '15m'
  });
};

// Generate JWT refresh token
const generateRefreshToken = (payload) => {
  const secret = process.env.JWT_REFRESH_SECRET || 'mediintel-default-refresh-secret-key-for-development';
  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d'
  });
};

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (!token) {
      console.log('🚫 Auth failed: No token provided for', req.path);
      return res.status(401).json({
        error: 'Access token required'
      });
    }
    
    const secret = process.env.JWT_SECRET || 'mediintel-default-secret-key-for-development';
    const decoded = jwt.verify(token, secret);
    
    // Get user from database to ensure user still exists and is active
    try {
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user || !user.isActive) {
        console.log('🚫 Auth failed: User not found or inactive', decoded.userId);
        return res.status(401).json({
          error: 'User not found or inactive'
        });
      }

      // Check user status
      if (user.userStatus === 'inactive') {
        console.log('🚫 Auth failed: User marked as inactive', decoded.userId);
        return res.status(401).json({
          error: 'Your account has been deactivated. Please contact your organization administrator.',
          code: 'ACCOUNT_INACTIVE'
        });
      }

      if (user.userStatus === 'suspended') {
        console.log('🚫 Auth failed: User account suspended', decoded.userId);
        return res.status(401).json({
          error: 'Your account has been suspended. Please contact support.',
          code: 'ACCOUNT_SUSPENDED'
        });
      }
      
      req.user = user;
    } catch (dbError) {
      // In demo mode, create a mock user
      if (decoded.userId && decoded.userId.startsWith('demo-')) {
        req.user = {
          _id: decoded.userId,
          role: decoded.role || 'patient',
          isActive: true,
          toJSON: () => ({
            _id: decoded.userId,
            role: decoded.role || 'patient'
          })
        };
      } else {
        return res.status(401).json({
          error: 'User not found'
        });
      }
    }
    
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Access token expired'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid access token'
      });
    }
    
    return res.status(500).json({
      error: 'Token verification failed'
    });
  }
};

// Middleware to check if user is verified
const requireVerification = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required'
    });
  }
  
  if (!req.user.verified) {
    return res.status(403).json({
      error: 'Email verification required',
      message: 'Please verify your email address before accessing this resource'
    });
  }
  
  next();
};

// Middleware to authorize specific roles
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: roles,
        current: req.user.role
      });
    }
    
    next();
  };
};

// Middleware to authorize resource owner or specific roles
const authorizeOwnerOrRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }
    
    // Check if user is the owner of the resource
    const resourceUserId = req.params.userId || req.params.patientId || req.body.patientId;
    const isOwner = resourceUserId && req.user._id.toString() === resourceUserId.toString();
    
    // Check if user has required role
    const hasRole = roles.includes(req.user.role);
    
    if (!isOwner && !hasRole) {
      return res.status(403).json({
        error: 'Access denied - must be resource owner or have required role',
        required: roles
      });
    }
    
    next();
  };
};

// Middleware to check if user is a doctor
const requireDoctor = authorizeRoles('doctor', 'admin');

// Middleware to check if user is a patient
const requirePatient = authorizeRoles('patient', 'admin');

// Middleware to check if user is an admin
const requireAdmin = authorizeRoles('admin');

// Middleware to allow patients to access their own data or doctors/admins to access any data
const requirePatientOrMedical = authorizeOwnerOrRoles('doctor', 'admin');

// Verify refresh token
const verifyRefreshToken = async (refreshToken) => {
  try {
    const secret = process.env.JWT_REFRESH_SECRET || 'mediintel-default-refresh-secret-key-for-development';
    const decoded = jwt.verify(refreshToken, secret);
    
    // Check if refresh token exists in user's token array
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      const error = new Error('User not found or inactive');
      error.code = 'USER_NOT_FOUND';
      throw error;
    }
    
    const tokenExists = user.refreshTokens.some(
      tokenObj => tokenObj.token === refreshToken
    );
    
    if (!tokenExists) {
      throw new Error('Invalid refresh token');
    }
    
    return { userId: decoded.userId, user };
  } catch (error) {
    throw error;
  }
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token) {
      const secret = process.env.JWT_SECRET || 'mediintel-default-secret-key-for-development';
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // Ignore token errors in optional auth
    next();
  }
};

// Middleware to require organization admin role
const requireOrganizationAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // System admins always have access
    if (user.role === 'admin') {
      return next();
    }
    
    // Check if user is organization admin
    const isOrgAdmin = user.organizationInfo?.organizationRole === 'super_admin' || 
                      user.organizationInfo?.organizationRole === 'admin';
    
    if (!isOrgAdmin) {
      return res.status(403).json({ 
        error: 'Access denied. Organization admin privileges required.' 
      });
    }
    
    next();
  } catch (error) {
    console.error('Organization admin check error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  authenticateToken,
  authorizeRoles,
  authorizeOwnerOrRoles,
  requireDoctor,
  requirePatient,
  requireAdmin,
  requirePatientOrMedical,
  verifyRefreshToken,
  optionalAuth,
  requireVerification,
  requireOrganizationAdmin
};