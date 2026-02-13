const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  // ========== DOCTOR INFORMATION ==========
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Doctor ID is required']
  },

  // ========== PATIENT INFORMATION (No User Reference) ==========
  patientInfo: {
    firstName: {
      type: String,
      required: [true, 'Patient first name is required'],
      trim: true,
      minlength: [1, 'First name cannot be empty'],
      maxlength: [50, 'First name cannot exceed 50 characters']
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: [50, 'Last name cannot exceed 50 characters'],
      default: ''
    },
    age: {
      type: Number,
      required: [true, 'Patient age is required'],
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    dateOfBirth: {
      type: Date,
      validate: {
        validator: function(value) {
          if (!value) return true; // Optional field
          return value <= new Date();
        },
        message: 'Date of birth cannot be in the future'
      }
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      lowercase: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address'
      ]
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: {
        type: String,
        match: [/^[1-9][0-9]{5}$/, 'Please enter a valid 6-digit pincode']
      }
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
    }
  },

  // ========== APPOINTMENT DETAILS ==========
  appointmentDetails: {
  date: {
    type: Date,
    required: [true, 'Appointment date is required'],
    validate: {
      validator: function(value) {
          // Allow appointments to be booked for today or future dates
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return value >= today;
        },
        message: 'Appointment date cannot be in the past'
      }
    },
    timeSlot: {
      start: {
        type: String,
        required: [true, 'Start time is required'],
        match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please use HH:MM format for start time']
      },
      end: {
        type: String,
        required: [true, 'End time is required'],
        match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please use HH:MM format for end time']
    }
  },
  duration: {
    type: Number,
      default: 30,
    min: [15, 'Appointment duration must be at least 15 minutes'],
    max: [240, 'Appointment duration cannot exceed 4 hours']
  },
  type: {
    type: String,
      enum: ['in_person', 'video_consultation', 'home_visit', 'phone_consultation'],
      default: 'in_person',
      required: true
  },
  urgency: {
    type: String,
    enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
      required: true
  },
  timeWindow: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'flexible'],
    default: 'flexible'
  },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi', 'ta', 'te', 'bn', 'gu', 'mr', 'kn'],
      default: 'en'
    }
  },

  // ========== BOOKING INFORMATION ==========
  bookingInfo: {
    bookingId: {
      type: String,
      required: true,
      uppercase: true
    },
    source: {
      type: String,
      enum: ['web', 'phone', 'whatsapp', 'walk_in', 'mobile_app'],
      default: 'web',
      required: true
    },
    sessionId: {
      type: String, // For tracking booking session
      default: null
    },
    otpVerified: {
      type: Boolean,
      default: false,
      required: true
    },
    otpCode: {
      type: String,
      default: null
    },
    otpExpires: {
      type: Date,
      default: null
    },
    otpAttempts: {
      type: Number,
      default: 0,
      max: 5
    },
    ipAddress: {
      type: String,
      validate: {
        validator: function(v) {
          if (!v) return true;
          return /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(v);
        },
        message: 'Invalid IP address format'
      }
    },
    userAgent: String,
    device: {
      type: {
        type: String,
        enum: ['desktop', 'mobile', 'tablet', 'unknown'],
        default: 'unknown'
      },
      os: String,
      browser: String
    },
    bookedAt: {
      type: Date,
      default: Date.now,
      required: true
    },
    confirmedAt: Date,
    bookingNotes: {
      type: String,
      maxlength: [500, 'Booking notes cannot exceed 500 characters']
    }
  },

  // ========== MEDICAL INFORMATION ==========
  medicalInfo: {
    symptoms: {
      type: String,
      required: [true, 'Symptoms description is required'],
      trim: true,
      minlength: [10, 'Please provide more detailed symptoms (at least 10 characters)'],
      maxlength: [2000, 'Symptoms description cannot exceed 2000 characters']
    },
    symptomCategories: [{
      type: String,
      enum: [
        'general', 'respiratory', 'cardiovascular', 'neurological', 
        'gastrointestinal', 'sensory', 'musculoskeletal', 'dermatological',
        'genitourinary', 'endocrine', 'psychiatric', 'other'
      ]
    }],
    severity: {
      type: Number,
      min: [1, 'Severity must be between 1 and 10'],
      max: [10, 'Severity must be between 1 and 10'],
      required: [true, 'Symptom severity is required']
    },
    duration: {
      type: String,
      required: [true, 'Symptom duration is required'],
      enum: [
        'less_than_1_hour', '1_to_6_hours', '6_to_24_hours',
        '1_to_3_days', '4_to_7_days', '1_to_4_weeks',
        '1_to_6_months', 'more_than_6_months'
      ]
    },
    previousConsultations: {
      type: String,
      trim: true,
      maxlength: [1000, 'Previous consultations cannot exceed 1000 characters']
    },
    currentMedications: {
      type: String,
      trim: true,
      maxlength: [1000, 'Current medications cannot exceed 1000 characters']
    },
    allergies: [{
      allergen: {
        type: String,
        trim: true,
        required: true
      },
      reaction: {
        type: String,
        trim: true
      },
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe', 'life_threatening'],
        default: 'mild'
      }
    }],
    chronicConditions: [{
      type: String,
      trim: true
    }],
    familyHistory: {
      type: String,
      trim: true,
      maxlength: [1000, 'Family history cannot exceed 1000 characters']
    },
    additionalNotes: {
    type: String,
    trim: true,
      maxlength: [1000, 'Additional notes cannot exceed 1000 characters']
    },
    vitals: {
      bloodPressure: {
        systolic: {
          type: Number,
          min: 50,
          max: 300
        },
        diastolic: {
          type: Number,
          min: 30,
          max: 200
        }
      },
      heartRate: {
        type: Number,
        min: 30,
        max: 200
      },
      temperature: {
        type: Number,
        min: 90,
        max: 110
      },
      weight: {
        type: Number,
        min: 1,
        max: 500
      },
      height: {
        type: Number,
        min: 30,
        max: 250
      }
    }
  },

  // ========== DOCUMENTS ==========
  documents: [{
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true,
      enum: [
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
        'application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]
    },
    size: {
      type: Number,
      required: true,
      max: [10485760, 'File size cannot exceed 10MB'] // 10MB in bytes
    },
    url: {
      type: String,
      required: true
    },
    publicId: String, // For cloud storage
    category: {
      type: String,
      enum: ['prescription', 'lab_report', 'x_ray', 'scan', 'insurance', 'other'],
      default: 'other'
    },
    description: {
      type: String,
      maxlength: [200, 'Document description cannot exceed 200 characters']
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // ========== STATUS MANAGEMENT ==========
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'scheduled', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled'],
    default: 'pending',
    required: true
  },
  statusHistory: [{
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'scheduled', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled'],
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      maxlength: [500, 'Status change reason cannot exceed 500 characters']
    },
    notes: {
      type: String,
      maxlength: [1000, 'Status change notes cannot exceed 1000 characters']
    }
  }],

  // ========== FEES AND PAYMENT ==========
  fees: {
    consultationFee: {
      type: Number,
      min: [0, 'Consultation fee cannot be negative'],
      required: true
    },
    additionalCharges: [{
      description: {
        type: String,
        required: true,
        trim: true
      },
      amount: {
        type: Number,
        required: true,
        min: 0
      }
    }],
    discount: {
      amount: {
        type: Number,
        min: 0,
        default: 0
      },
      reason: {
        type: String,
        trim: true
      },
      appliedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    },
    total: {
      type: Number,
      min: [0, 'Total amount cannot be negative'],
      required: true
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR']
    },
    gst: {
      applicable: {
        type: Boolean,
        default: true
      },
      rate: {
        type: Number,
        default: 18, // 18% GST
        min: 0,
        max: 100
      },
      amount: {
        type: Number,
        min: 0,
        default: 0
      }
    }
  },

  // ========== PAYMENT INFORMATION ==========
  payment: {
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'cancelled'],
      default: 'pending'
    },
    method: {
      type: String,
      enum: ['cash', 'card', 'upi', 'net_banking', 'wallet', 'insurance'],
      default: 'cash'
    },
    transactionId: String,
    paidAt: Date,
    paidAmount: {
      type: Number,
      min: 0
    },
    refundAmount: {
      type: Number,
      min: 0,
      default: 0
    },
    refundReason: String,
    refundedAt: Date
  },

  // ========== BASIC AI ANALYSIS (Phase 1) ==========
  basicAIAnalysis: {
    specialtyRecommendation: {
      primary: {
        type: String,
        trim: true
      },
      secondary: [{
        type: String,
        trim: true
      }],
      confidence: {
        type: Number,
        min: 0,
        max: 1
      }
    },
    urgencyScore: {
      type: Number,
      min: 0,
      max: 10
    },
    keySymptoms: [{
      symptom: String,
      importance: {
        type: Number,
        min: 0,
        max: 1
      }
    }],
    riskFactors: [{
      factor: String,
      level: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      }
    }],
    preliminaryAssessment: {
      type: String,
      maxlength: [1000, 'Preliminary assessment cannot exceed 1000 characters']
    },
    analysisTimestamp: {
      type: Date,
      default: Date.now
    },
    modelVersion: {
      type: String,
      default: 'v1.0'
    }
  },

  // ========== CONSULTATION DETAILS ==========
  consultation: {
    actualStartTime: Date,
    actualEndTime: Date,
    actualDuration: Number, // in minutes
    consultationNotes: {
      type: String,
      maxlength: [3000, 'Consultation notes cannot exceed 3000 characters']
  },
  diagnosis: {
      primary: {
        type: String,
        trim: true,
        maxlength: [500, 'Primary diagnosis cannot exceed 500 characters']
      },
      secondary: [{
        type: String,
        trim: true,
        maxlength: [500, 'Secondary diagnosis cannot exceed 500 characters']
      }],
      icdCodes: [{
    type: String,
    trim: true,
        uppercase: true
      }]
  },
  treatment: {
    type: String,
    trim: true,
    maxlength: [2000, 'Treatment cannot exceed 2000 characters']
  },
  prescriptions: [{
    medication: {
      type: String,
      required: true,
      trim: true
    },
    dosage: {
      type: String,
      required: true,
      trim: true
    },
    frequency: {
      type: String,
      required: true,
      trim: true
    },
    duration: {
      type: String,
      required: true,
      trim: true
    },
    instructions: {
      type: String,
        trim: true,
        maxlength: [500, 'Instructions cannot exceed 500 characters']
      },
      prescribedAt: {
      type: Date,
      default: Date.now
    }
  }],
    recommendations: [{
      type: String,
      trim: true,
      maxlength: [500, 'Recommendation cannot exceed 500 characters']
    }],
    followUp: {
      required: {
    type: Boolean,
    default: false
  },
      suggestedDate: Date,
      reason: {
        type: String,
        trim: true,
        maxlength: [500, 'Follow-up reason cannot exceed 500 characters']
      }
    }
  },

  // ========== RATINGS AND FEEDBACK ==========
  feedback: {
    patientRating: {
      overall: {
        type: Number,
        min: 1,
        max: 5
      },
      doctorRating: {
        type: Number,
        min: 1,
        max: 5
      },
      facilityRating: {
        type: Number,
        min: 1,
        max: 5
      },
      serviceRating: {
        type: Number,
        min: 1,
        max: 5
      }
    },
    patientReview: {
      type: String,
      trim: true,
      maxlength: [1000, 'Patient review cannot exceed 1000 characters']
    },
    doctorFeedback: {
      patientCooperation: {
        type: Number,
        min: 1,
        max: 5
      },
      appointmentPunctuality: {
        type: Number,
        min: 1,
        max: 5
      },
      notes: {
        type: String,
        trim: true,
        maxlength: [500, 'Doctor feedback cannot exceed 500 characters']
      }
    },
    feedbackSubmittedAt: Date
  },

  // ========== REMINDERS AND NOTIFICATIONS ==========
  reminders: {
    sent: [{
      type: {
        type: String,
        enum: ['email', 'sms', 'whatsapp', 'push'],
        required: true
      },
      sentAt: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['sent', 'delivered', 'failed', 'read'],
        default: 'sent'
      },
      template: String,
      content: String
    }],
    scheduled: [{
      type: {
        type: String,
        enum: ['email', 'sms', 'whatsapp', 'push'],
        required: true
      },
      scheduledFor: {
        type: Date,
        required: true
      },
      template: String,
      status: {
    type: String,
        enum: ['pending', 'sent', 'cancelled'],
        default: 'pending'
      }
    }]
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      delete ret.otpCode;
      return ret;
    }
  }
});

