const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const passport = require('passport');
const session = require('express-session');
const healthMonitor = require('./utils/healthMonitor');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const appointmentRoutes = require('./routes/appointments');
const diagnosticRoutes = require('./routes/diagnostics');
const analyticsRoutes = require('./routes/analytics');
const aiRoutes = require('./routes/ai');
const organizationRoutes = require('./routes/organizations');
const documentRoutes = require('./routes/documents');
const publicRoutes = require('./routes/public');
const patientRoutes = require('./routes/patients');
const visitRoutes = require('./routes/visits');

const app = express();
const PORT = process.env.PORT || 5000;

// Global error handlers to prevent crashes
process.on('uncaughtException', (error) => {
  console.error('🚨 Uncaught Exception:', error);
  console.error('📝 Error logged: [process]', error.message);
  console.log('⚠️  Process continuing despite error');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
  console.error('📝 Error logged: [promise]', reason);
  console.log('⚠️  Process continuing despite error');
});

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting (exclude health endpoint and authenticated users get higher limits)
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes
  max: (req, res) => {
    // Higher limits for authenticated users
    if (req.headers.authorization) {
      return 5000; // 5000 requests per 15 minutes for authenticated users
    }
    return 1000; // 1000 requests per 15 minutes for unauthenticated users
  },
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil((process.env.RATE_LIMIT_WINDOW || 15) * 60 / 60) // minutes
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for health check and test endpoints
    return req.path === '/api/v1/health' || req.path === '/api/v1/test-db';
  }
});
app.use('/api/', limiter);

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session middleware for passport
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// MongoDB Connection with retry mechanism
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediintel?authSource=admin';
console.log('🔧 Using MongoDB URI:', mongoUri);

// Connection options - modern and compatible
const mongoOptions = {
  // Connection timeouts
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
  
  // Connection pool settings
  maxPoolSize: 10,
  minPoolSize: 2,
  maxIdleTimeMS: 30000,
  
  // Retry settings
  retryWrites: true,
  retryReads: true,
  
  // Heartbeat settings
  heartbeatFrequencyMS: 10000
};

// Retry connection function
let connectionAttempts = 0;
const maxRetries = 3;

function connectWithRetry() {
  console.log(`🔧 Attempting MongoDB connection (attempt ${connectionAttempts + 1}/${maxRetries})...`);
  
  mongoose.connect(mongoUri, mongoOptions)
    .then(() => {
      console.log('✅ Connected to MongoDB successfully!');
      console.log('📍 Database URI:', mongoUri);
      connectionAttempts = 0; // Reset counter on success
    })
    .catch((error) => {
      connectionAttempts++;
      console.error(`❌ MongoDB connection attempt ${connectionAttempts} failed:`, error.message);
      
      if (connectionAttempts < maxRetries) {
        console.log(`🔄 Retrying in 2 seconds... (${maxRetries - connectionAttempts} attempts remaining)`);
        setTimeout(connectWithRetry, 2000);
      } else {
        console.error('❌ All connection attempts failed. Running in demo mode without database.');
        console.log('💡 Troubleshooting tips:');
        console.log('   - Make sure MongoDB service is running');
        console.log('   - Check if port 27017 is available');
        console.log('   - Try restarting MongoDB service');
        console.log('   - Check MongoDB logs for errors');
        
        // Continue without database for demo purposes
      }
    });
}

// Start connection process
connectWithRetry();

// Wait for MongoDB connection before starting server
mongoose.connection.once('open', () => {
  console.log('🚀 MongoDB connection established, starting server...');
  
  // Start server only after MongoDB is connected
  app.listen(PORT, () => {
    console.log(`🚀 MediIntel Backend API running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/v1/health`);
    console.log(`💾 Database: Connected to ${mongoose.connection.name}`);
  });
});

// Handle MongoDB connection errors during startup
mongoose.connection.on('error', (err) => {
  console.error('🔴 MongoDB connection error during startup:', err);
  if (mongoose.connection.readyState === 0) {
    console.log('🔄 Retrying MongoDB connection...');
    setTimeout(connectWithRetry, 5000);
  }
});

// MongoDB connection event handlers
mongoose.connection.on('connected', () => {
  console.log('🟢 MongoDB connected');
});

mongoose.connection.on('disconnected', () => {
  console.log('🟡 MongoDB disconnected');
  // Attempt to reconnect if this wasn't a manual disconnect
  if (mongoose.connection.readyState === 0) {
    console.log('🔄 Attempting to reconnect to MongoDB...');
    setTimeout(() => {
      if (mongoose.connection.readyState === 0) {
        connectWithRetry();
      }
    }, 5000);
  }
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});

