const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // ========== BASIC INFORMATION ==========
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },

  // ========== ROLE MANAGEMENT (Doctor/Admin Only) ==========
  role: {
    type: String,
    enum: ['doctor', 'admin', 'nurse', 'receptionist'],
    default: 'doctor',
    required: [true, 'Role is required']
  },

  // ========== PROFESSIONAL INFORMATION ==========
  professionalInfo: {
    medicalLicenseNumber: {
      type: String,
      required: function() {
        // Check if this is a doctor and individual practitioner
        const orgType = this.organizationInfo && this.organizationInfo.type ? this.organizationInfo.type : 'individual';
        return this.role === 'doctor' && orgType === 'individual';
      },
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true
    },
    specializations: {
      primary: {
        type: String,
        required: function() {
          // Check if this is a doctor and individual practitioner
          const orgType = this.organizationInfo && this.organizationInfo.type ? this.organizationInfo.type : 'individual';
          return this.role === 'doctor' && orgType === 'individual';
        },
        trim: true
      },
      secondary: [{
        type: String,
        trim: true
      }]
    },
    experience: {
      type: Number,
      min: [0, 'Experience cannot be negative'],
      max: [60, 'Experience cannot exceed 60 years'],
      required: function() {
        // Check if this is a doctor and individual practitioner
        const orgType = this.organizationInfo && this.organizationInfo.type ? this.organizationInfo.type : 'individual';
        return this.role === 'doctor' && orgType === 'individual';
      }
    },
    qualifications: [{
      degree: {
        type: String,
        required: true,
        trim: true
      },
      institution: {
        type: String,
        required: true,
        trim: true
      },
      year: {
        type: Number,
        min: 1950,
        max: new Date().getFullYear()
      },
      verificationStatus: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending'
      }
    }],
    languages: [{
      type: String,
      trim: true,
      lowercase: true
    }],
    consultationFees: {
      inPerson: {
        type: Number,
        min: [0, 'Fee cannot be negative'],
        max: [50000, 'Fee cannot exceed ₹50,000']
      },
      video: {
        type: Number,
        min: [0, 'Fee cannot be negative'],
        max: [50000, 'Fee cannot exceed ₹50,000']
      },
      homeVisit: {
        type: Number,
        min: [0, 'Fee cannot be negative'],
        max: [100000, 'Fee cannot exceed ₹1,00,000']
      }
    },
    about: {
      type: String,
      maxlength: [1000, 'About section cannot exceed 1000 characters'],
      trim: true
    }
  },

  // ========== PRACTICE INFORMATION ==========
  practiceInfo: {
    clinicName: {
      type: String,
      trim: true,
      maxlength: [200, 'Clinic name cannot exceed 200 characters']
    },
    address: {
      street: {
        type: String,
        trim: true,
        maxlength: [200, 'Street address cannot exceed 200 characters']
      },
      city: {
        type: String,
        trim: true,
        maxlength: [50, 'City name cannot exceed 50 characters']
      },
      state: {
        type: String,
        trim: true,
        maxlength: [50, 'State name cannot exceed 50 characters']
      },
      pincode: {
        type: String,
        match: [/^[1-9][0-9]{5}$/, 'Please enter a valid 6-digit pincode']
      },
      landmark: {
        type: String,
        trim: true,
        maxlength: [100, 'Landmark cannot exceed 100 characters']
      },
      coordinates: {
        latitude: {
          type: Number,
          min: [-90, 'Latitude must be between -90 and 90'],
          max: [90, 'Latitude must be between -90 and 90']
        },
        longitude: {
          type: Number,
          min: [-180, 'Longitude must be between -180 and 180'],
          max: [180, 'Longitude must be between -180 and 180']
        }
      }
    },
    workingHours: {
      monday: {
        isWorking: { type: Boolean, default: true },
        start: {
          type: String,
          match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please use HH:MM format'],
          default: '09:00'
        },
        end: {
          type: String,
          match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please use HH:MM format'],
          default: '18:00'
        }
      },
      tuesday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
      },
      wednesday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
      },
      thursday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
      },
      friday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
      },
      saturday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '14:00' }
      },
      sunday: {
        isWorking: { type: Boolean, default: false },
        start: { type: String, default: '10:00' },
        end: { type: String, default: '14:00' }
      }
    },
    appointmentSettings: {
      slotDuration: {
        type: Number,
        enum: [15, 30, 45, 60],
        default: 30
      },
      bufferTime: {
        type: Number,
        enum: [0, 5, 10, 15],
        default: 5
      },
      advanceBookingDays: {
        type: Number,
        min: 1,
        max: 90,
        default: 30
      },
      sameDayBooking: {
        type: Boolean,
        default: true
      }
    }
  },

  // ========== ORGANIZATION ASSOCIATION ==========
  organizationInfo: {
    type: {
      type: String,
      enum: ['individual', 'organization'],
      default: 'individual',
      required: true
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: false, // Will be set after organization is created
      default: null
    },
    organizationRole: {
      type: String,
      enum: ['super_admin', 'admin', 'doctor', 'nurse', 'receptionist'],
      required: function() {
        // Check if this is an organization user
        const orgType = this.organizationInfo && this.organizationInfo.type ? this.organizationInfo.type : null;
        return orgType === 'organization';
      }
    },
    permissions: [{
      type: String,
      enum: [
        'user_management',
        'billing_management', 
        'settings_management',
        'patient_management',
        'appointment_management',
        'ai_features',
        'analytics_view'
      ]
    }],
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    invitedAt: Date,
    joinedAt: Date,
    invitationStatus: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired'],
      default: 'pending'
    }
  },

  // ========== ACCOUNT STATUS ==========
  isActive: {
    type: Boolean,
    default: true
  },
  userStatus: {
    type: String,
    enum: ['invited', 'active', 'inactive', 'suspended'],
    default: 'active'
  },
  statusChangedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  statusChangedAt: {
    type: Date,
    default: Date.now
  },
  temporaryPassword: {
    type: String,
    default: null
  },
  verified: {
    type: Boolean,
    default: false
  },
  verificationCode: {
    type: String,
    default: null
  },
  verificationCodeExpires: {
    type: Date,
    default: null
  },
  verificationCodeAttempts: {
    type: Number,
    default: 0,
    max: 5
  },
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpires: {
    type: Date,
    default: null
  },
  lastLogin: {
    type: Date,
    default: null
  },
  
  requirePasswordChange: {
    type: Boolean,
    default: false
  },
  
  loginHistory: [{
    loginTime: {
      type: Date,
      default: Date.now
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    location: {
      type: String,
      default: null
    },
    device: {
      type: String,
      default: null
    },
    success: {
      type: Boolean,
      default: true
    }
  }],
  phone: {
    type: String,
    match: [/^[6-9]\d{9}$/, 'Please provide a valid Indian mobile number']
  },
  age: {
    type: Number,
    min: [1, 'Age cannot be less than 1'],
    max: [120, 'Age cannot exceed 120']
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say']
  },
  address: {
    type: String,
    maxlength: [500, 'Address cannot exceed 500 characters']
  },
  emergencyContact: {
    type: String,
    maxlength: [200, 'Emergency contact cannot exceed 200 characters']
  },
  medicalHistory: [{
    type: String,
    trim: true
  }],

  // ========== BASIC SETTINGS (Phase 1) ==========
  basicSettings: {
    emailNotifications: {
      type: Boolean,
      default: true
    },
    smsNotifications: {
      type: Boolean,
      default: true
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'ta', 'te', 'bn', 'gu', 'mr', 'kn'],
      default: 'en'
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata'
    },
    dateFormat: {
      type: String,
      enum: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'],
      default: 'DD/MM/YYYY'
    },
    timeFormat: {
      type: String,
      enum: ['12', '24'],
      default: '12'
    }
  },

  // ========== PROFILE MEDIA ==========
  profileMedia: {
    profilePhoto: {
      url: String,
      publicId: String, // For cloud storage
      uploadedAt: Date
    },
    clinicPhotos: [{
      url: String,
      publicId: String,
      caption: String,
      uploadedAt: Date
    }]
  },

  // ========== SECURITY ==========
  refreshTokens: [{
    token: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 604800 // 7 days
    },
    deviceInfo: {
      userAgent: String,
      ipAddress: String,
      platform: String
    }
  }],

  // ========== SUBSCRIPTION & BILLING (Phase 1 Basic) ==========
  subscriptionInfo: {
    currentPlan: {
      type: String,
      enum: ['free_trial', 'individual', 'starter', 'professional', 'enterprise', 'organization_member'],
      default: 'free_trial'
    },
    trialStartDate: {
      type: Date,
      default: Date.now
    },
    trialEndDate: {
      type: Date,
      default: function() {
        const date = new Date();
        date.setMonth(date.getMonth() + 3); // 3 months trial
        return date;
      }
    },
    isTrialActive: {
      type: Boolean,
      default: true
    },
    pricingModel: {
      type: String,
      enum: ['commission', 'subscription'],
      default: 'commission'
    }
  },

  // ========== ANALYTICS & TRACKING ==========
  analytics: {
    totalAppointments: {
      type: Number,
      default: 0
    },
    completedAppointments: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    lastActive: Date
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.refreshTokens;
      delete ret.verificationCode;
      delete ret.__v;
      return ret;
    }
  }
});

