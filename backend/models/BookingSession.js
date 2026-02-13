const mongoose = require('mongoose');

const bookingSessionSchema = new mongoose.Schema({
  // ========== SESSION IDENTIFICATION ==========
  sessionId: {
    type: String,
    required: [true, 'Session ID is required'],
    uppercase: true
  },
  
  // ========== SESSION STATUS ==========
  status: {
    type: String,
    enum: ['started', 'in_progress', 'completed', 'abandoned', 'expired'],
    default: 'started',
    required: true
  },
  
  currentStep: {
    type: Number,
    min: 1,
    max: 6,
    default: 1,
    required: true
  },
  
  // ========== SESSION DATA ==========
  sessionData: {
    // Step 1: Patient Information
    patientInfo: {
      firstName: {
        type: String,
        trim: true,
        maxlength: [50, 'First name cannot exceed 50 characters']
      },
      lastName: {
        type: String,
        trim: true,
        maxlength: [50, 'Last name cannot exceed 50 characters']
      },
      age: {
        type: Number,
        min: [0, 'Age cannot be negative'],
        max: [150, 'Age cannot exceed 150']
      },
      gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer_not_to_say'],
        lowercase: true
      },
      phone: {
        type: String,
        match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number']
      },
      email: {
        type: String,
        lowercase: true,
        trim: true,
        match: [
          /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
          'Please enter a valid email address'
        ]
      },
      emergencyContact: {
        name: {
          type: String,
          trim: true,
          maxlength: [100, 'Emergency contact name cannot exceed 100 characters']
        },
        phone: {
          type: String,
          match: [/^[6-9]\d{9}$/, 'Please enter a valid emergency contact number']
        },
        relation: {
          type: String,
          enum: ['spouse', 'parent', 'child', 'sibling', 'friend', 'other'],
          lowercase: true
        }
      },
      preferredLanguage: {
        type: String,
        enum: ['en', 'hi', 'ta', 'te', 'bn', 'gu', 'mr', 'kn'],
        default: 'en'
      }
    },
    
    // Step 2: Symptoms
    symptoms: {
      description: {
        type: String,
        trim: true,
        maxlength: [2000, 'Symptoms description cannot exceed 2000 characters']
      },
      selectedCategories: [{
        type: String,
        enum: [
          'general', 'respiratory', 'cardiovascular', 'neurological',
          'gastrointestinal', 'sensory', 'musculoskeletal', 'dermatological',
          'genitourinary', 'endocrine', 'psychiatric', 'other'
        ]
      }],
      specificSymptoms: [String],
      severity: {
        type: Number,
        min: [1, 'Severity must be between 1 and 10'],
        max: [10, 'Severity must be between 1 and 10']
      },
      duration: {
        type: String,
        enum: [
          'less_than_1_hour', '1_to_6_hours', '6_to_24_hours',
          '1_to_3_days', '4_to_7_days', '1_to_4_weeks',
          '1_to_6_months', 'more_than_6_months'
        ]
      },
      additionalInfo: {
        type: String,
        trim: true,
        maxlength: [1000, 'Additional information cannot exceed 1000 characters']
      },
      currentMedications: {
        type: String,
        trim: true,
        maxlength: [500, 'Current medications cannot exceed 500 characters']
      },
      allergies: [{
        allergen: String,
        reaction: String,
        severity: {
          type: String,
          enum: ['mild', 'moderate', 'severe', 'life_threatening']
        }
      }],
      chronicConditions: [String]
    },
    
    // Step 3: Doctor Selection
    doctorSelection: {
      selectedDoctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      searchCriteria: {
        specialty: String,
        city: String,
        maxDistance: Number,
        minRating: Number,
        maxFees: Number
      },
      viewedDoctors: [{
        doctorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        viewedAt: {
          type: Date,
          default: Date.now
        },
        viewDuration: Number // in seconds
      }],
      aiRecommendations: [{
        doctorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        specialty: String,
        confidence: {
          type: Number,
          min: 0,
          max: 1
        },
        reasoning: String
      }]
    },
    
    // Step 4: Appointment Scheduling
    scheduling: {
      preferredDate: Date,
      timeWindow: {
        type: String,
        enum: ['morning', 'afternoon', 'evening', 'flexible']
      },
      appointmentType: {
        type: String,
        enum: ['in_person', 'video_consultation', 'home_visit', 'phone_consultation'],
        default: 'in_person'
      },
      urgency: {
        type: String,
        enum: ['routine', 'urgent', 'emergency'],
        default: 'routine'
      },
      selectedTimeSlot: {
        date: Date,
        startTime: String,
        endTime: String,
        duration: Number
      },
      availableSlots: [{
        date: Date,
        startTime: String,
        endTime: String,
        duration: Number,
        isAvailable: Boolean
      }],
      schedulingNotes: {
        type: String,
        maxlength: [500, 'Scheduling notes cannot exceed 500 characters']
      }
    },
    
    // Step 5: Review and Documents
    review: {
      documentsUploaded: [{
        filename: String,
        originalName: String,
        mimeType: String,
        size: Number,
        url: String,
        publicId: String,
        category: {
          type: String,
          enum: ['prescription', 'lab_report', 'x_ray', 'scan', 'insurance', 'other'],
          default: 'other'
        },
        description: String,
        uploadedAt: {
          type: Date,
          default: Date.now
        }
      }],
      termsAccepted: {
        type: Boolean,
        default: false
      },
      privacyPolicyAccepted: {
        type: Boolean,
        default: false
      },
      marketingConsent: {
        type: Boolean,
        default: false
      },
      reviewNotes: {
        type: String,
        maxlength: [1000, 'Review notes cannot exceed 1000 characters']
      },
      estimatedFees: {
        consultationFee: Number,
        additionalCharges: Number,
        total: Number,
        currency: { type: String, default: 'INR' }
      }
    },
    
    // Step 6: Verification
    verification: {
      otpSent: {
        type: Boolean,
        default: false
      },
      otpCode: String,
      otpExpires: Date,
      otpAttempts: {
        type: Number,
        default: 0,
        max: 5
      },
      otpVerified: {
        type: Boolean,
        default: false
      },
      verificationMethod: {
        type: String,
        enum: ['email', 'sms', 'both'],
        default: 'email'
      },
      verifiedAt: Date
    }
  },
  
  // ========== AI ANALYSIS RESULTS ==========
  aiAnalysis: {
    symptomAnalysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BasicAIAnalysis'
    },
    specialtyRecommendation: {
      primary: String,
      secondary: [String],
      confidence: Number
    },
    urgencyAssessment: {
      score: Number,
      level: String,
      timeframe: String
    },
    doctorRecommendations: [{
      doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      matchScore: Number,
      reasoning: String
    }],
    analysisCompleted: {
      type: Boolean,
      default: false
    },
    analysisTimestamp: Date
  },
  
  // ========== SESSION TRACKING ==========
  sessionTracking: {
    source: {
      type: String,
      enum: ['web', 'mobile_app', 'whatsapp', 'phone', 'social_media'],
      default: 'web'
    },
    referrer: String,
    utmSource: String,
    utmMedium: String,
    utmCampaign: String,
    device: {
      type: {
        type: String,
        enum: ['desktop', 'mobile', 'tablet', 'unknown'],
        default: 'unknown'
      },
      os: String,
      browser: String,
      screenResolution: String
    },
    ipAddress: String,
    userAgent: String,
    geolocation: {
      country: String,
      state: String,
      city: String,
      latitude: Number,
      longitude: Number
    }
  },
  
  // ========== TIMING INFORMATION ==========
  timingInfo: {
    sessionStarted: {
      type: Date,
      default: Date.now
    },
    stepTimings: [{
      step: {
        type: Number,
        min: 1,
        max: 6
      },
      startedAt: Date,
      completedAt: Date,
      timeSpent: Number, // in seconds
      revisited: {
        type: Boolean,
        default: false
      },
      revisitCount: {
        type: Number,
        default: 0
      }
    }],
    totalTimeSpent: Number, // in seconds
    sessionCompleted: Date,
    sessionAbandoned: Date,
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  
  // ========== CONVERSION TRACKING ==========
  conversionInfo: {
    appointmentCreated: {
      type: Boolean,
      default: false
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    },
    conversionValue: Number, // appointment fee
    conversionTimestamp: Date,
    dropOffStep: Number, // Step where user dropped off
    dropOffReason: {
      type: String,
      enum: [
        'technical_error', 'user_abandoned', 'no_available_slots',
        'high_fees', 'doctor_unavailable', 'other'
      ]
    }
  },
  
  // ========== SESSION EXPIRY ==========
  expiresAt: {
    type: Date,
    default: function() {
      // Sessions expire after 24 hours
      return new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      delete ret.sessionData.verification.otpCode;
      return ret;
    }
  }
});

