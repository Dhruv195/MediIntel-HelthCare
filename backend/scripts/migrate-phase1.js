require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import models
const User = require('../models/User');
const Organization = require('../models/Organization');
const Appointment = require('../models/Appointment');
const BookingSession = require('../models/BookingSession');
const BasicAIAnalysis = require('../models/BasicAIAnalysis');
const SystemSettings = require('../models/SystemSettings');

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

// Migration functions
const migrateUsers = async () => {
  console.log('📋 Migrating users...');
  
  try {
    // Remove all patient users
    const deletedPatients = await User.deleteMany({ role: 'patient' });
    console.log(`  ✅ Removed ${deletedPatients.deletedCount} patient users`);

    // Update existing doctor users with new schema fields
    const doctors = await User.find({ role: 'doctor' });
    
    for (const doctor of doctors) {
      // Add professional info if missing
      if (!doctor.professionalInfo) {
        doctor.professionalInfo = {
          medicalLicenseNumber: `MLN${Date.now()}`,
          specializations: {
            primary: 'General Physician',
            secondary: []
          },
          experience: 5,
          qualifications: [],
          languages: ['English', 'Hindi'],
          consultationFees: {
            inPerson: 500,
            video: 300
          },
          bio: 'Experienced medical professional'
        };
      }

      // Add practice info if missing
      if (!doctor.practiceInfo) {
        doctor.practiceInfo = {
          clinicName: 'Default Clinic',
          address: {
            street: '123 Main Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001'
          },
          workingHours: {
            monday: { isWorking: true, start: '09:00', end: '18:00' },
            tuesday: { isWorking: true, start: '09:00', end: '18:00' },
            wednesday: { isWorking: true, start: '09:00', end: '18:00' },
            thursday: { isWorking: true, start: '09:00', end: '18:00' },
            friday: { isWorking: true, start: '09:00', end: '18:00' },
            saturday: { isWorking: true, start: '09:00', end: '14:00' },
            sunday: { isWorking: false }
          },
          appointmentSettings: {
            slotDuration: 30,
            bufferTime: 5,
            maxAdvanceBooking: 30
          }
        };
      }

      // Add analytics if missing
      if (!doctor.analytics) {
        doctor.analytics = {
          totalAppointments: 0,
          completedAppointments: 0,
          cancelledAppointments: 0,
          averageRating: 0,
          totalReviews: 0,
          totalRevenue: 0
        };
      }

      // Add preferences if missing
      if (!doctor.preferences) {
        doctor.preferences = {
          language: 'en',
          timezone: 'Asia/Kolkata',
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '12h'
        };
      }

      // Add notification preferences if missing
      if (!doctor.notificationPreferences) {
        doctor.notificationPreferences = {
          email: {
            appointments: true,
            reminders: true,
            marketing: false,
            reports: true
          },
          sms: {
            appointments: true,
            reminders: true,
            urgent: true
          },
          push: {
            appointments: true,
            messages: true
          }
        };
      }

      await doctor.save();
    }
    
    console.log(`  ✅ Updated ${doctors.length} doctor users`);

  } catch (error) {
    console.error('  ❌ Error migrating users:', error);
    throw error;
  }
};