// ========== INDEXES ==========
appointmentSchema.index({ doctorId: 1, 'appointmentDetails.date': 1 });
appointmentSchema.index({ 'patientInfo.email': 1 });
appointmentSchema.index({ 'patientInfo.phone': 1 });
appointmentSchema.index({ 'bookingInfo.bookingId': 1 }, { unique: true });
appointmentSchema.index({ status: 1, 'appointmentDetails.date': 1 });
appointmentSchema.index({ 'appointmentDetails.date': 1 });
appointmentSchema.index({ doctorId: 1, status: 1, 'appointmentDetails.date': 1 });
appointmentSchema.index({ 'bookingInfo.source': 1, createdAt: -1 });
appointmentSchema.index({ 'basicAIAnalysis.urgencyScore': -1 });

// ========== PRE-SAVE MIDDLEWARE ==========
appointmentSchema.pre('save', function(next) {
  // Generate unique booking ID if not exists
  if (!this.bookingInfo.bookingId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    this.bookingInfo.bookingId = `MED${timestamp}${random}`;
  }
  
  // Calculate total fee
  if (this.isModified('fees')) {
    let total = this.fees.consultationFee || 0;
    
    // Add additional charges
    if (this.fees.additionalCharges && this.fees.additionalCharges.length > 0) {
      total += this.fees.additionalCharges.reduce((sum, charge) => sum + (charge.amount || 0), 0);
    }
    
    // Apply discount
    if (this.fees.discount && this.fees.discount.amount) {
      total -= this.fees.discount.amount;
    }
    
    // Calculate GST
    if (this.fees.gst && this.fees.gst.applicable) {
      this.fees.gst.amount = (total * this.fees.gst.rate) / 100;
      total += this.fees.gst.amount;
    }
    
    this.fees.total = Math.max(0, total);
  }
  
  // Set duration based on time slot
  if (this.isModified('appointmentDetails.timeSlot')) {
    const start = this.appointmentDetails.timeSlot.start;
    const end = this.appointmentDetails.timeSlot.end;
    
    if (start && end) {
      const startTime = new Date(`2000-01-01T${start}:00`);
      const endTime = new Date(`2000-01-01T${end}:00`);
      this.appointmentDetails.duration = (endTime - startTime) / (1000 * 60); // in minutes
    }
  }
  
  // Add status history entry
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date(),
      reason: this.statusChangeReason || 'Status updated'
    });
  }
  
  next();
});

