const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema({
  // ========== PATIENT REFERENCE ==========
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient reference is required']
  },
  
  // ========== DOCTOR REFERENCE ==========
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Doctor reference is required']
  },
  
  // ========== CLINIC REFERENCE ==========
  clinic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Clinic reference is required']
  },
  
  // ========== VISIT DETAILS ==========
  tokenNumber: {
    type: String,
    required: [true, 'Token number is required']
  },
  
  visitDate: {
    type: Date,
    default: Date.now,
    required: true
  },
  
  visitType: {
    type: String,
    enum: ['consultation', 'follow-up', 'emergency', 'vaccination', 'health-checkup'],
    default: 'consultation'
  },
  
  // ========== QUEUE MANAGEMENT ==========
  queueStatus: {
    type: String,
    enum: ['waiting', 'with_doctor', 'completed', 'cancelled', 'no_show'],
    default: 'waiting',
    required: true
  },
  
  checkinTime: {
    type: Date,
    default: Date.now
  },
  
  consultationStartTime: {
    type: Date
  },
  
  consultationEndTime: {
    type: Date
  },
  
  waitingTime: {
    type: Number, // in minutes
    default: 0
  },
  
  consultationDuration: {
    type: Number // in minutes
  },
  
  // ========== MEDICAL INFORMATION ==========
  chiefComplaints: {
    type: String,
    required: [true, 'Chief complaints/symptoms are required'],
    trim: true,
    maxlength: [500, 'Chief complaints cannot exceed 500 characters']
  },
  
  symptoms: [{
    symptom: String,
    duration: String,
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe']
    }
  }],
  
  vitalSigns: {
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    temperature: Number, // in Fahrenheit
    pulse: Number, // per minute
    respiratoryRate: Number, // per minute
    weight: Number, // in kg
    height: Number, // in cm
    bmi: Number,
    spO2: Number // oxygen saturation percentage
  },
  
  // ========== CONSULTATION NOTES ==========
  doctorNotes: {
    history: String,
    examination: String,
    diagnosis: String,
    advice: String,
    followUpInstructions: String
  },
  
  prescription: {
    medicines: [{
      name: String,
      dosage: String,
      frequency: String,
      duration: String,
      instructions: String
    }],
    tests: [{
      name: String,
      type: String,
      instructions: String
    }]
  },
  
  // ========== PAYMENT INFORMATION ==========
  fees: {
    consultationFee: {
      type: Number,
      required: true,
      min: [0, 'Fee cannot be negative']
    },
    additionalCharges: [{
      description: String,
      amount: Number
    }],
    discount: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      required: true
    }
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'refunded'],
    default: 'pending',
    required: true
  },
  
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'upi', 'online', 'insurance'],
    default: 'cash'
  },
  
  paymentDetails: {
    transactionId: String,
    paidAmount: Number,
    paidAt: Date,
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  
  // ========== DOCUMENTS ==========
  documents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }],
  
  // ========== FOLLOW-UP ==========
  followUp: {
    required: Boolean,
    suggestedDate: Date,
    reason: String,
    isScheduled: {
      type: Boolean,
      default: false
    }
  },
  
  // ========== STAFF NOTES ==========
  staffNotes: {
    receptionist: String,
    nurse: String
  },
  
  // ========== METADATA ==========
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  modifiedBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: Date,
    action: String
  }],
  
  isCancelled: {
    type: Boolean,
    default: false
  },
  
  cancellationReason: String,
  
  // ========== REFERRAL ==========
  referral: {
    isReferred: {
      type: Boolean,
      default: false
    },
    referredTo: String,
    referralReason: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ========== INDEXES ==========
visitSchema.index({ clinic: 1, visitDate: -1 });
visitSchema.index({ patient: 1, visitDate: -1 });
visitSchema.index({ doctor: 1, visitDate: -1 });
visitSchema.index({ tokenNumber: 1, visitDate: -1 });
visitSchema.index({ queueStatus: 1, visitDate: -1 });

// ========== VIRTUALS ==========
visitSchema.virtual('displayToken').get(function() {
  return `#${this.tokenNumber}`;
});

visitSchema.virtual('isToday').get(function() {
  const today = new Date();
  return this.visitDate.toDateString() === today.toDateString();
});

// ========== METHODS ==========
visitSchema.methods.startConsultation = async function() {
  this.queueStatus = 'with_doctor';
  this.consultationStartTime = new Date();
  this.waitingTime = Math.floor((this.consultationStartTime - this.checkinTime) / 60000);
  return this.save();
};

visitSchema.methods.completeConsultation = async function() {
  this.queueStatus = 'completed';
  this.consultationEndTime = new Date();
  if (this.consultationStartTime) {
    this.consultationDuration = Math.floor((this.consultationEndTime - this.consultationStartTime) / 60000);
  }
  return this.save();
};

visitSchema.methods.updatePaymentStatus = async function(status, details) {
  this.paymentStatus = status;
  if (details) {
    this.paymentDetails = { ...this.paymentDetails, ...details };
  }
  return this.save();
};

// ========== STATICS ==========
visitSchema.statics.getTodayQueue = function(clinicId, doctorId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const query = {
    clinic: clinicId,
    visitDate: { $gte: today, $lt: tomorrow }
  };
  
  if (doctorId) {
    query.doctor = doctorId;
  }
  
  return this.find(query)
    .populate('patient', 'name phone age gender')
    .populate('doctor', 'name')
    .sort({ tokenNumber: 1 });
};

visitSchema.statics.getNextToken = async function(clinicId, date = new Date()) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  const lastVisit = await this.findOne({
    clinic: clinicId,
    visitDate: { $gte: startOfDay, $lte: endOfDay }
  }).sort({ tokenNumber: -1 });
  
  if (lastVisit && lastVisit.tokenNumber) {
    const lastToken = parseInt(lastVisit.tokenNumber);
    return (lastToken + 1).toString().padStart(3, '0');
  }
  
  return '001';
};

// ========== HOOKS ==========
visitSchema.pre('save', function(next) {
  // Calculate total fees
  if (this.isModified('fees')) {
    let total = this.fees.consultationFee;
    if (this.fees.additionalCharges) {
      total += this.fees.additionalCharges.reduce((sum, charge) => sum + charge.amount, 0);
    }
    total -= this.fees.discount || 0;
    this.fees.total = Math.max(0, total);
  }
  
  // Calculate BMI if height and weight are provided
  if (this.vitalSigns.weight && this.vitalSigns.height) {
    const heightInMeters = this.vitalSigns.height / 100;
    this.vitalSigns.bmi = Math.round((this.vitalSigns.weight / (heightInMeters * heightInMeters)) * 10) / 10;
  }
  
  next();
});

const Visit = mongoose.model('Visit', visitSchema);

module.exports = Visit;