const migrateAppointments = async () => {
  console.log('📋 Migrating appointments...');
  
  try {
    const appointments = await Appointment.find({});
    let migratedCount = 0;

    for (const appointment of appointments) {
      let updated = false;

      // Convert patientId reference to embedded patientInfo
      if (appointment.patientId && !appointment.patientInfo) {
        const patient = await User.findById(appointment.patientId);
        if (patient) {
          appointment.patientInfo = {
            firstName: patient.name?.firstName || 'Unknown',
            lastName: patient.name?.lastName || '',
            age: patient.age || 30,
            gender: patient.gender || 'prefer-not-to-say',
            phone: patient.contact?.phone || '+91XXXXXXXXXX',
            email: patient.email || 'patient@example.com',
            preferredLanguage: 'en'
          };
          updated = true;
        }
      }

      // Update appointment structure
      if (!appointment.appointmentDetails) {
        appointment.appointmentDetails = {
          date: appointment.date || new Date(),
          timeSlot: {
            start: appointment.time || '10:00',
            end: appointment.endTime || '10:30'
          },
          duration: 30,
          type: 'in_person',
          urgency: 'routine',
          preferredLanguage: 'en'
        };
        updated = true;
      }

      // Add booking info
      if (!appointment.bookingInfo) {
        appointment.bookingInfo = {
          bookingId: `APT${Date.now()}${Math.random().toString(36).substr(2, 5)}`.toUpperCase(),
          source: 'legacy',
          otpVerified: true,
          bookedAt: appointment.createdAt || new Date()
        };
        updated = true;
      }

      // Add fees structure
      if (!appointment.fees) {
        appointment.fees = {
          consultationFee: 500,
          total: 500,
          currency: 'INR',
          paymentStatus: appointment.status === 'completed' ? 'paid' : 'pending'
        };
        updated = true;
      }

      // Add status history
      if (!appointment.statusHistory || appointment.statusHistory.length === 0) {
        appointment.statusHistory = [{
          status: appointment.status || 'confirmed',
          changedAt: appointment.createdAt || new Date(),
          changedBy: appointment.doctorId,
          reason: 'Initial status'
        }];
        updated = true;
      }

      // Remove patientId field
      if (appointment.patientId) {
        appointment.patientId = undefined;
        updated = true;
      }

      if (updated) {
        await appointment.save();
        migratedCount++;
      }
    }

    console.log(`  ✅ Migrated ${migratedCount} appointments`);

  } catch (error) {
    console.error('  ❌ Error migrating appointments:', error);
    throw error;
  }
};

const createDefaultOrganization = async () => {
  console.log('📋 Creating default organization...');
  
  try {
    // Check if any organization exists
    const existingOrg = await Organization.findOne({});
    if (existingOrg) {
      console.log('  ℹ️  Organization already exists, skipping...');
      return;
    }

    // Find an admin user to be the owner
    let owner = await User.findOne({ role: 'admin' });
    
    // If no admin exists, create one
    if (!owner) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      owner = new User({
        email: 'admin@mediintel.com',
        password: hashedPassword,
        role: 'admin',
        name: {
          firstName: 'System',
          lastName: 'Admin'
        },
        verified: true,
        isActive: true
      });
      await owner.save();
      console.log('  ✅ Created default admin user');
    }

    // Create default organization
    const organization = new Organization({
      name: 'MediIntel Default Clinic',
      displayName: 'MediIntel Clinic',
      type: 'clinic',
      registrationInfo: {
        businessLicense: 'BL123456',
        establishedYear: 2023
      },
      contactInfo: {
        email: 'info@mediintel.com',
        phone: {
          primary: '+911234567890'
        },
        address: {
          street: '123 Healthcare Avenue',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001'
        }
      },
      subscription: {
        plan: 'starter',
        seats: {
          total: 5,
          used: 1
        },
        status: 'trial',
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days trial
      },
      createdBy: owner._id,
      admins: [owner._id],
      members: [owner._id]
    });

    await organization.save();

    // Update owner with organization info
    owner.organizationInfo = {
      organizationId: organization._id,
      organizationRole: 'owner',
      permissions: ['all'],
      joinedAt: new Date()
    };
    await owner.save();

    console.log('  ✅ Created default organization');

  } catch (error) {
    console.error('  ❌ Error creating organization:', error);
    throw error;
  }
};

