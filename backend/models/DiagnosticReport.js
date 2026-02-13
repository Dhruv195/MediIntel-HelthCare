const mongoose = require('mongoose');

const diagnosticReportSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Patient ID is required']
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Doctor ID is required']
  },
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    default: null
  },
  symptoms: {
    type: String,
    required: [true, 'Symptoms are required'],
    trim: true,
    maxlength: [3000, 'Symptoms description cannot exceed 3000 characters']
  },
  diagnosis: {
    type: String,
    trim: true,
    maxlength: [2000, 'Diagnosis cannot exceed 2000 characters']
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  urgencyLevel: {
    type: String,
    enum: ['routine', 'urgent', 'emergency'],
    default: 'routine'
  },
  // AI Analysis Results
  aiAnalysis: {
    nlpResult: {
      analysis: {
        type: String,
        trim: true
      },
      keywords: [{
        type: String,
        trim: true
      }],
      sentiment: {
        score: {
          type: Number,
          min: -1,
          max: 1
        },
        label: {
          type: String,
          enum: ['positive', 'negative', 'neutral']
        }
      },
      possibleConditions: [{
        condition: {
          type: String,
          trim: true
        },
        confidence: {
          type: Number,
          min: 0,
          max: 1
        },
        symptoms: [{
          type: String,
          trim: true
        }]
      }],
      recommendedActions: [{
        type: String,
        trim: true
      }],
      processedAt: {
        type: Date,
        default: Date.now
      }
    },
    visionResult: {
      analysis: {
        type: String,
        trim: true
      },
      detectedAnomalies: [{
        type: {
          type: String,
          trim: true
        },
        location: {
          type: String,
          trim: true
        },
        confidence: {
          type: Number,
          min: 0,
          max: 1
        },
        severity: {
          type: String,
          enum: ['low', 'medium', 'high']
        }
      }],
      imageType: {
        type: String,
        enum: ['x-ray', 'mri', 'ct-scan', 'ultrasound', 'photo', 'other'],
        trim: true
      },
      bodyPart: {
        type: String,
        trim: true
      },
      recommendations: [{
        type: String,
        trim: true
      }],
      processedAt: {
        type: Date,
        default: Date.now
      }
    }
  },
  // Medical Images and Files
  medicalImages: [{
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    imageType: {
      type: String,
      enum: ['x-ray', 'mri', 'ct-scan', 'ultrasound', 'photo', 'document', 'other'],
      default: 'other'
    },
    bodyPart: {
      type: String,
      trim: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    processed: {
      type: Boolean,
      default: false
    }
  }],
  // Lab Results
  labResults: [{
    testName: {
      type: String,
      required: true,
      trim: true
    },
    value: {
      type: String,
      required: true,
      trim: true
    },
    unit: {
      type: String,
      trim: true
    },
    referenceRange: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['normal', 'abnormal', 'critical'],
      default: 'normal'
    },
    notes: {
      type: String,
      trim: true
    }
  }],
  // Vital Signs
  vitalSigns: {
    bloodPressure: {
      systolic: Number,
      diastolic: Number,
      unit: {
        type: String,
        default: 'mmHg'
      }
    },
    heartRate: {
      value: Number,
      unit: {
        type: String,
        default: 'bpm'
      }
    },
    temperature: {
      value: Number,
      unit: {
        type: String,
        enum: ['celsius', 'fahrenheit'],
        default: 'celsius'
      }
    },
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ['kg', 'lbs'],
        default: 'kg'
      }
    },
    height: {
      value: Number,
      unit: {
        type: String,
        enum: ['cm', 'inches'],
        default: 'cm'
      }
    },
    oxygenSaturation: {
      value: Number,
      unit: {
        type: String,
        default: '%'
      }
    }
  },
  // Treatment and Recommendations
  treatment: {
    type: String,
    trim: true,
    maxlength: [3000, 'Treatment cannot exceed 3000 characters']
  },
  recommendations: [{
    type: String,
    trim: true
  }],
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: {
    type: Date
  },
  // Status and Processing
  status: {
    type: String,
    enum: ['draft', 'pending-review', 'reviewed', 'completed', 'archived'],
    default: 'draft'
  },
  processingStatus: {
    nlpProcessed: {
      type: Boolean,
      default: false
    },
    visionProcessed: {
      type: Boolean,
      default: false
    },
    allImagesProcessed: {
      type: Boolean,
      default: false
    }
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [2000, 'Notes cannot exceed 2000 characters']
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

// Pre-save middleware to validate patient and doctor roles
diagnosticReportSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('patientId') || this.isModified('doctorId')) {
    try {
      const User = mongoose.model('User');
      
      const patient = await User.findById(this.patientId);
      if (!patient || patient.role !== 'patient') {
        throw new Error('Invalid patient ID - user must have patient role');
      }
      
      const doctor = await User.findById(this.doctorId);
      if (!doctor || doctor.role !== 'doctor') {
        throw new Error('Invalid doctor ID - user must have doctor role');
      }
      
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

// Instance method to check if all images are processed
diagnosticReportSchema.methods.updateProcessingStatus = function() {
  const allImagesProcessed = this.medicalImages.every(image => image.processed);
  this.processingStatus.allImagesProcessed = allImagesProcessed;
  
  // Update overall processing status
  if (this.processingStatus.nlpProcessed && 
      (this.medicalImages.length === 0 || this.processingStatus.allImagesProcessed)) {
    this.processingStatus.visionProcessed = true;
  }
  
  return this.save();
};

// Instance method to add AI analysis result
diagnosticReportSchema.methods.addNLPResult = function(nlpData) {
  this.aiAnalysis.nlpResult = {
    ...nlpData,
    processedAt: new Date()
  };
  this.processingStatus.nlpProcessed = true;
  return this.save();
};

// Instance method to add vision analysis result
diagnosticReportSchema.methods.addVisionResult = function(visionData) {
  this.aiAnalysis.visionResult = {
    ...visionData,
    processedAt: new Date()
  };
  this.processingStatus.visionProcessed = true;
  return this.save();
};

// Static method to find reports by patient
diagnosticReportSchema.statics.findByPatient = function(patientId, options = {}) {
  const query = { patientId };
  
  if (options.status) {
    query.status = options.status;
  }
  
  if (options.dateFrom) {
    query.createdAt = { ...query.createdAt, $gte: options.dateFrom };
  }
  
  if (options.dateTo) {
    query.createdAt = { ...query.createdAt, $lte: options.dateTo };
  }
  
  return this.find(query)
    .populate('patientId', 'name email age gender')
    .populate('doctorId', 'name email')
    .populate('appointmentId')
    .sort({ createdAt: -1 });
};

// Static method to find reports by doctor
diagnosticReportSchema.statics.findByDoctor = function(doctorId, options = {}) {
  const query = { doctorId };
  
  if (options.status) {
    query.status = options.status;
  }
  
  return this.find(query)
    .populate('patientId', 'name email age gender')
    .populate('doctorId', 'name email')
    .sort({ createdAt: -1 });
};

// Indexes for better performance
diagnosticReportSchema.index({ patientId: 1, createdAt: -1 });
diagnosticReportSchema.index({ doctorId: 1, createdAt: -1 });
diagnosticReportSchema.index({ status: 1 });
diagnosticReportSchema.index({ urgencyLevel: 1 });
diagnosticReportSchema.index({ 'processingStatus.nlpProcessed': 1 });
diagnosticReportSchema.index({ 'processingStatus.visionProcessed': 1 });

module.exports = mongoose.model('DiagnosticReport', diagnosticReportSchema);