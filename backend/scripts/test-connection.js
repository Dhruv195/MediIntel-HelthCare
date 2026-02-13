const mongoose = require('mongoose');
const User = require('../models/User');

async function testConnection() {
  try {
    console.log('Testing MongoDB connection...');
    
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/mediintel');
    console.log('✅ Connected to MongoDB successfully!');
    
    // Test query
    const userCount = await User.countDocuments();
    console.log(`📊 Total users in database: ${userCount}`);
    
    const users = await User.find().select('name email role');
    console.log('\n👥 Users in database:');
    users.forEach(user => {
      console.log(`   - ${user.role}: ${user.name} (${user.email})`);
    });
    
    // Test finding a specific user
    const testUser = await User.findByEmail('patient1@mediintel.com');
    if (testUser) {
      console.log('\n✅ Successfully found test user:', testUser.name);
    } else {
      console.log('\n❌ Test user not found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    process.exit(1);
  }
}

testConnection();