mongoose.connection.on('close', () => {
  console.log('🔌 MongoDB connection closed');
});

// Prevent mongoose from closing the connection on process exit
mongoose.connection.on('SIGINT', () => {
  console.log('🛑 Received SIGINT, keeping MongoDB connection alive');
});

mongoose.connection.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM, keeping MongoDB connection alive');
});

// Keep MongoDB connection alive with periodic ping
setInterval(() => {
  if (mongoose.connection.readyState === 1) {
    // Ping the database to keep connection alive (modern way)
    try {
      mongoose.connection.db.admin().ping()
        .then(() => {
          // Connection is alive, no need to log
        })
        .catch((err) => {
          console.log('⚠️  MongoDB ping failed, connection might be stale');
        });
    } catch (error) {
      // If ping method is not available, just check connection state
      if (mongoose.connection.readyState !== 1) {
        console.log('⚠️  MongoDB connection state changed');
      }
    }
  }
}, 300000); // Every 5 minutes

// Health check endpoint with detailed monitoring
app.get('/api/v1/health', (req, res) => {
  const health = healthMonitor.getHealth();
  const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const statusCode = health.status === 'healthy' && mongoStatus === 'connected' ? 200 : 503;
  
  res.status(statusCode).json({
    status: statusCode === 200 ? 'OK' : 'ERROR',
    service: 'MediIntel Backend API',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    mongodb: {
      status: mongoStatus,
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host || 'unknown',
      port: mongoose.connection.port || 'unknown',
      name: mongoose.connection.name || 'unknown'
    },
    health: health
  });
});

// Test database connection endpoint
app.get('/api/v1/test-db', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      // Test a simple database operation
      const result = await mongoose.connection.db.admin().ping();
      res.json({
        status: 'success',
        message: 'Database connection is working',
        ping: result,
        readyState: mongoose.connection.readyState,
        host: mongoose.connection.host,
        port: mongoose.connection.port
      });
    } else {
      res.status(503).json({
        status: 'error',
        message: 'Database not connected',
        readyState: mongoose.connection.readyState
      });
    }
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Database test failed',
      error: error.message
    });
  }
});

// API Routes
app.use('/api/v1/public', publicRoutes); // Public routes FIRST - no auth required
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/patients', patientRoutes);
app.use('/api/v1/visits', visitRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/diagnostics', diagnosticRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/organizations', organizationRoutes);
app.use('/api/v1/documents', documentRoutes);

// Serve uploaded files
app.use('/api/v1/uploads', express.static('uploads'));
app.use('/uploads', express.static('uploads'));

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('❌ API Error:', error);
  console.error('📝 Error logged: [api]', error.message);
  
  // Prevent server crash - always send a response
  try {
    // Mongoose validation error
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation Error',
        details: errors
      });
    }
    
    // Mongoose duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || 'field';
      return res.status(400).json({
        error: 'Duplicate Error',
        message: `${field} already exists`
      });
    }
    
    // MongoDB connection error
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerError') {
      console.error('🔌 MongoDB Error - but server staying online');
      return res.status(503).json({
        error: 'Database temporarily unavailable',
        message: 'Please try again in a moment'
      });
    }
    
    // JWT error
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token'
      });
    }
    
    // Cast error (invalid ObjectId)
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Please provide a valid ID'
      });
    }
    
    // Default error - ensure we always respond
    const status = error.status || error.statusCode || 500;
    const message = error.message || 'Internal Server Error';
    
    return res.status(status).json({
      error: message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  } catch (responseError) {
    // Last resort - if even error handling fails
    console.error('🚨 Critical: Error handler failed:', responseError);
    console.log('⚠️  Attempting emergency response');
    
    try {
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Server encountered an error but is still running'
      });
    } catch (finalError) {
      console.error('🚨 FATAL: Cannot send error response:', finalError);
    }
  }
});

// Graceful shutdown using health monitor
process.on('SIGTERM', () => healthMonitor.gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => healthMonitor.gracefulShutdown('SIGINT'));

// Prevent backend crashes from uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('🚨 Uncaught Exception:', error);
  console.error('📝 Error logged: [process]', error.message);
  console.log('⚠️  Process continuing despite error');
  // Don't exit - keep server running
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
  console.error('📝 Error logged: [promise]', reason?.message || reason);
  console.log('⚠️  Process continuing despite error');
  // Don't exit - keep server running
});

module.exports = app;