// ========== INSTANCE METHODS ==========
appointmentSchema.methods.generateOTP = function() {
  this.bookingInfo.otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  this.bookingInfo.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  this.bookingInfo.otpAttempts = 0;
  return this.bookingInfo.otpCode;
};

appointmentSchema.methods.verifyOTP = function(code) {
  if (!this.bookingInfo.otpCode || !this.bookingInfo.otpExpires) {
    return false;
  }
  
  if (this.bookingInfo.otpExpires < new Date()) {
    return false;
  }
  
  if (this.bookingInfo.otpAttempts >= 5) {
    return false;
  }
  
  this.bookingInfo.otpAttempts += 1;
  
  if (this.bookingInfo.otpCode === code) {
    this.bookingInfo.otpVerified = true;
    this.bookingInfo.otpCode = null;
    this.bookingInfo.otpExpires = null;
    return true;
  }
  
  return false;
};

appointmentSchema.methods.canBeModified = function() {
  const now = new Date();
  const appointmentTime = new Date(this.appointmentDetails.date);
  const hoursDifference = (appointmentTime - now) / (1000 * 60 * 60);
  
  return hoursDifference > 2 && ['pending', 'confirmed', 'scheduled'].includes(this.status);
};

appointmentSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const appointmentTime = new Date(this.appointmentDetails.date);
  const hoursDifference = (appointmentTime - now) / (1000 * 60 * 60);
  
  return hoursDifference > 1 && ['pending', 'confirmed', 'scheduled'].includes(this.status);
};