const createSystemSettings = async () => {
  console.log('📋 Creating system settings...');
  
  try {
    const defaultSettings = [
      {
        settingName: 'general.siteName',
        value: 'MediIntel',
        type: 'string',
        description: 'The name of the platform',
        isPublic: true
      },
      {
        settingName: 'general.maintenanceMode',
        value: false,
        type: 'boolean',
        description: 'Enable/disable maintenance mode',
        isPublic: true
      },
      {
        settingName: 'booking.enableOnlineBooking',
        value: true,
        type: 'boolean',
        description: 'Allow patients to book appointments online',
        isPublic: true
      },
      {
        settingName: 'booking.requireOTPVerification',
        value: true,
        type: 'boolean',
        description: 'Require OTP verification for bookings',
        isPublic: false
      },
      {
        settingName: 'ai.enableSymptomAnalysis',
        value: true,
        type: 'boolean',
        description: 'Enable AI symptom analysis',
        isPublic: false
      },
      {
        settingName: 'ai.mockResponsesOnly',
        value: true,
        type: 'boolean',
        description: 'Use mock AI responses (Phase 1)',
        isPublic: false
      }
    ];

    for (const setting of defaultSettings) {
      await SystemSettings.findOneAndUpdate(
        { settingName: setting.settingName },
        setting,
        { upsert: true }
      );
    }

    console.log(`  ✅ Created ${defaultSettings.length} system settings`);

  } catch (error) {
    console.error('  ❌ Error creating system settings:', error);
    throw error;
  }
};

const createIndexes = async () => {
  console.log('📋 Creating indexes...');
  
  try {
    // User indexes
    await User.collection.createIndex({ email: 1 }, { unique: true });
    await User.collection.createIndex({ 'professionalInfo.medicalLicenseNumber': 1 }, { sparse: true, unique: true });
    await User.collection.createIndex({ role: 1, isActive: 1 });
    await User.collection.createIndex({ 'organizationInfo.organizationId': 1 });
    console.log('  ✅ Created User indexes');

    // Appointment indexes
    await Appointment.collection.createIndex({ doctorId: 1, 'appointmentDetails.date': -1 });
    await Appointment.collection.createIndex({ 'bookingInfo.bookingId': 1 }, { unique: true });
    await Appointment.collection.createIndex({ 'patientInfo.email': 1 });
    await Appointment.collection.createIndex({ 'patientInfo.phone': 1 });
    await Appointment.collection.createIndex({ status: 1 });
    console.log('  ✅ Created Appointment indexes');

    // BookingSession indexes
    await BookingSession.collection.createIndex({ sessionId: 1 }, { unique: true });
    await BookingSession.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await BookingSession.collection.createIndex({ 'sessionData.patientInfo.email': 1 });
    console.log('  ✅ Created BookingSession indexes');

    // Organization indexes
    await Organization.collection.createIndex({ name: 1 });
    await Organization.collection.createIndex({ type: 1 });
    await Organization.collection.createIndex({ 'subscription.status': 1 });
    console.log('  ✅ Created Organization indexes');

    // BasicAIAnalysis indexes
    await BasicAIAnalysis.collection.createIndex({ appointmentId: 1 }, { unique: true });
    await BasicAIAnalysis.collection.createIndex({ doctorId: 1 });
    await BasicAIAnalysis.collection.createIndex({ patientIdentifier: 1 });
    console.log('  ✅ Created BasicAIAnalysis indexes');

    // SystemSettings indexes
    await SystemSettings.collection.createIndex({ settingName: 1 }, { unique: true });
    console.log('  ✅ Created SystemSettings indexes');

  } catch (error) {
    console.error('  ❌ Error creating indexes:', error);
    throw error;
  }
};

// Main migration function
const runMigration = async () => {
  console.log('🚀 Starting Phase 1 Migration...\n');
  
  try {
    await connectDB();
    
    // Run migrations in order
    await migrateUsers();
    await migrateAppointments();
    await createDefaultOrganization();
    await createSystemSettings();
    await createIndexes();
    
    console.log('\n✅ Migration completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
    process.exit(0);
  }
};

// Run the migration
runMigration();
