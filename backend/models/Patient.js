const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  // ========== PRIMARY IDENTIFIER ==========
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number']
  },
  
  // ========== BASIC INFORMATION ==========
  name: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  
  age: {
    type: Number,
    min: [0, 'Age cannot be negative'],
    max: [150, 'Age cannot exceed 150']
  },
  
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    lowercase: true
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
  
  // ========== ADDRESS INFORMATION ==========
  address: {
    street: {
      type: String,
      trim: true,
      maxlength: [200, 'Street address cannot exceed 200 characters']
    },
    area: {
      type: String,
      trim: true,
      maxlength: [100, 'Area cannot exceed 100 characters']
    },
    city: {
      type: String,
      trim: true,
      maxlength: [50, 'City cannot exceed 50 characters']
    },
    state: {
      type: String,
      trim: true,
      maxlength: [50, 'State cannot exceed 50 characters']
    },
    pincode: {
      type: String,
      match: [/^[1-9][0-9]{5}$/, 'Please enter a valid 6-digit pincode']
    }
  },
  
  // ========== MEDICAL INFORMATION ==========
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  
  allergies: [{
    type: String,
    trim: true
  }],
  
  chronicConditions: [{
    type: String,
    trim: true
  }],
  
  emergencyContact: {
    name: String,
    phone: {
      type: String,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number']
    },
    relationship: String
  },
  
  // ========== CONSENT MANAGEMENT (DPDP Compliance) ==========
  consent: {
    sms: {
      type: Boolean,
      default: false
    },
    whatsapp: {
      type: Boolean,
      default: false
    },
    email: {
      type: Boolean,
      default: false
    },
    consentDate: {
      type: Date,
      default: Date.now
    }
  },
  
  // ========== VISIT HISTORY ==========
  visitHistory: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit'
  }],
  
  lastVisitDate: {
    type: Date
  },
  
  totalVisits: {
    type: Number,
    default: 0
  },
  
  // ========== DOCUMENTS ==========
  documents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }],
  
  // ========== ORGANIZATIONAL ASSOCIATIONS ==========
  clinics: [{
    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    registeredAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    },
    // Individual consent per clinic
    consent: {
      sms: {
        type: Boolean,
        default: false
      },
      whatsapp: {
        type: Boolean,
        default: false
      },
      email: {
        type: Boolean,
        default: false
      },
      consentDate: {
        type: Date,
        default: Date.now
      }
    }
  }],
  
  // Backward compatibility - primary clinic (first registered)
  clinic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization'
  },
  
  // ========== METADATA ==========
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  tags: [{
    type: String,
    trim: true
  }],
  
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ========== INDEXES ==========
patientSchema.index({ phone: 1 }, { unique: true });
patientSchema.index({ name: 'text' });
patientSchema.index({ clinic: 1, createdAt: -1 });
patientSchema.index({ lastVisitDate: -1 });

// ========== VIRTUALS ==========
patientSchema.virtual('displayName').get(function() {
  return `${this.name} (${this.age}${this.gender ? this.gender[0].toUpperCase() : ''})`;
});

patientSchema.virtual('fullAddress').get(function() {
  const parts = [];
  if (this.address.street) parts.push(this.address.street);
  if (this.address.area) parts.push(this.address.area);
  if (this.address.city) parts.push(this.address.city);
  if (this.address.state) parts.push(this.address.state);
  if (this.address.pincode) parts.push(this.address.pincode);
  return parts.join(', ');
});

// ========== METHODS ==========
patientSchema.methods.addVisit = async function(visitId) {
  this.visitHistory.push(visitId);
  this.totalVisits += 1;
  this.lastVisitDate = new Date();
  return this.save();
};

patientSchema.methods.updateConsent = async function(consentData) {
  if (consentData.sms !== undefined) this.consent.sms = consentData.sms;
  if (consentData.whatsapp !== undefined) this.consent.whatsapp = consentData.whatsapp;
  if (consentData.email !== undefined) this.consent.email = consentData.email;
  this.consent.consentDate = new Date();
  return this.save();
};

// ========== MULTI-CLINIC METHODS ==========
patientSchema.methods.addToClinic = async function(clinicId, registeredBy, consentData = {}) {
  // Check if already associated with this clinic
  const existingAssociation = this.clinics.find(c => c.clinicId.toString() === clinicId.toString());
  
  if (existingAssociation) {
    // Update existing association if inactive
    if (!existingAssociation.isActive) {
      existingAssociation.isActive = true;
      existingAssociation.registeredAt = new Date();
      existingAssociation.registeredBy = registeredBy;
    }
    // Update consent for this clinic
    if (consentData.sms !== undefined) existingAssociation.consent.sms = consentData.sms;
    if (consentData.whatsapp !== undefined) existingAssociation.consent.whatsapp = consentData.whatsapp;
    if (consentData.email !== undefined) existingAssociation.consent.email = consentData.email;
    existingAssociation.consent.consentDate = new Date();
  } else {
    // Add new clinic association
    this.clinics.push({
      clinicId,
      registeredBy,
      consent: {
        sms: consentData.sms || false,
        whatsapp: consentData.whatsapp || false,
        email: consentData.email || false,
        consentDate: new Date()
      }
    });
    
    // Set as primary clinic if this is the first one
    if (!this.clinic) {
      this.clinic = clinicId;
    }
  }
  
  return this.save();
};

patientSchema.methods.getConsentForClinic = function(clinicId) {
  const clinicAssociation = this.clinics.find(c => 
    c.clinicId.toString() === clinicId.toString() && c.isActive
  );
  
  if (clinicAssociation) {
    return clinicAssociation.consent;
  }
  
  // Fallback to global consent for backward compatibility
  return this.consent;
};

patientSchema.methods.isActiveInClinic = function(clinicId) {
  const clinicAssociation = this.clinics.find(c => 
    c.clinicId.toString() === clinicId.toString()
  );
  return clinicAssociation ? clinicAssociation.isActive : false;
};

// ========== STATICS ==========
patientSchema.statics.findByPhone = function(phone) {
  return this.findOne({ phone });
};

patientSchema.statics.searchPatients = function(query, clinicId) {
  const searchQuery = {
    isActive: true
  };
  
  if (clinicId) {
    searchQuery.clinic = clinicId;
  }
  
  if (query) {
    searchQuery.$or = [
      { phone: new RegExp(query, 'i') },
      { name: new RegExp(query, 'i') }
    ];
  }
  
  return this.find(searchQuery)
    .sort({ lastVisitDate: -1 })
    .limit(10);
};

// ========== HOOKS ==========
patientSchema.pre('save', function(next) {
  // Ensure phone number is 10 digits
  if (this.phone && this.phone.length !== 10) {
    this.phone = this.phone.replace(/[^\d]/g, '').slice(-10);
  }
  next();
});

const Patient = mongoose.model('Patient', patientSchema);

module.exports = Patient;
