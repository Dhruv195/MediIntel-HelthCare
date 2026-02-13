require('dotenv').config();
const mongoose = require('mongoose');

console.log('🔧 Testing MongoDB connection with minimal options...\n');

// Test with minimal, modern options
const testOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  maxPoolSize: 5,
  serverSelectionTimeoutMS: 5000
};

console.log('Connection options:', testOptions);
console.log('MongoDB URI:', process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediintel?authSource=admin');

async function testConnection() {
  try {
    console.log('\n🔄 Attempting connection...');
    
    const connection = await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediintel?authSource=admin',
      testOptions
    );
    
    console.log('✅ Connection successful!');
    console.log('Database name:', connection.connection.name);
    console.log('Host:', connection.connection.host);
    console.log('Port:', connection.connection.port);
    console.log('Ready state:', connection.connection.readyState);
    
    // Test a simple operation
    const result = await connection.connection.db.admin().ping();
    console.log('Ping result:', result);
    
    // Close connection
    await mongoose.connection.close();
    console.log('✅ Connection closed successfully');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    if (error.message.includes('options')) {
      console.log('\n💡 The error suggests some options are not supported.');
      console.log('Let\'s try with even more minimal options...');
      
      try {
        console.log('\n🔄 Retrying with minimal options...');
        const minimalOptions = {
          useNewUrlParser: true,
          useUnifiedTopology: true
        };
        
        const connection = await mongoose.connect(
          process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediintel?authSource=admin',
          minimalOptions
        );
        
        console.log('✅ Connection successful with minimal options!');
        await mongoose.connection.close();
        
      } catch (minimalError) {
        console.error('❌ Even minimal connection failed:', minimalError.message);
      }
    }
  }
}

testConnection();