// ========== INDEXES ==========
bookingSessionSchema.index({ sessionId: 1 }, { unique: true });
bookingSessionSchema.index({ status: 1, createdAt: -1 });
bookingSessionSchema.index({ 'sessionData.patientInfo.email': 1 });
bookingSessionSchema.index({ 'sessionData.patientInfo.phone': 1 });
bookingSessionSchema.index({ 'sessionData.doctorSelection.selectedDoctorId': 1 });
bookingSessionSchema.index({ 'conversionInfo.appointmentCreated': 1 });
bookingSessionSchema.index({ 'timingInfo.lastActivity': 1 });
bookingSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// ========== PRE-SAVE MIDDLEWARE ==========
bookingSessionSchema.pre('save', function(next) {
  // Generate session ID if not exists
  if (!this.sessionId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    this.sessionId = `BSS${timestamp}${random}`;
  }
  
  // Update last activity
  this.timingInfo.lastActivity = new Date();
  
  // Calculate total time spent
  if (this.timingInfo.stepTimings && this.timingInfo.stepTimings.length > 0) {
    this.timingInfo.totalTimeSpent = this.timingInfo.stepTimings.reduce(
      (total, step) => total + (step.timeSpent || 0), 0
    );
  }
  
  // Set session completion time
  if (this.status === 'completed' && !this.timingInfo.sessionCompleted) {
    this.timingInfo.sessionCompleted = new Date();
  }
  
  // Set abandonment time
  if (this.status === 'abandoned' && !this.timingInfo.sessionAbandoned) {
    this.timingInfo.sessionAbandoned = new Date();
  }
  
  next();
});