// ========== INDEXES ==========
// userSchema.index({ email: 1 }, { unique: true });
// userSchema.index({ 'professionalInfo.medicalLicenseNumber': 1 }, { unique: true, sparse: true });
userSchema.index({ 'organizationInfo.organizationId': 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'practiceInfo.address.city': 1, 'professionalInfo.specializations.primary': 1 });
userSchema.index({ verified: 1, isActive: 1 });

// ========== PRE-SAVE MIDDLEWARE ==========
userSchema.pre('save', async function(next) {
  // Hash password if modified
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Set default permissions based on role
userSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('role') || this.isModified('organizationInfo.organizationRole')) {
    this.organizationInfo.permissions = this.getDefaultPermissions();
  }
  next();
});

// ========== INSTANCE METHODS ==========
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getDefaultPermissions = function() {
  const role = this.organizationInfo?.organizationRole || this.role;
  
  const permissionMap = {
    super_admin: [
      'user_management', 'billing_management', 'settings_management',
      'patient_management', 'appointment_management', 'ai_features', 'analytics_view'
    ],
    admin: [
      'user_management', 'settings_management', 'patient_management',
      'appointment_management', 'ai_features', 'analytics_view'
    ],
    doctor: [
      'patient_management', 'appointment_management', 'ai_features'
    ],
    nurse: [
      'patient_management', 'appointment_management'
    ],
    receptionist: [
      'appointment_management'
    ]
  };
  
  return permissionMap[role] || [];
};

