require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mediintel';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Initialize database with basic schema
async function initializeDatabase() {
  try {
    console.log('🚀 Initializing MediIntel Database...\n');
    
    await connectDB();
    
    // Create collections and basic indexes
    console.log('📋 Creating collections and basic indexes...');
    
    // Create a test user to ensure collections are created
    const User = require('../models/User');
    const Organization = require('../models/Organization');
    const Appointment = require('../models/Appointment');
    const BookingSession = require('../models/BookingSession');
    const BasicAIAnalysis = require('../models/BasicAIAnalysis');
    const SystemSettings = require('../models/SystemSettings');
    
    // Create basic indexes (only if they don't exist)
    console.log('  🔍 Creating indexes...');
    
    try {
      // User indexes
      await User.collection.createIndex({ email: 1 }, { unique: true });
      await User.collection.createIndex({ role: 1, isActive: 1 });
      console.log('    ✅ User indexes created');
    } catch (error) {
      console.log('    ℹ️  User indexes already exist');
    }
    
    try {
      // Organization indexes
      await Organization.collection.createIndex({ name: 1 });
      await Organization.collection.createIndex({ type: 1 });
      console.log('    ✅ Organization indexes created');
    } catch (error) {
      console.log('    ℹ️  Organization indexes already exist');
    }
    
    try {
      // Appointment indexes
      await Appointment.collection.createIndex({ doctorId: 1, 'appointmentDetails.date': -1 });
      await Appointment.collection.createIndex({ 'bookingInfo.bookingId': 1 }, { unique: true });
      console.log('    ✅ Appointment indexes created');
    } catch (error) {
      console.log('    ℹ️  Appointment indexes already exist');
    }
    
    try {
      // BookingSession indexes
      await BookingSession.collection.createIndex({ sessionId: 1 }, { unique: true });
      await BookingSession.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      console.log('    ✅ BookingSession indexes created');
    } catch (error) {
      console.log('    ℹ️  BookingSession indexes already exist');
    }
    
    try {
      // BasicAIAnalysis indexes
      await BasicAIAnalysis.collection.createIndex({ appointmentId: 1 }, { unique: true });
      await BasicAIAnalysis.collection.createIndex({ doctorId: 1 });
      console.log('    ✅ BasicAIAnalysis indexes created');
    } catch (error) {
      console.log('    ℹ️  BasicAIAnalysis indexes already exist');
    }
    
    try {
      // SystemSettings indexes (only create if they don't exist)
      await SystemSettings.collection.createIndex({ key: 1 }, { unique: true });
      console.log('    ✅ SystemSettings indexes created');
    } catch (error) {
      console.log('    ℹ️  SystemSettings indexes already exist');
    }
    
    // Create default system settings
    console.log('  ⚙️  Creating default system settings...');
    const defaultSettings = [
      {
        key: 'SITE_NAME',
        category: 'GENERAL',
        value: 'MediIntel',
        dataType: 'string',
        metadata: {
          name: 'Site Name',
          description: 'The name of the platform',
          defaultValue: 'MediIntel',
          isRequired: true,
          isEditable: true,
          isPublic: true
        },
        accessControl: {
          roles: ['admin'],
          permissions: ['read', 'write']
        }
      },
      {
        key: 'MAINTENANCE_MODE',
        category: 'GENERAL',
        value: false,
        dataType: 'boolean',
        metadata: {
          name: 'Maintenance Mode',
          description: 'Enable/disable maintenance mode',
          defaultValue: false,
          isRequired: false,
          isEditable: true,
          isPublic: true
        },
        accessControl: {
          roles: ['admin'],
          permissions: ['read', 'write']
        }
      },
      {
        key: 'ENABLE_ONLINE_BOOKING',
        category: 'BOOKING',
        value: true,
        dataType: 'boolean',
        metadata: {
          name: 'Enable Online Booking',
          description: 'Allow patients to book appointments online',
          defaultValue: true,
          isRequired: false,
          isEditable: true,
          isPublic: true
        },
        accessControl: {
          roles: ['admin'],
          permissions: ['read', 'write']
        }
      },
      {
        key: 'ENABLE_AI_SYMPTOM_ANALYSIS',
        category: 'AI',
        value: true,
        dataType: 'boolean',
        metadata: {
          name: 'Enable AI Symptom Analysis',
          description: 'Enable AI symptom analysis',
          defaultValue: true,
          isRequired: false,
          isEditable: true,
          isPublic: false
        },
        accessControl: {
          roles: ['admin'],
          permissions: ['read', 'write']
        }
      }
    ];
    
    for (const setting of defaultSettings) {
      try {
        await SystemSettings.findOneAndUpdate(
          { key: setting.key },
          setting,
          { upsert: true }
        );
      } catch (error) {
        console.log(`    ⚠️  Failed to create setting ${setting.key}: ${error.message}`);
      }
    }
    console.log('    ✅ Default system settings created');
    
    // Create a test admin user
    console.log('  👤 Creating test admin user...');
    const existingAdmin = await User.findOne({ email: 'admin@mediintel.com' });
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const adminUser = new User({
        name: 'System Admin',
        email: 'admin@mediintel.com',
        password: hashedPassword,
        role: 'admin',
        verified: true,
        isActive: true,
        basicSettings: {
          emailNotifications: true,
          smsNotifications: true,
          language: 'en',
          timezone: 'Asia/Kolkata'
        }
      });
      
      await adminUser.save();
      console.log('    ✅ Test admin user created (admin@mediintel.com / admin123)');
    } else {
      console.log('    ℹ️  Admin user already exists');
    }
    
    console.log('\n✅ Database initialization completed successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('   Email: admin@mediintel.com');
    console.log('   Password: admin123');
    console.log('\n🌐 You can now start the application and test the registration flow.');
    
  } catch (error) {
    console.error('\n❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
    process.exit(0);
  }
}

// Run initialization
initializeDatabase();
