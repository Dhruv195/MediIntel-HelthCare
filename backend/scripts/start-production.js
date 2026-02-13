#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class ProcessManager {
  constructor() {
    this.process = null;
    this.restartCount = 0;
    this.maxRestarts = 10;
    this.restartDelay = 5000; // 5 seconds
    this.isShuttingDown = false;
    
    this.setupSignalHandlers();
  }

  start() {
    if (this.isShuttingDown) {
      console.log('🛑 Shutdown in progress, not starting new process');
      return;
    }

    console.log(`🚀 Starting MediIntel Backend (attempt ${this.restartCount + 1})`);
    
    this.process = spawn('node', ['server.js'], {
      cwd: process.cwd(),
      stdio: 'inherit',
      env: { ...process.env }
    });

    this.process.on('exit', (code, signal) => {
      if (this.isShuttingDown) {
        console.log('✅ Process shutdown completed');
        return;
      }

      console.log(`⚠️  Process exited with code ${code} and signal ${signal}`);
      
      if (this.restartCount < this.maxRestarts) {
        this.restartCount++;
        console.log(`🔄 Restarting in ${this.restartDelay/1000} seconds... (${this.restartCount}/${this.maxRestarts})`);
        
        setTimeout(() => {
          this.start();
        }, this.restartDelay);
      } else {
        console.log(`❌ Max restart attempts (${this.maxRestarts}) reached. Process manager stopping.`);
        process.exit(1);
      }
    });

    this.process.on('error', (error) => {
      console.error(`🚨 Process error: ${error.message}`);
    });

    // Reset restart count on successful run (after 60 seconds)
    setTimeout(() => {
      if (this.process && !this.process.killed) {
        console.log('✅ Process stable for 60 seconds, resetting restart counter');
        this.restartCount = 0;
      }
    }, 60000);
  }

  setupSignalHandlers() {
    const shutdown = (signal) => {
      console.log(`\n🛑 ${signal} received by process manager`);
      this.isShuttingDown = true;
      
      if (this.process && !this.process.killed) {
        console.log('📤 Forwarding shutdown signal to backend process...');
        this.process.kill(signal);
        
        // Force kill after 30 seconds if graceful shutdown fails
        setTimeout(() => {
          if (this.process && !this.process.killed) {
            console.log('⚡ Force killing process...');
            this.process.kill('SIGKILL');
          }
        }, 30000);
      } else {
        process.exit(0);
      }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  }

  // Health monitoring
  startHealthCheck() {
    setInterval(async () => {
      try {
        const http = require('http');
        const options = {
          hostname: 'localhost',
          port: process.env.PORT || 5000,
          path: '/api/v1/health',
          method: 'GET',
          timeout: 5000
        };

        const req = http.request(options, (res) => {
          if (res.statusCode === 200) {
            // Process is healthy
          } else {
            console.log(`⚠️  Health check returned status ${res.statusCode}`);
          }
        });

        req.on('error', () => {
          console.log('❌ Health check failed - process may be unresponsive');
        });

        req.on('timeout', () => {
          console.log('⏰ Health check timed out');
          req.destroy();
        });

        req.end();
      } catch (error) {
        console.log('🔍 Health check error:', error.message);
      }
    }, 30000); // Every 30 seconds
  }
}

// Start the process manager
const manager = new ProcessManager();

console.log('🎯 MediIntel Backend Process Manager');
console.log('📊 Features: Auto-restart, Health monitoring, Graceful shutdown');
console.log('🔧 Max restarts:', manager.maxRestarts);
console.log('⏱️  Restart delay:', manager.restartDelay + 'ms\n');

manager.start();
manager.startHealthCheck();

// Keep the manager alive
process.stdin.resume();