userSchema.methods.hasPermission = function(permission) {
  return this.organizationInfo?.permissions?.includes(permission) || false;
};

userSchema.methods.isTrialExpired = function() {
  return this.subscriptionInfo.trialEndDate < new Date();
};

userSchema.methods.getDaysLeftInTrial = function() {
  const now = new Date();
  const trialEnd = this.subscriptionInfo.trialEndDate;
  const diffTime = trialEnd - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// ========== STATIC METHODS ==========
userSchema.statics.findActiveDoctor = function(doctorId) {
  return this.findOne({
    _id: doctorId,
    role: 'doctor',
    isActive: true,
    verified: true
  });
};

userSchema.statics.findDoctorsBySpecialty = function(specialty, city) {
  const query = {
    role: 'doctor',
    isActive: true,
    verified: true,
    'professionalInfo.specializations.primary': new RegExp(specialty, 'i')
  };
  
  if (city) {
    query['practiceInfo.address.city'] = new RegExp(city, 'i');
  }
  
  return this.find(query)
    .select('-password -refreshTokens -verificationCode')
    .sort({ 'analytics.averageRating': -1, 'analytics.totalReviews': -1 });
};

userSchema.statics.findAvailableDoctors = function(date, specialties = []) {
  const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
  
  const query = {
    role: 'doctor',
    isActive: true,
    verified: true,
    [`practiceInfo.workingHours.${dayOfWeek}.isWorking`]: true
  };
  
  if (specialties.length > 0) {
    query['professionalInfo.specializations.primary'] = { $in: specialties };
  }
  
  return this.find(query)
    .select('-password -refreshTokens -verificationCode')
    .sort({ 'analytics.averageRating': -1 });
};

// ========== VIRTUAL FIELDS ==========
userSchema.virtual('fullName').get(function() {
  return this.name;
});

userSchema.virtual('isIndividualPractitioner').get(function() {
  return this.organizationInfo.type === 'individual';
});

userSchema.virtual('displaySpecialty').get(function() {
  if (this.professionalInfo?.specializations?.primary) {
    return this.professionalInfo.specializations.primary;
  }
  return 'General Practitioner';
});

userSchema.virtual('trialStatus').get(function() {
  if (!this.subscriptionInfo.isTrialActive) return 'inactive';
  if (this.isTrialExpired()) return 'expired';
  return 'active';
});

module.exports = mongoose.model('User', userSchema);