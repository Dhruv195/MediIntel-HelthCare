const mongoose = require('mongoose');
const User = require('../models/User');
const DiagnosticReport = require('../models/DiagnosticReport');
require('dotenv').config({ path: '../.env' });

// Test script to verify symptom analysis functionality
const testSymptomAnalysis = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/mediintel');
    console.log('✅ Connected to MongoDB');

    // Find a patient and doctor
    const patient = await User.findOne({ role: 'patient' });
    const doctor = await User.findOne({ role: 'doctor' });

    if (!patient) {
      console.log('❌ No patient found in database');
      return;
    }

    if (!doctor) {
      console.log('❌ No doctor found in database');
      return;
    }

    console.log(`👤 Patient: ${patient.name} (${patient.email})`);
    console.log(`👨‍⚕️ Doctor: ${doctor.name} (${doctor.email})`);

    // Test creating a diagnostic report
    const testReport = new DiagnosticReport({
      patientId: patient._id,
      doctorId: doctor._id,
      symptoms: 'Fever, headache, cough, fatigue',
      urgencyLevel: 'routine',
      severity: 'medium',
      status: 'pending-review'
    });

    await testReport.save();
    console.log('✅ Test diagnostic report created successfully');
    console.log(`📄 Report ID: ${testReport._id}`);

    // Check if report can be fetched for patient
    const patientReports = await DiagnosticReport.find({ patientId: patient._id });
    console.log(`📊 Patient has ${patientReports.length} reports`);

    await mongoose.disconnect();
    console.log('✅ Test completed successfully');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
};

testSymptomAnalysis();
