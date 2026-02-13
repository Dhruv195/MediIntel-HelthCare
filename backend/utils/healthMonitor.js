const mongoose = require('mongoose');

class HealthMonitor {
  constructor() {
    this.isHealthy = true;
    this.lastHealthCheck = new Date();
    this.errors = [];
    this.maxErrors = 10;
    
    this.startMonitoring();
  }

  startMonitoring() {
    // Monitor MongoDB connection
    mongoose.connection.on('connected', () => {
      console.log('🟢 MongoDB connected');
      this.isHealthy = true;
      this.clearErrors();
    });

    mongoose.connection.on('error', (err) => {
      console.log('🔴 MongoDB error:', err.message);
      this.addError('mongodb', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('🟡 MongoDB disconnected');
      this.isHealthy = false;
      this.addError('mongodb', 'Database disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🟢 MongoDB reconnected');
      this.isHealthy = true;
      this.clearErrors();
    });

    // Monitor process errors
    process.on('uncaughtException', (error) => {
      console.error('🚨 Uncaught Exception:', error);
      this.addError('process', error.message);
      
      // Don't exit immediately, log and continue
      console.log('⚠️  Process continuing despite error');
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
      this.addError('promise', reason);
    });

    // Periodic health check
    setInterval(() => {
      this.performHealthCheck();
    }, 30000); // Every 30 seconds
  }

  addError(type, message) {
    const error = {
      type,
      message,
      timestamp: new Date(),
      id: Date.now()
    };

    this.errors.unshift(error);
    
    // Keep only recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }

    console.log(`📝 Error logged: [${type}] ${message}`);
  }

  clearErrors() {
    this.errors = [];
  }

  performHealthCheck() {
    this.lastHealthCheck = new Date();
    
    const mongoState = mongoose.connection.readyState;
    const mongoHealthy = mongoState === 1; // 1 = connected
    
    if (!mongoHealthy && this.isHealthy) {
      console.log('⚠️  Health check failed: MongoDB not connected');
      this.isHealthy = false;
    } else if (mongoHealthy && !this.isHealthy) {
      console.log('✅ Health check passed: MongoDB connected');
      this.isHealthy = true;
    }

    // Log health status periodically
    if (this.lastHealthCheck.getMinutes() % 5 === 0 && this.lastHealthCheck.getSeconds() < 30) {
      console.log(`💗 Health Status: ${this.isHealthy ? 'Healthy' : 'Unhealthy'} | MongoDB: ${this.getMongoStatus()}`);
    }
  }

  getMongoStatus() {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };
    return states[mongoose.connection.readyState] || 'unknown';
  }

  getHealth() {
    return {
      status: this.isHealthy ? 'healthy' : 'unhealthy',
      timestamp: this.lastHealthCheck,
      mongodb: {
        status: this.getMongoStatus(),
        readyState: mongoose.connection.readyState
      },
      recentErrors: this.errors.slice(0, 5), // Last 5 errors
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      pid: process.pid
    };
  }

  // Graceful shutdown handler
  async gracefulShutdown(signal) {
    console.log(`\n🛑 ${signal} received. Starting graceful shutdown...`);
    
    try {
      // Give ongoing requests time to complete
      console.log('⏳ Waiting for ongoing requests to complete...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Only close MongoDB connection if explicitly shutting down
      if (signal === 'SIGTERM' || signal === 'SIGINT') {
        console.log('🔌 Closing MongoDB connection...');
        await mongoose.connection.close();
        console.log('✅ MongoDB connection closed.');
      } else {
        console.log('🔄 Keeping MongoDB connection alive for other signals');
      }
      
      console.log('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during graceful shutdown:', error);
      process.exit(1);
    }
  }
}

module.exports = new HealthMonitor();