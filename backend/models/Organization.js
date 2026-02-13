const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  // ========== BASIC INFORMATION ==========
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    minlength: [2, 'Organization name must be at least 2 characters'],
    maxlength: [200, 'Organization name cannot exceed 200 characters']
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: [150, 'Display name cannot exceed 150 characters'],
    default: function() {
      return this.name;
    }
  },
  type: {
    type: String,
    enum: ['clinic', 'hospital', 'nursing_home', 'diagnostic_center', 'dental_clinic', 'eye_clinic'],
    required: [true, 'Organization type is required']
  },
  
  // ========== REGISTRATION DETAILS ==========
  registrationInfo: {
    businessLicense: {
      type: String,
      trim: true,
      uppercase: true
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST number format']
    },
    medicalCouncilRegistration: {
      type: String,
      trim: true,
      uppercase: true
    },
    establishedYear: {
      type: Number,
      min: [1900, 'Establishment year cannot be before 1900'],
      max: [new Date().getFullYear(), 'Establishment year cannot be in the future']
    },
    accreditations: [{
      name: String,
      issuedBy: String,
      issuedDate: Date,
      expiryDate: Date,
      certificateUrl: String
    }]
  },

  // ========== CONTACT INFORMATION ==========
  contactInfo: {
    email: {
      type: String,
      required: [true, 'Contact email is required'],
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address'
      ]
    },
    phone: {
      primary: {
        type: String,
        required: [true, 'Primary phone number is required'],
        match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number']
      },
      secondary: {
        type: String,
        match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number']
      },
      landline: {
        type: String,
        match: [/^[0-9]{2,4}-[0-9]{6,8}$/, 'Invalid landline format (use STD-Number)']
      },
      emergency: {
        type: String,
        match: [/^[6-9]\d{9}$/, 'Invalid emergency contact number']
      }
    },
    address: {
      street: {
        type: String,
        required: [true, 'Street address is required'],
        trim: true,
        maxlength: [300, 'Street address cannot exceed 300 characters']
      },
      area: {
        type: String,
        trim: true,
        maxlength: [100, 'Area name cannot exceed 100 characters']
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        maxlength: [50, 'City name cannot exceed 50 characters']
      },
      state: {
        type: String,
        required: [true, 'State is required'],
        trim: true,
        maxlength: [50, 'State name cannot exceed 50 characters']
      },
      pincode: {
        type: String,
        required: [true, 'Pincode is required'],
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
    website: {
      type: String,
      trim: true,
      match: [/^https?:\/\/.+\..+/, 'Please enter a valid website URL']
    },
    socialMedia: {
      facebook: String,
      instagram: String,
      twitter: String,
      linkedin: String
    }
  },

  // ========== ORGANIZATION DETAILS ==========
  organizationDetails: {
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    services: [{
      type: String,
      trim: true,
      maxlength: [100, 'Service name cannot exceed 100 characters']
    }],
    specializations: [{
      type: String,
      trim: true,
      maxlength: [100, 'Specialization cannot exceed 100 characters']
    }],
    facilities: [{
      name: String,
      description: String,
      isAvailable: { type: Boolean, default: true }
    }],
    capacity: {
      totalBeds: {
        type: Number,
        min: 0,
        max: 10000
      },
      icuBeds: {
        type: Number,
        min: 0
      },
      emergencyBeds: {
        type: Number,
        min: 0
      },
      operationTheaters: {
        type: Number,
        min: 0
      },
      parkingSpaces: {
        type: Number,
        min: 0
      }
    },
    operatingHours: {
      monday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '20:00' }
      },
      tuesday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '20:00' }
      },
      wednesday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '20:00' }
      },
      thursday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '20:00' }
      },
      friday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '20:00' }
      },
      saturday: {
        isOpen: { type: Boolean, default: true },
        start: { type: String, default: '08:00' },
        end: { type: String, default: '18:00' }
      },
      sunday: {
        isOpen: { type: Boolean, default: false },
        start: { type: String, default: '10:00' },
        end: { type: String, default: '16:00' }
      }
    },
    emergencyServices: {
      available24x7: { type: Boolean, default: false },
      ambulanceService: { type: Boolean, default: false },
      emergencyContact: String
    }
  },

  // ========== SUBSCRIPTION MANAGEMENT ==========
  subscription: {
    plan: {
      type: String,
      enum: ['starter', 'professional', 'enterprise', 'custom'],
      default: 'starter',
      required: true
    },
    seats: {
      total: {
        type: Number,
        required: true,
        min: [1, 'At least 1 seat is required'],
        max: [1000, 'Maximum 1000 seats allowed'],
        default: 1
      },
      used: {
        type: Number,
        default: 0,
        min: 0
      },
      available: {
        type: Number,
        default: function() {
          return this.subscription.seats.total - this.subscription.seats.used;
        }
      }
    },
    status: {
      type: String,
      enum: ['trial', 'active', 'suspended', 'cancelled', 'expired'],
      default: 'trial',
      required: true
    },
    trialInfo: {
      startDate: {
        type: Date,
        default: Date.now
      },
      endDate: {
        type: Date,
        default: function() {
          const date = new Date();
          date.setMonth(date.getMonth() + 3); // 3 months trial
          return date;
        }
      },
      isActive: {
        type: Boolean,
        default: true
      }
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'quarterly', 'annually'],
      default: 'monthly'
    },
    pricing: {
      planCost: {
        type: Number,
        default: 0
      },
      perSeatCost: {
        type: Number,
        default: 0
      },
      totalCost: {
        type: Number,
        default: 0
      },
      currency: {
        type: String,
        default: 'INR'
      }
    },
    features: {
      maxAppointmentsPerMonth: {
        type: Number,
        default: 200
      },
      aiFeaturesEnabled: {
        type: Boolean,
        default: false
      },
      prioritySupport: {
        type: Boolean,
        default: false
      },
      customBranding: {
        type: Boolean,
        default: false
      },
      analyticsEnabled: {
        type: Boolean,
        default: false
      },
      apiAccess: {
        type: Boolean,
        default: false
      }
    }
  },

  // ========== ADMINISTRATIVE ==========
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
  },
  admins: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['super_admin', 'admin'],
      default: 'admin'
    },
    addedAt: {
      type: Date,
      default: Date.now
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],

  // ========== ORGANIZATION SETTINGS ==========
  settings: {
    general: {
      defaultLanguage: {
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
    appointments: {
      defaultSlotDuration: {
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
      allowSameDayBooking: {
        type: Boolean,
        default: true
      },
      autoConfirmAppointments: {
        type: Boolean,
        default: false
      },
      sendReminders: {
        type: Boolean,
        default: true
      },
      reminderTimings: {
        email: { type: Number, default: 24 }, // hours before
        sms: { type: Number, default: 2 } // hours before
      }
    },
    notifications: {
      emailNotifications: {
        type: Boolean,
        default: true
      },
      smsNotifications: {
        type: Boolean,
        default: true
      },
      whatsappNotifications: {
        type: Boolean,
        default: false
      },
      pushNotifications: {
        type: Boolean,
        default: true
      }
    },
    privacy: {
      dataRetentionPeriod: {
        type: Number,
        default: 2555, // 7 years in days
        min: 365 // minimum 1 year
      },
      allowDataExport: {
        type: Boolean,
        default: true
      },
      requireConsentForMarketing: {
        type: Boolean,
        default: true
      }
    }
  },

  // ========== BRANDING ==========
  branding: {
    logo: {
      url: String,
      publicId: String, // For cloud storage
      uploadedAt: Date
    },
    favicon: {
      url: String,
      publicId: String,
      uploadedAt: Date
    },
    colorScheme: {
      primary: {
        type: String,
        default: '#3B82F6'
      },
      secondary: {
        type: String,
        default: '#64748B'
      },
      accent: {
        type: String,
        default: '#10B981'
      }
    },
    customDomain: {
      type: String,
      trim: true,
      lowercase: true
    }
  },

  // ========== PRACTICE SETTINGS ==========
  practiceSettings: {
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
    },
    workingHours: {
      monday: {
        isWorking: { type: Boolean, default: true },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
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
    }
  },

  // ========== STATUS & VERIFICATION ==========
  isActive: {
    type: Boolean,
    default: true
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'suspended'],
    default: 'pending'
  },
  verificationDate: Date,
  verificationNotes: String,

  // ========== ANALYTICS & METRICS ==========
  analytics: {
    totalStaff: {
      type: Number,
      default: 0
    },
    totalDoctors: {
      type: Number,
      default: 0
    },
    totalAppointments: {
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
    lastActivity: Date,
    monthlyStats: {
      appointmentsThisMonth: { type: Number, default: 0 },
      revenueThisMonth: { type: Number, default: 0 },
      newPatientsThisMonth: { type: Number, default: 0 }
    }
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// ========== INDEXES ==========
organizationSchema.index({ 'createdBy': 1 });
organizationSchema.index({ 'admins.userId': 1 });
organizationSchema.index({ 'subscription.status': 1 });
organizationSchema.index({ type: 1, 'contactInfo.address.city': 1 });
organizationSchema.index({ verificationStatus: 1, isActive: 1 });
organizationSchema.index({ 'contactInfo.email': 1 }, { unique: true });
organizationSchema.index({ name: 1, 'contactInfo.address.city': 1 });

// ========== PRE-SAVE MIDDLEWARE ==========
organizationSchema.pre('save', function(next) {
  // Update available seats
  if (this.isModified('subscription.seats')) {
    this.subscription.seats.available = this.subscription.seats.total - this.subscription.seats.used;
  }
  
  // Set display name if not provided
  if (!this.displayName) {
    this.displayName = this.name;
  }
  
  // Update analytics last activity
  this.analytics.lastActivity = new Date();
  
  next();
});

// ========== INSTANCE METHODS ==========
organizationSchema.methods.hasAvailableSeats = function() {
  return this.subscription.seats.used < this.subscription.seats.total;
};

organizationSchema.methods.getAvailableSeats = function() {
  return Math.max(0, this.subscription.seats.total - this.subscription.seats.used);
};

organizationSchema.methods.addUser = function() {
  if (this.hasAvailableSeats()) {
    this.subscription.seats.used += 1;
    this.analytics.totalStaff += 1;
    return true;
  }
  return false;
};

organizationSchema.methods.removeUser = function() {
  if (this.subscription.seats.used > 0) {
    this.subscription.seats.used -= 1;
    this.analytics.totalStaff = Math.max(0, this.analytics.totalStaff - 1);
    return true;
  }
  return false;
};

organizationSchema.methods.isTrialActive = function() {
  return this.subscription.status === 'trial' && 
         this.subscription.trialInfo.isActive && 
         this.subscription.trialInfo.endDate > new Date();
};

organizationSchema.methods.getDaysLeftInTrial = function() {
  if (this.subscription.status !== 'trial') return 0;
  
  const now = new Date();
  const trialEnd = this.subscription.trialInfo.endDate;
  const diffTime = trialEnd - now;
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
};

organizationSchema.methods.isAdmin = function(userId) {
  return this.admins.some(admin => admin.userId.toString() === userId.toString());
};

organizationSchema.methods.isSuperAdmin = function(userId) {
  const admin = this.admins.find(admin => admin.userId.toString() === userId.toString());
  return admin && admin.role === 'super_admin';
};

organizationSchema.methods.canAddMoreSeats = function() {
  return this.subscription.seats.total < 1000; // Maximum allowed seats
};

organizationSchema.methods.updateMonthlyStats = function(appointmentCount, revenue, newPatients) {
  this.analytics.monthlyStats.appointmentsThisMonth += appointmentCount || 0;
  this.analytics.monthlyStats.revenueThisMonth += revenue || 0;
  this.analytics.monthlyStats.newPatientsThisMonth += newPatients || 0;
};

// ========== STATIC METHODS ==========
organizationSchema.statics.findByAdmin = function(userId) {
  return this.find({
    'admins.userId': userId,
    isActive: true
  });
};

// Static method to safely add admin (ensures user exists)
organizationSchema.statics.addAdminSafely = async function(organizationId, userId, role = 'admin') {
  const User = require('./User');
  
  // Check if user exists
  const user = await User.findById(userId);
  if (!user) {
    throw new Error(`User with ID ${userId} does not exist. Cannot add as organization admin.`);
  }
  
  // Update organization to add admin
  const result = await this.findByIdAndUpdate(
    organizationId,
    {
      $addToSet: {
        admins: {
          userId: userId,
          role: role,
          addedAt: new Date()
        }
      }
    },
    { new: true }
  );
  
  return result;
};

organizationSchema.statics.findActiveOrganizations = function(city, type) {
  const query = {
    isActive: true,
    verificationStatus: 'verified'
  };
  
  if (city) {
    query['contactInfo.address.city'] = new RegExp(city, 'i');
  }
  
  if (type) {
    query.type = type;
  }
  
  return this.find(query)
    .sort({ 'analytics.averageRating': -1, 'analytics.totalReviews': -1 });
};

organizationSchema.statics.findTrialExpiring = function(days = 7) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() + days);
  
  return this.find({
    'subscription.status': 'trial',
    'subscription.trialInfo.isActive': true,
    'subscription.trialInfo.endDate': { $lte: cutoffDate },
    isActive: true
  });
};

// ========== VIRTUAL FIELDS ==========
organizationSchema.virtual('seatUtilization').get(function() {
  if (this.subscription.seats.total === 0) return 0;
  return Math.round((this.subscription.seats.used / this.subscription.seats.total) * 100);
});

organizationSchema.virtual('fullAddress').get(function() {
  const addr = this.contactInfo.address;
  return `${addr.street}, ${addr.area ? addr.area + ', ' : ''}${addr.city}, ${addr.state} - ${addr.pincode}`;
});

organizationSchema.virtual('isTrialExpiring').get(function() {
  return this.getDaysLeftInTrial() <= 7;
});

organizationSchema.virtual('primaryContact').get(function() {
  return {
    email: this.contactInfo.email,
    phone: this.contactInfo.phone.primary
  };
});

module.exports = mongoose.model('Organization', organizationSchema);
