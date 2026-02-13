const mongoose = require('mongoose');

const basicAIAnalysisSchema = new mongoose.Schema({
  // ========== REFERENCE INFORMATION ==========
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: [true, 'Appointment ID is required']
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Doctor ID is required']
  },
  patientIdentifier: {
    type: String,
    required: [true, 'Patient identifier is required'],
    trim: true,
    lowercase: true
  },

  // ========== INPUT DATA ==========
  inputData: {
    symptoms: {
      type: String,
      required: [true, 'Symptoms are required'],
      trim: true,
      maxlength: [2000, 'Symptoms cannot exceed 2000 characters']
    },
    severity: {
      type: Number,
      required: [true, 'Severity is required'],
      min: [1, 'Severity must be between 1 and 10'],
      max: [10, 'Severity must be between 1 and 10']
    },
    duration: {
      type: String,
      required: [true, 'Duration is required'],
      enum: [
        'less_than_1_hour', '1_to_6_hours', '6_to_24_hours',
        '1_to_3_days', '4_to_7_days', '1_to_4_weeks',
        '1_to_6_months', 'more_than_6_months'
      ]
    },
    patientAge: {
      type: Number,
      required: [true, 'Patient age is required'],
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    patientGender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      lowercase: true
    },
    previousConditions: [String],
    currentMedications: [String],
    allergies: [String]
  },

  // ========== SYMPTOM PROCESSING ==========
  symptomProcessing: {
    extractedSymptoms: [{
      symptom: {
        type: String,
        required: true,
        trim: true
      },
      category: {
        type: String,
        enum: [
          'general', 'respiratory', 'cardiovascular', 'neurological',
          'gastrointestinal', 'sensory', 'musculoskeletal', 'dermatological',
          'genitourinary', 'endocrine', 'psychiatric', 'other'
        ],
        required: true
      },
      severity: {
        type: Number,
        min: 1,
        max: 10
      },
      confidence: {
        type: Number,
        min: 0,
        max: 1
      },
      medicalTerms: [String],
      synonyms: [String]
    }],
    symptomCategories: [{
      category: String,
      count: Number,
      dominanceScore: Number
    }],
    keywordAnalysis: {
      medicalKeywords: [String],
      urgencyKeywords: [String],
      locationKeywords: [String],
      temporalKeywords: [String]
    }
  },

  // ========== SPECIALTY RECOMMENDATION ==========
  specialtyRecommendation: {
    primary: {
      specialty: {
        type: String,
        required: true,
        trim: true
      },
      confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
      },
      reasoning: {
        type: String,
        required: true,
        maxlength: [500, 'Reasoning cannot exceed 500 characters']
      },
      matchingSymptoms: [String]
    },
    secondary: [{
      specialty: {
        type: String,
        required: true,
        trim: true
      },
      confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
      },
      reasoning: {
        type: String,
        maxlength: [300, 'Secondary reasoning cannot exceed 300 characters']
      }
    }],
    alternativeSpecialties: [{
      specialty: String,
      confidence: Number,
      reason: String
    }]
  },

  // ========== URGENCY ASSESSMENT ==========
  urgencyAssessment: {
    urgencyScore: {
      type: Number,
      required: true,
      min: [0, 'Urgency score must be between 0 and 10'],
      max: [10, 'Urgency score must be between 10 and 10']
    },
    urgencyLevel: {
      type: String,
      required: true,
      enum: ['low', 'medium', 'high', 'critical', 'emergency']
    },
    riskFactors: [{
      factor: {
        type: String,
        required: true,
        trim: true
      },
      level: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        required: true
      },
      description: {
        type: String,
        maxlength: [200, 'Risk factor description cannot exceed 200 characters']
      },
      weight: {
        type: Number,
        min: 0,
        max: 1
      }
    }],
    redFlags: [{
      flag: {
        type: String,
        required: true,
        trim: true
      },
      severity: {
        type: String,
        enum: ['warning', 'serious', 'critical'],
        required: true
      },
      action: {
        type: String,
        required: true,
        trim: true
      }
    }],
    timeframe: {
      type: String,
      enum: [
        'immediate', 'within_1_hour', 'within_6_hours', 
        'within_24_hours', 'within_week', 'routine'
      ],
      required: true
    }
  },

  // ========== PRELIMINARY ASSESSMENT ==========
  preliminaryAssessment: {
    possibleConditions: [{
      condition: {
        type: String,
        required: true,
        trim: true
      },
      icd10Code: {
        type: String,
        trim: true,
        uppercase: true
      },
      confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
      },
      matchingSymptoms: [String],
      additionalSymptomsToCheck: [String],
      commonInAge: Boolean,
      commonInGender: Boolean,
      prevalence: {
        type: String,
        enum: ['rare', 'uncommon', 'common', 'very_common']
      }
    }],
    differentialDiagnosis: [{
      condition: String,
      likelihood: Number,
      distinguishingFactors: [String]
    }],
    recommendedQuestions: [{
      question: {
        type: String,
        required: true,
        trim: true
      },
      category: {
        type: String,
        enum: ['symptom_clarification', 'medical_history', 'lifestyle', 'examination']
      },
      importance: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      }
    }]
  },

  // ========== EXAMINATION SUGGESTIONS ==========
  examinationSuggestions: {
    physicalExamination: [{
      area: {
        type: String,
        required: true,
        trim: true
      },
      tests: [String],
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'essential'],
        default: 'medium'
      },
      reasoning: String
    }],
    vitalSigns: [{
      vital: {
        type: String,
        required: true,
        enum: [
          'blood_pressure', 'heart_rate', 'temperature', 
          'respiratory_rate', 'oxygen_saturation', 'weight', 'height'
        ]
      },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'essential'],
        default: 'medium'
      },
      normalRange: String,
      concernThreshold: String
    }],
    diagnosticTests: [{
      test: {
        type: String,
        required: true,
        trim: true
      },
      type: {
        type: String,
        enum: ['blood_test', 'urine_test', 'imaging', 'ecg', 'other'],
        required: true
      },
      urgency: {
        type: String,
        enum: ['immediate', 'same_day', 'within_week', 'routine'],
        default: 'routine'
      },
      reasoning: {
        type: String,
        maxlength: [300, 'Test reasoning cannot exceed 300 characters']
      },
      estimatedCost: Number
    }]
  },

  // ========== INITIAL RECOMMENDATIONS ==========
  initialRecommendations: {
    immediateActions: [{
      action: {
        type: String,
        required: true,
        trim: true
      },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        required: true
      },
      timeframe: String,
      reasoning: String
    }],
    lifestyleAdvice: [{
      advice: {
        type: String,
        required: true,
        trim: true
      },
      category: {
        type: String,
        enum: ['diet', 'exercise', 'rest', 'stress', 'environment', 'other']
      },
      duration: String
    }],
    warningSignsToWatch: [{
      sign: {
        type: String,
        required: true,
        trim: true
      },
      action: {
        type: String,
        required: true,
        trim: true
      },
      urgency: {
        type: String,
        enum: ['monitor', 'contact_doctor', 'seek_immediate_care'],
        required: true
      }
    }],
    followUpRecommendation: {
      recommended: {
        type: Boolean,
        default: false
      },
      timeframe: {
        type: String,
        enum: ['1_day', '3_days', '1_week', '2_weeks', '1_month', '3_months']
      },
      reason: String,
      parameters: [String]
    }
  },

  // ========== ANALYSIS METADATA ==========
  analysisMetadata: {
    modelVersion: {
      type: String,
      required: true,
      default: 'basic_v1.0'
    },
    processingTime: {
      type: Number, // in milliseconds
      required: true
    },
    confidence: {
      overall: {
        type: Number,
        min: 0,
        max: 1,
        required: true
      },
      specialty: {
        type: Number,
        min: 0,
        max: 1
      },
      urgency: {
        type: Number,
        min: 0,
        max: 1
      },
      assessment: {
        type: Number,
        min: 0,
        max: 1
      }
    },
    dataQuality: {
      completeness: {
        type: Number,
        min: 0,
        max: 1
      },
      clarity: {
        type: Number,
        min: 0,
        max: 1
      },
      medicalRelevance: {
        type: Number,
        min: 0,
        max: 1
      }
    },
    limitations: [String],
    disclaimers: [String]
  },

  // ========== ACCESS AND USAGE ==========
  accessInfo: {
    doctorAccessed: {
      type: Boolean,
      default: false
    },
    accessedAt: Date,
    accessCount: {
      type: Number,
      default: 0
    },
    lastAccessedAt: Date,
    viewDuration: Number, // in seconds
    feedbackProvided: {
      type: Boolean,
      default: false
    }
  },

  // ========== DOCTOR FEEDBACK ==========
  doctorFeedback: {
    accuracyRating: {
      type: Number,
      min: 1,
      max: 5
    },
    usefulnessRating: {
      type: Number,
      min: 1,
      max: 5
    },
    specialtyAccuracy: {
      type: Boolean
    },
    urgencyAccuracy: {
      type: Boolean
    },
    actualDiagnosis: {
      type: String,
      trim: true
    },
    actualSpecialty: {
      type: String,
      trim: true
    },
    actualUrgency: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical', 'emergency']
    },
    timeInfluenced: {
      type: Number // minutes saved/added
    },
    comments: {
      type: String,
      maxlength: [1000, 'Comments cannot exceed 1000 characters']
    },
    suggestedImprovements: [String],
    feedbackSubmittedAt: Date
  },

  // ========== STATUS ==========
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed', 'pending_review'],
    default: 'processing',
    required: true
  },
  
  error: {
    message: String,
    code: String,
    timestamp: Date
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
basicAIAnalysisSchema.index({ appointmentId: 1 }, { unique: true });
basicAIAnalysisSchema.index({ doctorId: 1, createdAt: -1 });
basicAIAnalysisSchema.index({ patientIdentifier: 1, createdAt: -1 });
basicAIAnalysisSchema.index({ 'urgencyAssessment.urgencyScore': -1 });
basicAIAnalysisSchema.index({ 'specialtyRecommendation.primary.specialty': 1 });
basicAIAnalysisSchema.index({ status: 1, createdAt: -1 });
basicAIAnalysisSchema.index({ 'accessInfo.doctorAccessed': 1 });

// ========== PRE-SAVE MIDDLEWARE ==========
basicAIAnalysisSchema.pre('save', function(next) {
  // Update access info when doctor accesses
  if (this.isModified('accessInfo.doctorAccessed') && this.accessInfo.doctorAccessed) {
    this.accessInfo.accessedAt = new Date();
    this.accessInfo.lastAccessedAt = new Date();
    this.accessInfo.accessCount += 1;
  }
  
  // Set patient identifier from email if not set
  if (!this.patientIdentifier && this.populated('appointmentId')) {
    this.patientIdentifier = this.appointmentId.patientInfo.email;
  }
  
  next();
});

// ========== INSTANCE METHODS ==========
basicAIAnalysisSchema.methods.markAsAccessed = function() {
  this.accessInfo.doctorAccessed = true;
  this.accessInfo.lastAccessedAt = new Date();
  this.accessInfo.accessCount += 1;
  return this.save();
};

basicAIAnalysisSchema.methods.addDoctorFeedback = function(feedback) {
  this.doctorFeedback = {
    ...this.doctorFeedback,
    ...feedback,
    feedbackSubmittedAt: new Date()
  };
  this.accessInfo.feedbackProvided = true;
  return this.save();
};

basicAIAnalysisSchema.methods.getHighPriorityRecommendations = function() {
  return this.initialRecommendations.immediateActions.filter(
    action => ['high', 'urgent'].includes(action.priority)
  );
};

basicAIAnalysisSchema.methods.getCriticalRedFlags = function() {
  return this.urgencyAssessment.redFlags.filter(
    flag => flag.severity === 'critical'
  );
};

basicAIAnalysisSchema.methods.getTopConditions = function(limit = 3) {
  return this.preliminaryAssessment.possibleConditions
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, limit);
};