appointmentSchema.methods.isUpcoming = function() {
  return new Date(this.appointmentDetails.date) > new Date() && 
         ['confirmed', 'scheduled'].includes(this.status);
};

appointmentSchema.methods.isPastDue = function() {
  const now = new Date();
  const appointmentTime = new Date(this.appointmentDetails.date);
  return appointmentTime < now && ['pending', 'confirmed', 'scheduled'].includes(this.status);
};

appointmentSchema.methods.getPatientFullName = function() {
  return `${this.patientInfo.firstName} ${this.patientInfo.lastName || ''}`.trim();
};

appointmentSchema.methods.addStatusHistory = function(status, reason, changedBy) {
  this.statusHistory.push({
    status: status,
    changedAt: new Date(),
    changedBy: changedBy,
    reason: reason
  });
  this.status = status;
};

// ========== STATIC METHODS ==========
appointmentSchema.statics.findTodaysAppointments = function(doctorId) {
  const today = new Date();
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));
  
  return this.find({
    doctorId: doctorId,
    'appointmentDetails.date': {
      $gte: startOfDay,
      $lte: endOfDay
    },
    status: { $nin: ['cancelled', 'no_show'] }
  }).sort({ 'appointmentDetails.timeSlot.start': 1 });
};

appointmentSchema.statics.findUpcomingAppointments = function(doctorId, days = 7) {
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    doctorId: doctorId,
    'appointmentDetails.date': {
      $gte: now,
      $lte: futureDate
    },
    status: { $in: ['confirmed', 'scheduled'] }
  }).sort({ 'appointmentDetails.date': 1 });
};

