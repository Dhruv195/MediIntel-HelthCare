const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = 'uploads';
const medicalImagesDir = path.join(uploadsDir, 'medical-images');
const profileImagesDir = path.join(uploadsDir, 'profile-images');
const documentsDir = path.join(uploadsDir, 'documents');

// Create directories if they don't exist
[uploadsDir, medicalImagesDir, profileImagesDir, documentsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Storage configuration for medical images
const medicalImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, medicalImagesDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp-userId-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userId = req.user ? req.user._id : 'unknown';
    const extension = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, extension);
    
    cb(null, `medical-${userId}-${uniqueSuffix}-${baseName}${extension}`);
  }
});

// Storage configuration for profile images
const profileImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, profileImagesDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userId = req.user ? req.user._id : 'unknown';
    const extension = path.extname(file.originalname);
    
    cb(null, `profile-${userId}-${uniqueSuffix}${extension}`);
  }
});

// Storage configuration for documents
const documentStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, documentsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userId = req.user ? req.user._id : 'unknown';
    const extension = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, extension);
    
    cb(null, `doc-${userId}-${uniqueSuffix}-${baseName}${extension}`);
  }
});

// File filter for medical images
const medicalImageFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/tiff',
    'image/bmp',
    'application/dicom', // DICOM medical images
    'application/pdf'    // Medical reports
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

// File filter for profile images
const profileImageFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

// File filter for documents
const documentFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'image/jpeg',
    'image/png'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

// File size limits
const limits = {
  fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
  files: 10 // Maximum 10 files at once
};

// Medical image upload middleware
const uploadMedicalImages = multer({
  storage: medicalImageStorage,
  fileFilter: medicalImageFilter,
  limits: limits
}).array('medicalImages', 10);

// Profile image upload middleware
const uploadProfileImage = multer({
  storage: profileImageStorage,
  fileFilter: profileImageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB for profile images
  }
}).single('profileImage');

// Document upload middleware
const uploadDocuments = multer({
  storage: documentStorage,
  fileFilter: documentFilter,
  limits: limits
}).array('documents', 5);

// Generic upload middleware
const uploadGeneric = multer({
  storage: multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const userId = req.user ? req.user._id : 'unknown';
      const extension = path.extname(file.originalname);
      const baseName = path.basename(file.originalname, extension);
      
      cb(null, `${userId}-${uniqueSuffix}-${baseName}${extension}`);
    }
  }),
  limits: limits
});

// Error handling middleware for multer
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File size too large',
        message: `Maximum file size is ${limits.fileSize / (1024 * 1024)}MB`
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files',
        message: `Maximum ${limits.files} files allowed`
      });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Unexpected field',
        message: 'File field name not recognized'
      });
    }
    
    return res.status(400).json({
      error: 'Upload error',
      message: error.message
    });
  }
  
  if (error.message.includes('Invalid file type')) {
    return res.status(400).json({
      error: 'Invalid file type',
      message: error.message
    });
  }
  
  next(error);
};

// Utility function to delete uploaded file
const deleteUploadedFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

// Utility function to get file info
const getFileInfo = (file) => {
  return {
    filename: file.filename,
    originalName: file.originalname,
    filePath: file.path,
    fileSize: file.size,
    mimeType: file.mimetype,
    uploadedAt: new Date()
  };
};

module.exports = {
  uploadMedicalImages,
  uploadProfileImage,
  uploadDocuments,
  uploadGeneric,
  handleUploadError,
  deleteUploadedFile,
  getFileInfo,
  limits
};