basicAIAnalysisSchema.methods.shouldSeekImmediateCare = function() {
  return this.urgencyAssessment.urgencyLevel === 'emergency' ||
         this.urgencyAssessment.urgencyScore >= 8 ||
         this.urgencyAssessment.timeframe === 'immediate';
};

basicAIAnalysisSchema.methods.getSummaryForDoctor = function() {
  return {
    urgency: {
      score: this.urgencyAssessment.urgencyScore,
      level: this.urgencyAssessment.urgencyLevel,
      timeframe: this.urgencyAssessment.timeframe
    },
    specialty: {
      primary: this.specialtyRecommendation.primary.specialty,
      confidence: this.specialtyRecommendation.primary.confidence
    },
    topConditions: this.getTopConditions(),
    criticalFlags: this.getCriticalRedFlags(),
    keySymptoms: this.symptomProcessing.extractedSymptoms
      .filter(s => s.confidence > 0.7)
      .map(s => s.symptom),
    immediateActions: this.getHighPriorityRecommendations()
  };
};

// ========== STATIC METHODS ==========
basicAIAnalysisSchema.statics.findByDoctor = function(doctorId, options = {}) {
  const query = { doctorId: doctorId };
  
  if (options.accessed !== undefined) {
    query['accessInfo.doctorAccessed'] = options.accessed;
  }
  
  if (options.urgencyLevel) {
    query['urgencyAssessment.urgencyLevel'] = options.urgencyLevel;
  }
  
  if (options.specialty) {
    query['specialtyRecommendation.primary.specialty'] = new RegExp(options.specialty, 'i');
  }
  
  return this.find(query)
    .populate('appointmentId', 'patientInfo appointmentDetails status')
    .sort({ createdAt: -1 });
};

