const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema({
  // ========== SETTING IDENTIFICATION ==========
  key: {
    type: String,
    required: [true, 'Setting key is required'],
    unique: true,
    trim: true,
    uppercase: true
  },
  
  category: {
    type: String,
    required: [true, 'Setting category is required'],
    enum: [
      'BOOKING', 'AI', 'NOTIFICATIONS', 'PAYMENTS', 'SECURITY',
      'GENERAL', 'FEATURES', 'INTEGRATIONS', 'ANALYTICS'
    ]
  },
  
  // ========== SETTING VALUE ==========
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: [true, 'Setting value is required']
  },
  
  dataType: {
    type: String,
    enum: ['string', 'number', 'boolean', 'object', 'array'],
    required: true
  },
  
  // ========== SETTING METADATA ==========
  metadata: {
    name: {
      type: String,
      required: [true, 'Setting name is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Setting description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    defaultValue: mongoose.Schema.Types.Mixed,
    isRequired: {
      type: Boolean,
      default: false
    },
    isEditable: {
      type: Boolean,
      default: true
    },
    isPublic: {
      type: Boolean,
      default: false
    }
  },
  
  // ========== VALIDATION RULES ==========
  validation: {
    minValue: Number,
    maxValue: Number,
    minLength: Number,
    maxLength: Number,
    allowedValues: [mongoose.Schema.Types.Mixed],
    regex: String,
    customValidator: String // Function name for custom validation
  },
  
  // ========== ACCESS CONTROL ==========
  accessControl: {
    roles: [{
      type: String,
      enum: ['super_admin', 'admin', 'doctor', 'nurse', 'receptionist']
    }],
    permissions: [{
      type: String,
      enum: ['read', 'write', 'delete']
    }],
    organizationLevel: {
      type: Boolean,
      default: false // If true, each organization can have its own value
    }
  },
  
  // ========== CHANGE TRACKING ==========
  changeHistory: [{
    previousValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      maxlength: [200, 'Reason cannot exceed 200 characters']
    },
    ipAddress: String,
    userAgent: String
  }],
  
  // ========== STATUS ==========
  isActive: {
    type: Boolean,
    default: true
  },
  
  lastModified: {
    type: Date,
    default: Date.now
  },
  
  modifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
systemSettingsSchema.index({ key: 1 }, { unique: true });
systemSettingsSchema.index({ category: 1, isActive: 1 });
systemSettingsSchema.index({ 'accessControl.organizationLevel': 1 });
systemSettingsSchema.index({ lastModified: -1 });

// ========== PRE-SAVE MIDDLEWARE ==========
systemSettingsSchema.pre('save', function(next) {
  // Track changes
  if (this.isModified('value') && !this.isNew) {
    this.changeHistory.push({
      previousValue: this._original?.value,
      newValue: this.value,
      changedBy: this.modifiedBy,
      changedAt: new Date(),
      reason: this.changeReason || 'Value updated'
    });
  }
  
  // Update last modified
  this.lastModified = new Date();
  
  // Validate data type
  if (!this.isValidDataType()) {
    return next(new Error(`Value does not match expected data type: ${this.dataType}`));
  }
  
  next();
});

systemSettingsSchema.pre('findOneAndUpdate', function(next) {
  this.set({ lastModified: new Date() });
  next();
});

// ========== INSTANCE METHODS ==========
systemSettingsSchema.methods.isValidDataType = function() {
  switch (this.dataType) {
    case 'string':
      return typeof this.value === 'string';
    case 'number':
      return typeof this.value === 'number';
    case 'boolean':
      return typeof this.value === 'boolean';
    case 'object':
      return typeof this.value === 'object' && !Array.isArray(this.value);
    case 'array':
      return Array.isArray(this.value);
    default:
      return false;
  }
};

systemSettingsSchema.methods.validateValue = function() {
  const val = this.validation;
  const value = this.value;
  
  // Check allowed values
  if (val.allowedValues && val.allowedValues.length > 0) {
    if (!val.allowedValues.includes(value)) {
      throw new Error(`Value must be one of: ${val.allowedValues.join(', ')}`);
    }
  }
  
  // Check numeric ranges
  if (this.dataType === 'number') {
    if (val.minValue !== undefined && value < val.minValue) {
      throw new Error(`Value must be at least ${val.minValue}`);
    }
    if (val.maxValue !== undefined && value > val.maxValue) {
      throw new Error(`Value must be at most ${val.maxValue}`);
    }
  }
  
  // Check string length
  if (this.dataType === 'string') {
    if (val.minLength !== undefined && value.length < val.minLength) {
      throw new Error(`Value must be at least ${val.minLength} characters`);
    }
    if (val.maxLength !== undefined && value.length > val.maxLength) {
      throw new Error(`Value must be at most ${val.maxLength} characters`);
    }
    
    // Check regex pattern
    if (val.regex) {
      const regex = new RegExp(val.regex);
      if (!regex.test(value)) {
        throw new Error('Value does not match required pattern');
      }
    }
  }
  
  return true;
};

systemSettingsSchema.methods.canUserAccess = function(user, permission = 'read') {
  // Check if user has required role
  if (this.accessControl.roles && this.accessControl.roles.length > 0) {
    const userRole = user.organizationInfo?.organizationRole || user.role;
    if (!this.accessControl.roles.includes(userRole)) {
      return false;
    }
  }
  
  // Check if user has required permission
  if (this.accessControl.permissions && this.accessControl.permissions.length > 0) {
    if (!this.accessControl.permissions.includes(permission)) {
      return false;
    }
  }
  
  return true;
};

systemSettingsSchema.methods.updateValue = function(newValue, userId, reason) {
  this.value = newValue;
  this.modifiedBy = userId;
  this.changeReason = reason;
  
  // Validate the new value
  this.validateValue();
  
  return this.save();
};

systemSettingsSchema.methods.resetToDefault = function(userId, reason) {
  if (this.metadata.defaultValue !== undefined) {
    return this.updateValue(this.metadata.defaultValue, userId, reason || 'Reset to default value');
  }
  throw new Error('No default value defined for this setting');
};

// ========== STATIC METHODS ==========
systemSettingsSchema.statics.getSetting = function(key, defaultValue = null) {
  return this.findOne({ key: key.toUpperCase(), isActive: true })
    .then(setting => setting ? setting.value : defaultValue);
};

systemSettingsSchema.statics.setSetting = function(key, value, userId, reason) {
  return this.findOneAndUpdate(
    { key: key.toUpperCase() },
    {
      value: value,
      modifiedBy: userId,
      lastModified: new Date(),
      changeReason: reason
    },
    { new: true, runValidators: true }
  );
};

systemSettingsSchema.statics.getSettingsByCategory = function(category, userRole = null) {
  const query = { category: category.toUpperCase(), isActive: true };
  
  if (userRole) {
    query['accessControl.roles'] = { $in: [userRole] };
  }
  
  return this.find(query).sort({ 'metadata.name': 1 });
};

systemSettingsSchema.statics.getPublicSettings = function() {
  return this.find({
    'metadata.isPublic': true,
    isActive: true
  }).select('key value metadata.name metadata.description');
};

systemSettingsSchema.statics.validateSettings = function() {
  return this.find({ isActive: true }).then(settings => {
    const validationErrors = [];
    
    settings.forEach(setting => {
      try {
        setting.validateValue();
      } catch (error) {
        validationErrors.push({
          key: setting.key,
          error: error.message
        });
      }
    });
    
    return validationErrors;
  });
};

systemSettingsSchema.statics.createDefaultSettings = function() {
  const defaultSettings = [
    // BOOKING SETTINGS
    {
      key: 'BOOKING_OTP_EXPIRY_MINUTES',
      category: 'BOOKING',
      value: 10,
      dataType: 'number',
      metadata: {
        name: 'OTP Expiry Time',
        description: 'Time in minutes before OTP expires',
        defaultValue: 10,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      validation: {
        minValue: 1,
        maxValue: 60
      },
      accessControl: {
        roles: ['super_admin', 'admin'],
        permissions: ['read', 'write']
      }
    },
    {
      key: 'BOOKING_MAX_ADVANCE_DAYS',
      category: 'BOOKING',
      value: 30,
      dataType: 'number',
      metadata: {
        name: 'Maximum Advance Booking',
        description: 'Maximum days in advance patients can book appointments',
        defaultValue: 30,
        isRequired: true,
        isEditable: true,
        isPublic: true
      },
      validation: {
        minValue: 1,
        maxValue: 365
      }
    },
    {
      key: 'BOOKING_CANCELLATION_HOURS',
      category: 'BOOKING',
      value: 2,
      dataType: 'number',
      metadata: {
        name: 'Cancellation Window',
        description: 'Minimum hours before appointment for cancellation',
        defaultValue: 2,
        isRequired: true,
        isEditable: true,
        isPublic: true
      },
      validation: {
        minValue: 0.5,
        maxValue: 48
      }
    },
    
    // AI SETTINGS
    {
      key: 'AI_SYMPTOM_ANALYSIS_ENABLED',
      category: 'AI',
      value: true,
      dataType: 'boolean',
      metadata: {
        name: 'Enable Symptom Analysis',
        description: 'Enable AI-powered symptom analysis for booking',
        defaultValue: true,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      accessControl: {
        roles: ['super_admin'],
        permissions: ['read', 'write']
      }
    },
    {
      key: 'AI_CONFIDENCE_THRESHOLD',
      category: 'AI',
      value: 0.7,
      dataType: 'number',
      metadata: {
        name: 'AI Confidence Threshold',
        description: 'Minimum confidence score for AI recommendations',
        defaultValue: 0.7,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      validation: {
        minValue: 0.1,
        maxValue: 1.0
      }
    },
    
    // NOTIFICATION SETTINGS
    {
      key: 'NOTIFICATION_EMAIL_ENABLED',
      category: 'NOTIFICATIONS',
      value: true,
      dataType: 'boolean',
      metadata: {
        name: 'Enable Email Notifications',
        description: 'Enable email notifications for appointments',
        defaultValue: true,
        isRequired: true,
        isEditable: true,
        isPublic: false
      }
    },
    {
      key: 'NOTIFICATION_SMS_ENABLED',
      category: 'NOTIFICATIONS',
      value: true,
      dataType: 'boolean',
      metadata: {
        name: 'Enable SMS Notifications',
        description: 'Enable SMS notifications for appointments',
        defaultValue: true,
        isRequired: true,
        isEditable: true,
        isPublic: false
      }
    },
    {
      key: 'NOTIFICATION_REMINDER_HOURS',
      category: 'NOTIFICATIONS',
      value: [24, 2],
      dataType: 'array',
      metadata: {
        name: 'Reminder Times',
        description: 'Hours before appointment to send reminders',
        defaultValue: [24, 2],
        isRequired: true,
        isEditable: true,
        isPublic: false
      }
    },
    
    // PAYMENT SETTINGS
    {
      key: 'PAYMENT_CURRENCY',
      category: 'PAYMENTS',
      value: 'INR',
      dataType: 'string',
      metadata: {
        name: 'Default Currency',
        description: 'Default currency for payments',
        defaultValue: 'INR',
        isRequired: true,
        isEditable: true,
        isPublic: true
      },
      validation: {
        allowedValues: ['INR', 'USD', 'EUR']
      }
    },
    {
      key: 'PAYMENT_GST_RATE',
      category: 'PAYMENTS',
      value: 18,
      dataType: 'number',
      metadata: {
        name: 'GST Rate',
        description: 'GST rate percentage for medical services',
        defaultValue: 18,
        isRequired: true,
        isEditable: true,
        isPublic: true
      },
      validation: {
        minValue: 0,
        maxValue: 100
      }
    },
    
    // SECURITY SETTINGS
    {
      key: 'SECURITY_SESSION_TIMEOUT_MINUTES',
      category: 'SECURITY',
      value: 480,
      dataType: 'number',
      metadata: {
        name: 'Session Timeout',
        description: 'Session timeout in minutes for inactive users',
        defaultValue: 480,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      validation: {
        minValue: 30,
        maxValue: 1440
      },
      accessControl: {
        roles: ['super_admin'],
        permissions: ['read', 'write']
      }
    },
    {
      key: 'SECURITY_MAX_LOGIN_ATTEMPTS',
      category: 'SECURITY',
      value: 5,
      dataType: 'number',
      metadata: {
        name: 'Max Login Attempts',
        description: 'Maximum failed login attempts before account lock',
        defaultValue: 5,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      validation: {
        minValue: 3,
        maxValue: 10
      }
    },
    
    // GENERAL SETTINGS
    {
      key: 'GENERAL_PLATFORM_NAME',
      category: 'GENERAL',
      value: 'MediIntel',
      dataType: 'string',
      metadata: {
        name: 'Platform Name',
        description: 'Name of the healthcare platform',
        defaultValue: 'MediIntel',
        isRequired: true,
        isEditable: true,
        isPublic: true
      }
    },
    {
      key: 'GENERAL_SUPPORT_EMAIL',
      category: 'GENERAL',
      value: 'support@mediintel.com',
      dataType: 'string',
      metadata: {
        name: 'Support Email',
        description: 'Email address for customer support',
        defaultValue: 'support@mediintel.com',
        isRequired: true,
        isEditable: true,
        isPublic: true
      },
      validation: {
        regex: '^[\\w\\.-]+@[\\w\\.-]+\\.[a-zA-Z]{2,}$'
      }
    },
    {
      key: 'GENERAL_SUPPORTED_LANGUAGES',
      category: 'GENERAL',
      value: ['en', 'hi', 'ta', 'te', 'bn'],
      dataType: 'array',
      metadata: {
        name: 'Supported Languages',
        description: 'List of supported language codes',
        defaultValue: ['en', 'hi', 'ta', 'te', 'bn'],
        isRequired: true,
        isEditable: true,
        isPublic: true
      }
    },
    
    // FEATURE FLAGS
    {
      key: 'FEATURE_PHONE_BOOKING',
      category: 'FEATURES',
      value: false,
      dataType: 'boolean',
      metadata: {
        name: 'Phone Booking',
        description: 'Enable phone booking feature',
        defaultValue: false,
        isRequired: true,
        isEditable: true,
        isPublic: false
      },
      accessControl: {
        roles: ['super_admin'],
        permissions: ['read', 'write']
      }
    },
    {
      key: 'FEATURE_VIDEO_CONSULTATION',
      category: 'FEATURES',
      value: false,
      dataType: 'boolean',
      metadata: {
        name: 'Video Consultation',
        description: 'Enable video consultation feature',
        defaultValue: false,
        isRequired: true,
        isEditable: true,
        isPublic: true
      }
    },
    {
      key: 'FEATURE_HOME_VISIT',
      category: 'FEATURES',
      value: false,
      dataType: 'boolean',
      metadata: {
        name: 'Home Visit',
        description: 'Enable home visit appointments',
        defaultValue: false,
        isRequired: true,
        isEditable: true,
        isPublic: true
      }
    }
  ];
  
  return this.insertMany(defaultSettings, { ordered: false })
    .catch(error => {
      // Ignore duplicate key errors for existing settings
      if (error.code !== 11000) {
        throw error;
      }
    });
};

// ========== VIRTUAL FIELDS ==========
systemSettingsSchema.virtual('displayValue').get(function() {
  if (this.dataType === 'boolean') {
    return this.value ? 'Enabled' : 'Disabled';
  }
  if (this.dataType === 'array') {
    return this.value.join(', ');
  }
  return this.value.toString();
});

systemSettingsSchema.virtual('hasChanged').get(function() {
  return this.changeHistory && this.changeHistory.length > 0;
});

systemSettingsSchema.virtual('lastChange').get(function() {
  if (this.changeHistory && this.changeHistory.length > 0) {
    return this.changeHistory[this.changeHistory.length - 1];
  }
  return null;
});

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
