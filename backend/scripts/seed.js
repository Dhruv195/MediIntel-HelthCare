const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const DiagnosticReport = require('../models/DiagnosticReport');
require('dotenv').config({ path: '../.env' });

// Use local MongoDB without authentication
const mongoUri = 'mongodb://localhost:27017/mediintel';

// Sample data
const users = [
  {
    name: 'Admin User',
    email: 'admin@mediintel.com',
    password: 'password123',
    role: 'admin',
    age: 35,
    gender: 'male'
  },
  {
    name: 'Dr. John Smith',
    email: 'doctor1@mediintel.com',
    password: 'password123',
    role: 'doctor',
    age: 42,
    gender: 'male'
  },
  {
    name: 'Dr. Sarah Johnson',
    email: 'doctor2@mediintel.com',
    password: 'password123',
    role: 'doctor',
    age: 38,
    gender: 'female'
  },
  {
    name: 'Dr. Michael Chen',
    email: 'doctor3@mediintel.com',
    password: 'password123',
    role: 'doctor',
    age: 45,
    gender: 'male'
  },
  {
    name: 'Jane Doe',
    email: 'patient1@mediintel.com',
    password: 'password123',
    role: 'patient',
    age: 28,
    gender: 'female',
    medicalHistory: ['Asthma', 'Seasonal allergies']
  },
  {
    name: 'Robert Wilson',
    email: 'patient2@mediintel.com',
    password: 'password123',
    role: 'patient',
    age: 55,
    gender: 'male',
    medicalHistory: ['Hypertension', 'Type 2 Diabetes']
  },
  {
    name: 'Emily Brown',
    email: 'patient3@mediintel.com',
    password: 'password123',
    role: 'patient',
    age: 32,
    gender: 'female',
    medicalHistory: ['Migraine']
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Appointment.deleteMany({});
    await DiagnosticReport.deleteMany({});

    // Create users
    console.log('👥 Creating users...');
    const createdUsers = [];
    
    for (const userData of users) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`   ✓ Created ${user.role}: ${user.name} (${user.email})`);
    }

    // Get doctors and patients for creating appointments
    const doctors = createdUsers.filter(u => u.role === 'doctor');
    const patients = createdUsers.filter(u => u.role === 'patient');

    // Create sample appointments
    console.log('\n📅 Creating sample appointments...');
    const appointments = [];
    
    // Future appointments
    const futureDate1 = new Date();
    futureDate1.setDate(futureDate1.getDate() + 3);
    futureDate1.setHours(10, 0, 0, 0);

    const futureDate2 = new Date();
    futureDate2.setDate(futureDate2.getDate() + 7);
    futureDate2.setHours(14, 30, 0, 0);

    const futureDate3 = new Date();
    futureDate3.setDate(futureDate3.getDate() + 10);
    futureDate3.setHours(9, 0, 0, 0);

    // Past appointment
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    pastDate.setHours(11, 0, 0, 0);

    const appointmentData = [
      {
        patientId: patients[0]._id,
        doctorId: doctors[0]._id,
        date: futureDate1,
        duration: 30,
        type: 'consultation',
        status: 'confirmed',
        symptoms: 'Persistent cough and mild fever for 3 days',
        priority: 'medium'
      },
      {
        patientId: patients[1]._id,
        doctorId: doctors[1]._id,
        date: futureDate2,
        duration: 45,
        type: 'follow-up',
        status: 'scheduled',
        symptoms: 'Follow-up for diabetes management',
        priority: 'routine'
      },
      {
        patientId: patients[2]._id,
        doctorId: doctors[2]._id,
        date: futureDate3,
        duration: 30,
        type: 'routine-checkup',
        status: 'scheduled',
        symptoms: 'Annual health checkup',
        priority: 'low'
      }
    ];

    // Create future appointments without validation issues
    for (const data of appointmentData) {
      const appointment = new Appointment(data);
      appointment.$skipValidation = true; // Skip date validation for seeding
      await appointment.save({ validateBeforeSave: false });
      appointments.push(appointment);
      console.log(`   ✓ Created appointment for ${patients.find(p => p._id.equals(data.patientId)).name}`);
    }

    // Create a past appointment (completed)
    const pastAppointment = new Appointment({
      patientId: patients[0]._id,
      doctorId: doctors[0]._id,
      date: pastDate,
      duration: 30,
      type: 'consultation',
      status: 'completed',
      symptoms: 'Headache and dizziness',
      priority: 'medium',
      diagnosis: 'Tension headache, likely stress-related',
      treatment: 'Rest, stress management techniques, ibuprofen as needed',
      doctorNotes: 'Patient presented with tension-type headache. Advised stress reduction and follow-up if symptoms persist.'
    });
    pastAppointment.$skipValidation = true;
    await pastAppointment.save({ validateBeforeSave: false });

    // Create sample diagnostic reports
    console.log('\n📋 Creating sample diagnostic reports...');
    
    const diagnosticReportData = [
      {
        patientId: patients[0]._id,
        doctorId: doctors[0]._id,
        symptoms: 'Persistent headache for the past week, worse in the morning',
        severity: 'medium',
        urgencyLevel: 'routine',
        status: 'completed',
        diagnosis: 'Migraine headache',
        treatment: 'Prescribed sumatriptan, lifestyle modifications recommended',
        aiAnalysis: {
          nlpResult: {
            analysis: 'Based on symptom analysis, patient likely experiencing migraine headaches. Key indicators: morning severity, persistent nature.',
            keywords: ['headache', 'morning', 'persistent', 'week'],
            possibleConditions: [
              {
                condition: 'Migraine',
                confidence: 0.85,
                symptoms: ['headache', 'morning worsening']
              },
              {
                condition: 'Tension Headache',
                confidence: 0.65,
                symptoms: ['persistent headache']
              }
            ],
            recommendedActions: [
              'Neurological examination',
              'Pain management',
              'Lifestyle assessment'
            ]
          }
        }
      },
      {
        patientId: patients[1]._id,
        doctorId: doctors[1]._id,
        symptoms: 'Chest discomfort and shortness of breath during exercise',
        severity: 'high',
        urgencyLevel: 'urgent',
        status: 'pending-review',
        aiAnalysis: {
          nlpResult: {
            analysis: 'Symptoms suggest possible cardiovascular concern. Exercise-induced dyspnea requires immediate evaluation.',
            keywords: ['chest', 'discomfort', 'shortness', 'breath', 'exercise'],
            possibleConditions: [
              {
                condition: 'Angina',
                confidence: 0.75,
                symptoms: ['chest discomfort', 'exercise-induced']
              },
              {
                condition: 'Exercise-induced Asthma',
                confidence: 0.60,
                symptoms: ['shortness of breath', 'exercise']
              }
            ],
            recommendedActions: [
              'ECG/EKG test',
              'Cardiac stress test',
              'Chest X-ray',
              'Immediate medical evaluation'
            ]
          }
        }
      }
    ];

    for (const data of diagnosticReportData) {
      const report = new DiagnosticReport(data);
      await report.save();
      console.log(`   ✓ Created diagnostic report for ${patients.find(p => p._id.equals(data.patientId)).name}`);
    }

    console.log('\n✨ Database seeded successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('   Admin: admin@mediintel.com / password123');
    console.log('   Doctors: doctor1@mediintel.com, doctor2@mediintel.com, doctor3@mediintel.com / password123');
    console.log('   Patients: patient1@mediintel.com, patient2@mediintel.com, patient3@mediintel.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seed function
seedDatabase();