basicAIAnalysisSchema.statics.findCriticalCases = function(doctorId) {
  return this.find({
    doctorId: doctorId,
    $or: [
      { 'urgencyAssessment.urgencyLevel': 'emergency' },
      { 'urgencyAssessment.urgencyScore': { $gte: 8 } },
      { 'urgencyAssessment.timeframe': 'immediate' }
    ],
    status: 'completed'
  })
  .populate('appointmentId', 'patientInfo appointmentDetails status')
  .sort({ 'urgencyAssessment.urgencyScore': -1 });
};

basicAIAnalysisSchema.statics.getAnalyticsForDoctor = function(doctorId, startDate, endDate) {
  const matchStage = {
    doctorId: mongoose.Types.ObjectId(doctorId),
    status: 'completed'
  };
  
  if (startDate && endDate) {
    matchStage.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalAnalyses: { $sum: 1 },
        accessedAnalyses: {
          $sum: { $cond: ['$accessInfo.doctorAccessed', 1, 0] }
        },
        averageUrgencyScore: { $avg: '$urgencyAssessment.urgencyScore' },
        criticalCases: {
          $sum: { 
            $cond: [
              { $gte: ['$urgencyAssessment.urgencyScore', 8] }, 
              1, 
              0
            ] 
          }
        },
        averageConfidence: { $avg: '$analysisMetadata.confidence.overall' },
        averageProcessingTime: { $avg: '$analysisMetadata.processingTime' },
        feedbackCount: {
          $sum: { $cond: ['$accessInfo.feedbackProvided', 1, 0] }
        },
        averageAccuracyRating: { $avg: '$doctorFeedback.accuracyRating' },
        averageUsefulnessRating: { $avg: '$doctorFeedback.usefulnessRating' }
      }
    }
  ]);
};