appointmentSchema.statics.findPatientHistory = function(email, phone) {
  const query = {
    $or: []
  };
  
  if (email) {
    query.$or.push({ 'patientInfo.email': email });
  }
  
  if (phone) {
    query.$or.push({ 'patientInfo.phone': phone });
  }
  
  if (query.$or.length === 0) {
    return this.find({ _id: { $exists: false } }); // Return empty result
  }
  
  return this.find(query)
    .populate('doctorId', 'name professionalInfo.specializations')
    .sort({ createdAt: -1 });
};

appointmentSchema.statics.checkDoctorAvailability = function(doctorId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return this.find({
    doctorId: doctorId,
    'appointmentDetails.date': {
      $gte: startOfDay,
      $lte: endOfDay
    },
    status: { $nin: ['cancelled', 'no_show'] }
  }).select('appointmentDetails.timeSlot appointmentDetails.duration status');
};

appointmentSchema.statics.getUrgentAppointments = function(doctorId) {
  return this.find({
    doctorId: doctorId,
    'appointmentDetails.urgency': { $in: ['urgent', 'emergency'] },
    status: { $in: ['pending', 'confirmed', 'scheduled'] },
    'appointmentDetails.date': { $gte: new Date() }
  }).sort({ 'basicAIAnalysis.urgencyScore': -1, 'appointmentDetails.date': 1 });
};

// ========== VIRTUAL FIELDS ==========
appointmentSchema.virtual('patientFullName').get(function() {
  return this.getPatientFullName();
});

appointmentSchema.virtual('appointmentDateTime').get(function() {
  const date = new Date(this.appointmentDetails.date);
  const [hours, minutes] = this.appointmentDetails.timeSlot.start.split(':');
  date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  return date;
});

appointmentSchema.virtual('isToday').get(function() {
  const today = new Date();
  const appointmentDate = new Date(this.appointmentDetails.date);
  return today.toDateString() === appointmentDate.toDateString();
});

appointmentSchema.virtual('timeUntilAppointment').get(function() {
  const now = new Date();
  const appointmentTime = this.appointmentDateTime;
  return appointmentTime - now; // milliseconds
});

appointmentSchema.virtual('patientContact').get(function() {
  return {
    primary: this.patientInfo.phone,
    email: this.patientInfo.email,
    emergency: this.patientInfo.emergencyContact?.phone
  };
});

module.exports = mongoose.model('Appointment', appointmentSchema);