// ========== INSTANCE METHODS ==========
bookingSessionSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.sessionData.verification.otpCode = otp;
  this.sessionData.verification.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  this.sessionData.verification.otpAttempts = 0;
  this.sessionData.verification.otpSent = true;
  return otp;
};

bookingSessionSchema.methods.verifyOTP = function(code) {
  const verification = this.sessionData.verification;
  
  if (!verification.otpCode || !verification.otpExpires) {
    return { success: false, error: 'OTP not sent' };
  }
  
  if (verification.otpExpires < new Date()) {
    return { success: false, error: 'OTP expired' };
  }
  
  if (verification.otpAttempts >= 5) {
    return { success: false, error: 'Too many attempts' };
  }
  
  verification.otpAttempts += 1;
  
  if (verification.otpCode === code) {
    verification.otpVerified = true;
    verification.verifiedAt = new Date();
    verification.otpCode = null;
    verification.otpExpires = null;
    return { success: true };
  }
  
  return { success: false, error: 'Invalid OTP' };
};

bookingSessionSchema.methods.moveToStep = function(stepNumber) {
  if (stepNumber < 1 || stepNumber > 6) {
    throw new Error('Invalid step number. Must be between 1 and 6.');
  }
  
  // Complete current step timing
  const currentStepTiming = this.timingInfo.stepTimings.find(
    step => step.step === this.currentStep && !step.completedAt
  );
  
  if (currentStepTiming) {
    currentStepTiming.completedAt = new Date();
    currentStepTiming.timeSpent = Math.round(
      (currentStepTiming.completedAt - currentStepTiming.startedAt) / 1000
    );
  }
  
  // Start new step timing
  const existingStepTiming = this.timingInfo.stepTimings.find(
    step => step.step === stepNumber
  );
  
  if (existingStepTiming) {
    existingStepTiming.revisited = true;
    existingStepTiming.revisitCount += 1;
    existingStepTiming.startedAt = new Date();
    existingStepTiming.completedAt = null;
  } else {
    this.timingInfo.stepTimings.push({
      step: stepNumber,
      startedAt: new Date(),
      revisited: false,
      revisitCount: 0
    });
  }
  
  this.currentStep = stepNumber;
  this.status = 'in_progress';
  
  return this.save();
};

bookingSessionSchema.methods.completeSession = function(appointmentId) {
  this.status = 'completed';
  this.conversionInfo.appointmentCreated = true;
  this.conversionInfo.appointmentId = appointmentId;
  this.conversionInfo.conversionTimestamp = new Date();
  this.timingInfo.sessionCompleted = new Date();
  
  return this.save();
};

