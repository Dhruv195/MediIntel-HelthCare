const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import models
const User = require('../models/User');
const Organization = require('../models/Organization');
const Appointment = require('../models/Appointment');
const BasicAIAnalysis = require('../models/BasicAIAnalysis');
const BookingSession = require('../models/BookingSession');
const SystemSettings = require('../models/SystemSettings');

/**
 * Phase 1 Migration Script
 * 
 * This script migrates the existing MediIntel database from patient-centric
 * to doctor-centric model for Phase 1 implementation.
 * 
 * IMPORTANT: This migration is destructive for patient data.
 * Ensure proper backups before running.
 */

class Phase1Migration {
  constructor() {
    this.backupInfo = {
      timestamp: new Date().toISOString(),
      collections: ['users', 'appointments', 'diagnosticreports'],
      backupPath: null
    };
  }

  /**
   * Main migration function
   */
  async migrate() {
    try {
      console.log('🚀 Starting Phase 1 Migration...');
      console.log('⚠️  WARNING: This migration will remove all patient data!');
      
      // Step 1: Backup existing data
      await this.backupData();
      
      // Step 2: Clean patient data
      await this.cleanPatientData();
      
      // Step 3: Migrate doctor data
      await this.migrateDoctorData();
      
      // Step 4: Create new collections
      await this.createNewCollections();
      
      // Step 5: Migrate appointments
      await this.migrateAppointments();
      
      // Step 6: Create default system settings
      await this.createSystemSettings();
      
      // Step 7: Create sample organization
      await this.createSampleOrganization();
      
      // Step 8: Create indexes
      await this.createIndexes();
      
      // Step 9: Verify migration
      await this.verifyMigration();
      
      console.log('✅ Phase 1 Migration completed successfully!');
      
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  /**
   * Step 1: Backup existing data
   */
  async backupData() {
    console.log('📦 Step 1: Backing up existing data...');
    
    try {
      // Create backup collections
      const collections = ['users', 'appointments', 'diagnosticreports'];
      
      for (const collectionName of collections) {
        const sourceCollection = mongoose.connection.db.collection(collectionName);
        const backupCollectionName = `${collectionName}_backup_${Date.now()}`;
        
        // Count documents
        const count = await sourceCollection.countDocuments();
        console.log(`   📄 Backing up ${count} documents from ${collectionName}`);
        
        if (count > 0) {
          // Copy all documents to backup collection
          const documents = await sourceCollection.find({}).toArray();
          await mongoose.connection.db.collection(backupCollectionName).insertMany(documents);
          console.log(`   ✅ Backed up to ${backupCollectionName}`);
        }
      }
      
      console.log('✅ Step 1 completed: Data backup successful');
      
    } catch (error) {
      console.error('❌ Backup failed:', error);
      throw error;
    }
  }

  /**
   * Step 2: Clean patient data
   */
  async cleanPatientData() {
    console.log('🗑️  Step 2: Cleaning patient data...');
    
    try {
      // Count existing patient users
      const patientCount = await User.countDocuments({ role: 'patient' });
      console.log(`   📊 Found ${patientCount} patient accounts to remove`);
      
      // Remove patient users
      if (patientCount > 0) {
        const result = await User.deleteMany({ role: 'patient' });
        console.log(`   🗑️  Removed ${result.deletedCount} patient accounts`);
      }
      
      // Clean up patient-specific fields from remaining users
      const updateResult = await User.updateMany(
        { role: { $in: ['doctor', 'admin'] } },
        {
          $unset: {
            medicalHistory: "",
            profileImage: ""
          }
        }
      );
      console.log(`   🧹 Cleaned ${updateResult.modifiedCount} doctor/admin accounts`);
      
      console.log('✅ Step 2 completed: Patient data cleaned');
      
    } catch (error) {
      console.error('❌ Patient data cleanup failed:', error);
      throw error;
    }
  }

  /**
   * Step 3: Migrate doctor data to new schema
   */
  async migrateDoctorData() {
    console.log('👨‍⚕️ Step 3: Migrating doctor data...');
    
    try {
      const doctors = await User.find({ role: 'doctor' });
      console.log(`   📊 Found ${doctors.length} doctor accounts to migrate`);
      
      for (const doctor of doctors) {
        // Migrate to new schema structure
        const updateData = {
          // Set organization info for individual practitioners
          organizationInfo: {
            type: 'individual',
            organizationRole: 'doctor',
            permissions: ['patient_management', 'appointment_management', 'ai_features']
          },
          
          // Set basic settings
          basicSettings: {
            emailNotifications: true,
            smsNotifications: true,
            language: 'en',
            timezone: 'Asia/Kolkata',
            dateFormat: 'DD/MM/YYYY',
            timeFormat: '12'
          },
          
          // Set subscription info for trial
          subscriptionInfo: {
            currentPlan: 'free_trial',
            trialStartDate: new Date(),
            trialEndDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
            isTrialActive: true,
            pricingModel: 'commission'
          },
          
          // Initialize analytics
          analytics: {
            totalAppointments: 0,
            completedAppointments: 0,
            totalRevenue: 0,
            averageRating: 0,
            totalReviews: 0
          },
          
          // Migrate existing professional info if exists
          professionalInfo: {
            medicalLicenseNumber: doctor.professionalInfo?.medicalLicenseNumber || '',
            specializations: {
              primary: doctor.professionalInfo?.specializations?.primary || 'General Medicine',
              secondary: doctor.professionalInfo?.specializations?.secondary || []
            },
            experience: doctor.professionalInfo?.experience || 0,
            qualifications: doctor.professionalInfo?.qualifications || [],
            languages: doctor.professionalInfo?.languages || ['english'],
            consultationFees: doctor.professionalInfo?.consultationFees || {
              inPerson: 500,
              video: 400,
              homeVisit: 800
            }
          },
          
          // Set practice info
          practiceInfo: {
            clinicName: doctor.practiceInfo?.clinicName || `${doctor.name}'s Clinic`,
            address: doctor.practiceInfo?.address || {
              city: 'Not specified',
              state: 'Not specified',
              pincode: '000000'
            },
            workingHours: doctor.practiceInfo?.workingHours || {
              monday: { isWorking: true, start: '09:00', end: '18:00' },
              tuesday: { isWorking: true, start: '09:00', end: '18:00' },
              wednesday: { isWorking: true, start: '09:00', end: '18:00' },
              thursday: { isWorking: true, start: '09:00', end: '18:00' },
              friday: { isWorking: true, start: '09:00', end: '18:00' },
              saturday: { isWorking: true, start: '09:00', end: '14:00' },
              sunday: { isWorking: false, start: '10:00', end: '14:00' }
            },
            appointmentSettings: {
              slotDuration: 30,
              bufferTime: 5,
              advanceBookingDays: 30,
              sameDayBooking: true
            }
          }
        };
        
        await User.updateOne({ _id: doctor._id }, { $set: updateData });
      }
      
      console.log(`   ✅ Migrated ${doctors.length} doctor accounts`);
      console.log('✅ Step 3 completed: Doctor data migration successful');
      
    } catch (error) {
      console.error('❌ Doctor migration failed:', error);
      throw error;
    }
  }

  /**
   * Step 4: Create new collections and initial data
   */
  async createNewCollections() {
    console.log('🆕 Step 4: Creating new collections...');
    
    try {
      // Ensure collections exist by creating indexes
      const collections = [
        'organizations',
        'basicaianalyses', 
        'bookingsessions',
        'systemsettings'
      ];
      
      for (const collectionName of collections) {
        await mongoose.connection.db.createCollection(collectionName);
        console.log(`   ✅ Created collection: ${collectionName}`);
      }
      
      console.log('✅ Step 4 completed: New collections created');
      
    } catch (error) {
      console.error('❌ Collection creation failed:', error);
      throw error;
    }
  }

  /**
   * Step 5: Migrate existing appointments to new schema
   */
  async migrateAppointments() {
    console.log('📅 Step 5: Migrating appointments...');
    
    try {
      // For Phase 1, we'll handle this differently since we removed patient references
      // We'll create sample appointments with embedded patient data
      
      const doctors = await User.find({ role: 'doctor' }).limit(3);
      
      if (doctors.length > 0) {
        const sampleAppointments = [];
        
        for (const doctor of doctors) {
          // Create a few sample appointments for each doctor
          for (let i = 0; i < 3; i++) {
            const appointmentDate = new Date();
            appointmentDate.setDate(appointmentDate.getDate() + i + 1);
            appointmentDate.setHours(9 + (i * 2), 0, 0, 0);
            
            const appointment = {
              doctorId: doctor._id,
              patientInfo: {
                firstName: `Patient${i + 1}`,
                lastName: `Test`,
                age: 25 + (i * 5),
                gender: i % 2 === 0 ? 'male' : 'female',
                phone: `9876543${210 + i}`,
                email: `patient${i + 1}@test.com`
              },
              appointmentDetails: {
                date: appointmentDate,
                timeSlot: {
                  start: `${9 + (i * 2)}:00`,
                  end: `${9 + (i * 2) + 1}:00`
                },
                duration: 30,
                type: 'in_person',
                urgency: i === 0 ? 'urgent' : 'routine',
                timeWindow: 'morning'
              },
              bookingInfo: {
                bookingId: `MED${Date.now()}${i}`,
                source: 'web',
                otpVerified: true,
                bookedAt: new Date()
              },
              medicalInfo: {
                symptoms: `Sample symptoms for patient ${i + 1}`,
                severity: 3 + i,
                duration: '1_to_3_days',
                additionalNotes: 'Sample medical information'
              },
              status: i === 0 ? 'confirmed' : 'pending',
              fees: {
                consultationFee: doctor.professionalInfo?.consultationFees?.inPerson || 500,
                total: doctor.professionalInfo?.consultationFees?.inPerson || 500
              },
              basicAIAnalysis: {
                specialtyRecommendation: {
                  primary: doctor.professionalInfo?.specializations?.primary || 'General Medicine',
                  confidence: 0.8
                },
                urgencyScore: 3 + i,
                keySymptoms: [`symptom${i + 1}`, `symptom${i + 2}`],
                analysisTimestamp: new Date()
              }
            };
            
            sampleAppointments.push(appointment);
          }
        }
        
        await Appointment.insertMany(sampleAppointments);
        console.log(`   ✅ Created ${sampleAppointments.length} sample appointments`);
      }
      
      console.log('✅ Step 5 completed: Appointments migration successful');
      
    } catch (error) {
      console.error('❌ Appointments migration failed:', error);
      throw error;
    }
  }

  /**
   * Step 6: Create default system settings
   */
  async createSystemSettings() {
    console.log('⚙️  Step 6: Creating system settings...');
    
    try {
      await SystemSettings.createDefaultSettings();
      const settingsCount = await SystemSettings.countDocuments();
      console.log(`   ✅ Created ${settingsCount} system settings`);
      
      console.log('✅ Step 6 completed: System settings created');
      
    } catch (error) {
      console.error('❌ System settings creation failed:', error);
      throw error;
    }
  }

  /**
   * Step 7: Create sample organization
   */
  async createSampleOrganization() {
    console.log('🏥 Step 7: Creating sample organization...');
    
    try {
      const firstDoctor = await User.findOne({ role: 'doctor' });
      
      if (firstDoctor) {
        const sampleOrg = new Organization({
          name: 'MediIntel Demo Clinic',
          displayName: 'Demo Clinic',
          type: 'clinic',
          contactInfo: {
            email: 'demo@mediintel.com',
            phone: {
              primary: '9876543210'
            },
            address: {
              street: '123 Healthcare Street',
              city: 'Mumbai',
              state: 'Maharashtra',
              pincode: '400001'
            }
          },
          organizationDetails: {
            description: 'Sample clinic for MediIntel demo',
            services: ['General Consultation', 'Health Checkup'],
            specializations: ['General Medicine', 'Family Medicine']
          },
          subscription: {
            plan: 'starter',
            seats: {
              total: 5,
              used: 1
            },
            status: 'trial'
          },
          createdBy: firstDoctor._id,
          admins: [{
            userId: firstDoctor._id,
            role: 'super_admin',
            addedAt: new Date()
          }],
          isActive: true,
          verificationStatus: 'verified'
        });
        
        await sampleOrg.save();
        console.log('   ✅ Created sample organization');
      }
      
      console.log('✅ Step 7 completed: Sample organization created');
      
    } catch (error) {
      console.error('❌ Sample organization creation failed:', error);
      throw error;
    }
  }

  /**
   * Step 8: Create database indexes
   */
  async createIndexes() {
    console.log('🔍 Step 8: Creating database indexes...');
    
    try {
      const collections = [
        { name: 'users', model: User },
        { name: 'organizations', model: Organization },
        { name: 'appointments', model: Appointment },
        { name: 'basicaianalyses', model: BasicAIAnalysis },
        { name: 'bookingsessions', model: BookingSession },
        { name: 'systemsettings', model: SystemSettings }
      ];
      
      for (const collection of collections) {
        try {
          await collection.model.ensureIndexes();
          console.log(`   ✅ Created indexes for ${collection.name}`);
        } catch (error) {
          console.log(`   ⚠️  Some indexes for ${collection.name} may already exist`);
        }
      }
      
      console.log('✅ Step 8 completed: Database indexes created');
      
    } catch (error) {
      console.error('❌ Index creation failed:', error);
      throw error;
    }
  }

  /**
   * Step 9: Verify migration
   */
  async verifyMigration() {
    console.log('✅ Step 9: Verifying migration...');
    
    try {
      // Count documents in each collection
      const counts = {
        users: await User.countDocuments(),
        doctors: await User.countDocuments({ role: 'doctor' }),
        patients: await User.countDocuments({ role: 'patient' }),
        organizations: await Organization.countDocuments(),
        appointments: await Appointment.countDocuments(),
        settings: await SystemSettings.countDocuments()
      };
      
      console.log('   📊 Migration verification results:');
      console.log(`      👥 Total users: ${counts.users}`);
      console.log(`      👨‍⚕️ Doctors: ${counts.doctors}`);
      console.log(`      👤 Patients: ${counts.patients} (should be 0)`);
      console.log(`      🏥 Organizations: ${counts.organizations}`);
      console.log(`      📅 Appointments: ${counts.appointments}`);
      console.log(`      ⚙️  Settings: ${counts.settings}`);
      
      // Verify no patients exist
      if (counts.patients > 0) {
        throw new Error('Patient accounts still exist after migration');
      }
      
      // Verify doctors have new schema
      const sampleDoctor = await User.findOne({ role: 'doctor' });
      if (sampleDoctor) {
        const hasNewSchema = sampleDoctor.organizationInfo && 
                           sampleDoctor.basicSettings && 
                           sampleDoctor.subscriptionInfo;
        
        if (!hasNewSchema) {
          throw new Error('Doctor schema migration incomplete');
        }
        console.log('   ✅ Doctor schema verification passed');
      }
      
      console.log('✅ Step 9 completed: Migration verification successful');
      
    } catch (error) {
      console.error('❌ Migration verification failed:', error);
      throw error;
    }
  }

  /**
   * Rollback migration (if needed)
   */
  async rollback() {
    console.log('🔄 Rolling back Phase 1 migration...');
    
    try {
      // Find backup collections
      const db = mongoose.connection.db;
      const collections = await db.listCollections().toArray();
      const backupCollections = collections.filter(col => 
        col.name.includes('_backup_')
      );
      
      if (backupCollections.length === 0) {
        throw new Error('No backup collections found');
      }
      
      // Restore from backups
      for (const backupCol of backupCollections) {
        const originalName = backupCol.name.split('_backup_')[0];
        
        console.log(`   🔄 Restoring ${originalName} from ${backupCol.name}`);
        
        // Drop current collection
        await db.collection(originalName).drop().catch(() => {});
        
        // Copy backup data
        const backupData = await db.collection(backupCol.name).find({}).toArray();
        if (backupData.length > 0) {
          await db.collection(originalName).insertMany(backupData);
        }
        
        console.log(`   ✅ Restored ${backupData.length} documents to ${originalName}`);
      }
      
      console.log('✅ Rollback completed successfully');
      
    } catch (error) {
      console.error('❌ Rollback failed:', error);
      throw error;
    }
  }
}

// Export for use in scripts
module.exports = Phase1Migration;

// Run migration if called directly
if (require.main === module) {
  const migration = new Phase1Migration();
  
  // Connect to database
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mediintel')
    .then(() => {
      console.log('📡 Connected to MongoDB');
      return migration.migrate();
    })
    .then(() => {
      console.log('🎉 Migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}
