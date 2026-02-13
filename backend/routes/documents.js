const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, param, validationResult } = require('express-validator');
const Document = require('../models/Document');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    // Allow specific file types
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and documents are allowed!'));
    }
  }
});

// POST /api/v1/documents/upload - Upload documents
router.post('/upload', 
  authenticateToken,
  upload.array('documents', 5), // Max 5 files
  async (req, res) => {
    try {
      const { visitId } = req.body;
      
      if (!visitId) {
        return res.status(400).json({
          error: 'Visit ID is required'
        });
      }

      // Verify visit exists
      const visit = await Visit.findById(visitId).populate('patient');
      if (!visit) {
        return res.status(404).json({
          error: 'Visit not found'
        });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          error: 'No files uploaded'
        });
      }

      const savedDocuments = [];

      // Process each uploaded file
      for (const file of req.files) {
        // Extract file extension
        const fileExtension = path.extname(file.originalname).toLowerCase().slice(1);
        
        const document = new Document({
          patient: visit.patient._id,
          visit: visitId,
          clinic: visit.clinic,
          title: file.originalname,
          documentType: 'other', // Default type
          fileName: file.originalname,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype,
          fileExtension: fileExtension,
          uploadedBy: req.user._id,
          uploadedAt: new Date()
        });

        await document.save();
        savedDocuments.push(document);

        console.log(`📄 Document saved: ${file.originalname} for visit ${visitId}`);
      }

      // Update visit with document references
      visit.documents = visit.documents || [];
      visit.documents.push(...savedDocuments.map(doc => doc._id));
      await visit.save();

      res.json({
        message: `${savedDocuments.length} document(s) uploaded successfully`,
        documents: savedDocuments.map(doc => ({
          _id: doc._id,
          filename: doc.filename,
          mimetype: doc.mimetype,
          size: doc.size,
          uploadedAt: doc.uploadedAt
        }))
      });

    } catch (error) {
      console.error('Document upload error:', error);
      res.status(500).json({
        error: 'Failed to upload documents',
        message: error.message
      });
    }
  }
);

// GET /api/v1/documents/patient/:patientId - Get patient documents
router.get('/patient/:patientId',
  authenticateToken,
  param('patientId').isMongoId(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }

      const documents = await Document.find({ 
        patient: req.params.patientId 
      })
      .populate('visit', 'date chiefComplaints')
      .populate('uploadedBy', 'name')
      .sort({ uploadedAt: -1 });

      res.json({
        documents,
        total: documents.length
      });

    } catch (error) {
      console.error('Get patient documents error:', error);
      res.status(500).json({
        error: 'Failed to get patient documents',
        message: error.message
      });
    }
  }
);

// GET /api/v1/documents/visit/:visitId - Get visit documents
router.get('/visit/:visitId',
  authenticateToken,
  param('visitId').isMongoId(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }

      const documents = await Document.find({ 
        visit: req.params.visitId 
      })
      .populate('uploadedBy', 'name')
      .sort({ uploadedAt: -1 });

      res.json({
        documents,
        total: documents.length
      });

    } catch (error) {
      console.error('Get visit documents error:', error);
      res.status(500).json({
        error: 'Failed to get visit documents',
        message: error.message
      });
    }
  }
);

// Middleware to authenticate either via header or query param
const authenticateTokenFlexible = (req, res, next) => {
  let token = req.headers['authorization'];
  
  // Check for token in query params (for document viewing)
  if (!token && req.query.token) {
    token = 'Bearer ' + req.query.token;
  }
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // Remove 'Bearer ' prefix if present
  if (token.startsWith('Bearer ')) {
    token = token.slice(7);
  }

  // Verify token (you'll need to import jwt and your secret)
  const jwt = require('jsonwebtoken');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// GET /api/v1/documents/:id/download - Download document
router.get('/:id/download',
  authenticateTokenFlexible,
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const document = await Document.findById(req.params.id);
      
      if (!document) {
        return res.status(404).json({
          error: 'Document not found'
        });
      }

      // Check if file exists (use correct field name)
      if (!fs.existsSync(document.filePath)) {
        return res.status(404).json({
          error: 'File not found on server'
        });
      }

      // For viewing in browser (when token in query), use inline disposition
      const disposition = req.query.token ? 'inline' : 'attachment';
      res.setHeader('Content-Disposition', `${disposition}; filename="${document.fileName}"`);
      res.setHeader('Content-Type', document.mimeType);
      
      const fileStream = fs.createReadStream(document.filePath);
      fileStream.pipe(res);

    } catch (error) {
      console.error('Document download error:', error);
      res.status(500).json({
        error: 'Failed to download document',
        message: error.message
      });
    }
  }
);

// DELETE /api/v1/documents/:id - Delete document
router.delete('/:id',
  authenticateToken,
  param('id').isMongoId(),
  async (req, res) => {
    try {
      const document = await Document.findById(req.params.id);
      
      if (!document) {
        return res.status(404).json({
          error: 'Document not found'
        });
      }

      // Delete file from filesystem
      if (fs.existsSync(document.filePath)) {
        fs.unlinkSync(document.filePath);
      }

      // Remove from database
      await Document.findByIdAndDelete(req.params.id);

      // Remove from visit documents array
      await Visit.updateOne(
        { _id: document.visit },
        { $pull: { documents: document._id } }
      );

      res.json({
        message: 'Document deleted successfully'
      });

    } catch (error) {
      console.error('Document delete error:', error);
      res.status(500).json({
        error: 'Failed to delete document',
        message: error.message
      });
    }
  }
);

// DELETE /api/v1/documents/:documentId - Delete a document
router.delete('/:documentId', authenticateToken, async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user._id;

    // Find the document
    const document = await Document.findById(documentId);
    
    if (!document) {
      return res.status(404).json({
        error: 'Document not found'
      });
    }

    // Check if user has permission to delete this document
    // (either doctor who uploaded it or admin)
    if (document.uploadedBy.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete documents you uploaded'
      });
    }

    // Delete the physical file if it exists
    if (document.filePath && fs.existsSync(document.filePath)) {
      try {
        fs.unlinkSync(document.filePath);
        console.log(`📄 Deleted file: ${document.filePath}`);
      } catch (fileError) {
        console.error('Error deleting file:', fileError);
        // Continue with database deletion even if file deletion fails
      }
    }

    // Remove document from database
    await Document.findByIdAndDelete(documentId);

    // If this document was associated with a visit, remove the reference
    if (document.visitId) {
      await Visit.findByIdAndUpdate(
        document.visitId,
        { $pull: { documents: documentId } }
      );
    }

    // If this document was associated with a patient, remove the reference
    if (document.patientId) {
      await Patient.findByIdAndUpdate(
        document.patientId,
        { $pull: { documents: documentId } }
      );
    }

    res.json({
      success: true,
      message: 'Document deleted successfully',
      documentId
    });

  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({
      error: 'Failed to delete document',
      message: error.message
    });
  }
});

module.exports = router;