bookingSessionSchema.methods.abandonSession = function(reason, step) {
  this.status = 'abandoned';
  this.conversionInfo.dropOffStep = step || this.currentStep;
  this.conversionInfo.dropOffReason = reason;
  this.timingInfo.sessionAbandoned = new Date();
  
  return this.save();
};

bookingSessionSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt;
};

bookingSessionSchema.methods.getCompletionRate = function() {
  return Math.round((this.currentStep / 6) * 100);
};

bookingSessionSchema.methods.getStepDuration = function(stepNumber) {
  const stepTiming = this.timingInfo.stepTimings.find(
    step => step.step === stepNumber
  );
  return stepTiming ? stepTiming.timeSpent : 0;
};

bookingSessionSchema.methods.getAverageStepTime = function() {
  const completedSteps = this.timingInfo.stepTimings.filter(
    step => step.timeSpent !== undefined
  );
  
  if (completedSteps.length === 0) return 0;
  
  const totalTime = completedSteps.reduce(
    (sum, step) => sum + step.timeSpent, 0
  );
  
  return Math.round(totalTime / completedSteps.length);
};

// ========== STATIC METHODS ==========
bookingSessionSchema.statics.findActiveSession = function(identifier) {
  // Find by session ID, email, or phone
  const query = {
    status: { $in: ['started', 'in_progress'] },
    expiresAt: { $gt: new Date() }
  };
  
  if (identifier.includes('@')) {
    query['sessionData.patientInfo.email'] = identifier;
  } else if (/^\d{10}$/.test(identifier)) {
    query['sessionData.patientInfo.phone'] = identifier;
  } else {
    query.sessionId = identifier.toUpperCase();
  }
  
  return this.findOne(query);
};

bookingSessionSchema.statics.getConversionStats = function(startDate, endDate) {
  const matchStage = {};
  
  if (startDate && endDate) {
    matchStage.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        completedSessions: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        abandonedSessions: {
          $sum: { $cond: [{ $eq: ['$status', 'abandoned'] }, 1, 0] }
        },
        averageSteps: { $avg: '$currentStep' },
        averageTime: { $avg: '$timingInfo.totalTimeSpent' },
        appointmentsCreated: {
          $sum: { $cond: ['$conversionInfo.appointmentCreated', 1, 0] }
        }
      }
    },
    {
      $addFields: {
        conversionRate: {
          $multiply: [
            { $divide: ['$completedSessions', '$totalSessions'] },
            100
          ]
        },
        appointmentConversionRate: {
          $multiply: [
            { $divide: ['$appointmentsCreated', '$totalSessions'] },
            100
          ]
        }
      }
    }
  ]);
};

bookingSessionSchema.statics.getDropOffAnalysis = function(startDate, endDate) {
  const matchStage = {
    status: 'abandoned'
  };
  
  if (startDate && endDate) {
    matchStage.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$conversionInfo.dropOffStep',
        count: { $sum: 1 },
        reasons: { $push: '$conversionInfo.dropOffReason' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

bookingSessionSchema.statics.cleanupExpiredSessions = function() {
  return this.deleteMany({
    status: { $in: ['started', 'in_progress', 'abandoned'] },
    expiresAt: { $lt: new Date() }
  });
};

// ========== VIRTUAL FIELDS ==========
bookingSessionSchema.virtual('completionPercentage').get(function() {
  return this.getCompletionRate();
});

bookingSessionSchema.virtual('sessionDuration').get(function() {
  const start = this.timingInfo.sessionStarted;
  const end = this.timingInfo.sessionCompleted || this.timingInfo.lastActivity;
  return Math.round((end - start) / 1000); // in seconds
});

bookingSessionSchema.virtual('isActive').get(function() {
  return ['started', 'in_progress'].includes(this.status) && !this.isExpired();
});

bookingSessionSchema.virtual('patientContact').get(function() {
  return {
    email: this.sessionData.patientInfo.email,
    phone: this.sessionData.patientInfo.phone,
    name: `${this.sessionData.patientInfo.firstName || ''} ${this.sessionData.patientInfo.lastName || ''}`.trim()
  };
});

module.exports = mongoose.model('BookingSession', bookingSessionSchema);