basicAIAnalysisSchema.statics.findPatientsRequiringFollowUp = function(doctorId) {
  return this.find({
    doctorId: doctorId,
    'initialRecommendations.followUpRecommendation.recommended': true,
    status: 'completed'
  })
  .populate('appointmentId', 'patientInfo appointmentDetails status')
  .sort({ 'initialRecommendations.followUpRecommendation.timeframe': 1 });
};

// ========== VIRTUAL FIELDS ==========
basicAIAnalysisSchema.virtual('isHighUrgency').get(function() {
  return this.urgencyAssessment.urgencyScore >= 7;
});

basicAIAnalysisSchema.virtual('primarySpecialty').get(function() {
  return this.specialtyRecommendation.primary.specialty;
});

basicAIAnalysisSchema.virtual('hasRedFlags').get(function() {
  return this.urgencyAssessment.redFlags.length > 0;
});

basicAIAnalysisSchema.virtual('topCondition').get(function() {
  if (this.preliminaryAssessment.possibleConditions.length === 0) return null;
  return this.preliminaryAssessment.possibleConditions
    .sort((a, b) => b.confidence - a.confidence)[0];
});

basicAIAnalysisSchema.virtual('analysisAge').get(function() {
  return new Date() - this.createdAt;
});

module.exports = mongoose.model('BasicAIAnalysis', basicAIAnalysisSchema);
