const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  // ========== ASSOCIATIONS ==========
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient reference is required']
  },
  
  visit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit'
  },
  
  clinic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Clinic reference is required']
  },
  
  // ========== DOCUMENT DETAILS ==========
  title: {
    type: String,
    required: [true, 'Document title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  
  documentType: {
    type: String,
    enum: [
      'prescription',
      'lab_report',
      'radiology_report',
      'discharge_summary',
      'referral_letter',
      'medical_certificate',
      'invoice',
      'consent_form',
      'insurance_claim',
      'other'
    ],
    required: [true, 'Document type is required']
  },
  
  category: {
    type: String,
    enum: ['medical', 'administrative', 'financial', 'legal'],
    default: 'medical'
  },
  
  // ========== FILE INFORMATION ==========
  fileName: {
    type: String,
    required: [true, 'File name is required']
  },
  
  filePath: {
    type: String,
    required: [true, 'File path is required']
  },
  
  fileSize: {
    type: Number,
    required: true
  },
  
  mimeType: {
    type: String,
    required: true
  },
  
  fileExtension: {
    type: String,
    required: true
  },
  
  // ========== METADATA ==========
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  tags: [{
    type: String,
    trim: true
  }],
  
  // ========== UPLOAD INFORMATION ==========
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  
  // ========== DOCUMENT DATES ==========
  documentDate: {
    type: Date,
    default: Date.now
  },
  
  expiryDate: {
    type: Date
  },
  
  // ========== SECURITY ==========
  isConfidential: {
    type: Boolean,
    default: false
  },
  
  accessLog: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    accessTime: Date,
    action: {
      type: String,
      enum: ['view', 'download', 'share']
    }
  }],
  
  // ========== STATUS ==========
  isActive: {
    type: Boolean,
    default: true
  },
  
  isDeleted: {
    type: Boolean,
    default: false
  },
  
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  deletedAt: Date,
  
  // ========== SHARING ==========
  isShared: {
    type: Boolean,
    default: false
  },
  
  shareLink: String,
  shareExpiry: Date,
  
  // ========== VERIFICATION ==========
  isVerified: {
    type: Boolean,
    default: false
  },
  
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  verifiedAt: Date,
  
  // ========== RELATED DOCUMENTS ==========
  relatedDocuments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ========== INDEXES ==========
documentSchema.index({ patient: 1, documentDate: -1 });
documentSchema.index({ visit: 1 });
documentSchema.index({ clinic: 1, documentType: 1 });
documentSchema.index({ title: 'text', description: 'text' });

// ========== VIRTUALS ==========
documentSchema.virtual('displaySize').get(function() {
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (this.fileSize === 0) return '0 Bytes';
  const i = parseInt(Math.floor(Math.log(this.fileSize) / Math.log(1024)));
  return Math.round(this.fileSize / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});

documentSchema.virtual('isExpired').get(function() {
  return this.expiryDate && this.expiryDate < new Date();
});

// ========== METHODS ==========
documentSchema.methods.markAsDeleted = async function(userId) {
  this.isDeleted = true;
  this.deletedBy = userId;
  this.deletedAt = new Date();
  this.isActive = false;
  return this.save();
};

documentSchema.methods.verify = async function(userId) {
  this.isVerified = true;
  this.verifiedBy = userId;
  this.verifiedAt = new Date();
  return this.save();
};

documentSchema.methods.logAccess = async function(userId, action) {
  this.accessLog.push({
    user: userId,
    accessTime: new Date(),
    action: action
  });
  return this.save();
};

documentSchema.methods.generateShareLink = async function(expiryHours = 24) {
  const shareId = mongoose.Types.ObjectId().toString();
  this.isShared = true;
  this.shareLink = shareId;
  this.shareExpiry = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
  return this.save();
};

// ========== STATICS ==========
documentSchema.statics.findByPatient = function(patientId, options = {}) {
  const query = {
    patient: patientId,
    isDeleted: false,
    isActive: true
  };
  
  if (options.documentType) {
    query.documentType = options.documentType;
  }
  
  if (options.visitId) {
    query.visit = options.visitId;
  }
  
  return this.find(query)
    .sort({ documentDate: -1 })
    .populate('uploadedBy', 'name')
    .populate('visit', 'visitDate tokenNumber');
};

documentSchema.statics.getDocumentStats = async function(clinicId) {
  return this.aggregate([
    {
      $match: {
        clinic: mongoose.Types.ObjectId(clinicId),
        isDeleted: false
      }
    },
    {
      $group: {
        _id: '$documentType',
        count: { $sum: 1 },
        totalSize: { $sum: '$fileSize' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

// ========== HOOKS ==========
documentSchema.pre('save', function(next) {
  // Extract file extension from fileName
  if (this.fileName && !this.fileExtension) {
    const parts = this.fileName.split('.');
    if (parts.length > 1) {
      this.fileExtension = parts.pop().toLowerCase();
    }
  }
  
  // Set category based on documentType
  if (this.isModified('documentType')) {
    switch (this.documentType) {
      case 'invoice':
      case 'insurance_claim':
        this.category = 'financial';
        break;
      case 'consent_form':
        this.category = 'legal';
        break;
      case 'medical_certificate':
        this.category = 'administrative';
        break;
      default:
        this.category = 'medical';
    }
  }
  
  next();
});

const Document = mongoose.model('Document', documentSchema);

module.exports = Document;
