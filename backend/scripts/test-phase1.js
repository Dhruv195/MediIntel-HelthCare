require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mediintel';
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api/v1';

// Test data
const testDoctor = {
  name: 'Dr. Test Kumar',
  email: `test.doctor.${Date.now()}@mediintel.com`,
  password: 'Test@123',
  phone: '9876543210',
  registrationType: 'individual',
  medicalLicenseNumber: `MLN${Date.now()}`,
  primarySpecialization: 'Cardiology',
  experience: 10,
  address: '123 Test Street',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001'
};

const testPatient = {
  firstName: 'Test',
  lastName: 'Patient',
  age: 30,
  gender: 'male',
  phone: '9876543211',
  email: `test.patient.${Date.now()}@example.com`
};

const testBooking = {
  symptoms: 'Chest pain and shortness of breath for the past 2 days',
  preferredDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  appointmentType: 'in_person'
};

// Test functions
async function testDatabaseConnection() {
  console.log('🔌 Testing database connection...');
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Database connected successfully');
    
    // Check collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`✅ Found ${collections.length} collections:`, collections.map(c => c.name).join(', '));
    
    await mongoose.connection.close();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

async function testDoctorRegistration() {
  console.log('\n👨‍⚕️ Testing doctor registration...');
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/register/doctor`, testDoctor);
    console.log('✅ Doctor registration successful');
    console.log(`   Email: ${testDoctor.email}`);
    console.log(`   ID: ${response.data.user.id}`);
    return response.data;
  } catch (error) {
    console.error('❌ Doctor registration failed:', error.response?.data || error.message);
    return null;
  }
}

async function testDoctorLogin(email, password) {
  console.log('\n🔐 Testing doctor login...');
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password
    });
    console.log('✅ Doctor login successful');
    console.log(`   Access Token: ${response.data.accessToken.substring(0, 20)}...`);
    return response.data;
  } catch (error) {
    console.error('❌ Doctor login failed:', error.response?.data || error.message);
    return null;
  }
}

async function testPublicBookingFlow() {
  console.log('\n📅 Testing public booking flow...');
  
  try {
    // Step 1: Create booking session
    console.log('  1️⃣ Creating booking session...');
    const sessionResponse = await axios.post(`${API_BASE_URL}/appointments/booking/session`, {
      source: 'web'
    });
    const sessionId = sessionResponse.data.sessionId;
    console.log(`     ✅ Session created: ${sessionId}`);

    // Step 2: Update with patient info
    console.log('  2️⃣ Adding patient information...');
    await axios.put(`${API_BASE_URL}/appointments/booking/session/${sessionId}`, {
      currentStep: 2,
      data: { patientInfo: testPatient }
    });
    console.log('     ✅ Patient info added');

    // Step 3: Search doctors
    console.log('  3️⃣ Searching for doctors...');
    const doctorsResponse = await axios.post(`${API_BASE_URL}/appointments/search-doctors`, {
      specialty: 'Cardiology',
      available: true
    });
    console.log(`     ✅ Found ${doctorsResponse.data.doctors.length} doctors`);

    if (doctorsResponse.data.doctors.length === 0) {
      console.log('     ⚠️  No doctors available for testing');
      return null;
    }

    const selectedDoctor = doctorsResponse.data.doctors[0];
    console.log(`     Selected: Dr. ${selectedDoctor.name.firstName} ${selectedDoctor.name.lastName}`);

    // Step 4: Check availability
    console.log('  4️⃣ Checking doctor availability...');
    const availabilityResponse = await axios.get(
      `${API_BASE_URL}/appointments/doctor/${selectedDoctor._id}/availability`,
      { params: { date: testBooking.preferredDate } }
    );
    console.log(`     ✅ ${availabilityResponse.data.slots.length} slots available`);

    // Step 5: Send OTP
    console.log('  5️⃣ Sending OTP...');
    await axios.post(`${API_BASE_URL}/appointments/booking/send-otp`, {
      sessionId,
      email: testPatient.email,
      phone: testPatient.phone
    });
    console.log('     ✅ OTP sent (mock)');

    // Note: In real scenario, OTP would be verified
    console.log('  ✅ Booking flow tested successfully');
    return sessionId;

  } catch (error) {
    console.error('❌ Booking flow failed:', error.response?.data || error.message);
    return null;
  }
}

async function testDoctorDashboard(accessToken) {
  console.log('\n📊 Testing doctor dashboard access...');
  try {
    const headers = { Authorization: `Bearer ${accessToken}` };
    
    // Get appointments
    const appointmentsResponse = await axios.get(`${API_BASE_URL}/appointments`, { headers });
    console.log(`✅ Appointments endpoint working - Found ${appointmentsResponse.data.appointments.length} appointments`);
    
    // Get analytics
    const analyticsResponse = await axios.get(`${API_BASE_URL}/appointments/analytics/summary`, { headers });
    console.log('✅ Analytics endpoint working');
    console.log(`   Total appointments: ${analyticsResponse.data.total}`);
    console.log(`   Completed: ${analyticsResponse.data.completed}`);
    
    return true;
  } catch (error) {
    console.error('❌ Dashboard access failed:', error.response?.data || error.message);
    return false;
  }
}

async function testSystemSettings(accessToken) {
  console.log('\n⚙️  Testing system settings...');
  try {
    const headers = { Authorization: `Bearer ${accessToken}` };
    
    // Get settings (admin only)
    const settingsResponse = await axios.get(`${API_BASE_URL}/settings/system`, { headers });
    console.log('✅ System settings accessible');
    console.log(`   Found ${Object.keys(settingsResponse.data.settings).length} setting categories`);
    
    return true;
  } catch (error) {
    if (error.response?.status === 403) {
      console.log('⚠️  System settings restricted to admin (as expected for doctor role)');
      return true;
    }
    console.error('❌ System settings test failed:', error.response?.data || error.message);
    return false;
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting MediIntel Phase 1 Tests\n');
  console.log('================================\n');
  
  let allTestsPassed = true;
  
  // Test 1: Database Connection
  const dbConnected = await testDatabaseConnection();
  if (!dbConnected) {
    console.error('\n❌ Cannot proceed without database connection');
    process.exit(1);
  }
  
  // Test 2: Doctor Registration
  const registrationData = await testDoctorRegistration();
  if (!registrationData) {
    allTestsPassed = false;
  }
  
  // Test 3: Doctor Login
  let loginData = null;
  if (registrationData) {
    loginData = await testDoctorLogin(testDoctor.email, testDoctor.password);
    if (!loginData) {
      allTestsPassed = false;
    }
  }
  
  // Test 4: Public Booking Flow
  const bookingSession = await testPublicBookingFlow();
  if (!bookingSession) {
    allTestsPassed = false;
  }
  
  // Test 5: Doctor Dashboard
  if (loginData) {
    const dashboardWorking = await testDoctorDashboard(loginData.accessToken);
    if (!dashboardWorking) {
      allTestsPassed = false;
    }
  }
  
  // Test 6: System Settings
  if (loginData) {
    const settingsWorking = await testSystemSettings(loginData.accessToken);
    if (!settingsWorking) {
      allTestsPassed = false;
    }
  }
  
  // Summary
  console.log('\n================================\n');
  if (allTestsPassed) {
    console.log('✅ All tests passed! MediIntel Phase 1 is ready.');
  } else {
    console.log('❌ Some tests failed. Please check the errors above.');
  }
  console.log('\n📝 Test Summary:');
  console.log(`   Database: ${dbConnected ? '✅' : '❌'}`);
  console.log(`   Doctor Registration: ${registrationData ? '✅' : '❌'}`);
  console.log(`   Doctor Login: ${loginData ? '✅' : '❌'}`);
  console.log(`   Public Booking: ${bookingSession ? '✅' : '❌'}`);
  console.log(`   Dashboard Access: ${loginData ? '✅' : '❌'}`);
  console.log(`   System Settings: ${loginData ? '✅' : '❌'}`);
  
  process.exit(allTestsPassed ? 0 : 1);
}

// Check if API is running
async function checkApiHealth() {
  try {
    await axios.get(`${API_BASE_URL}/health`);
    return true;
  } catch (error) {
    return false;
  }
}

// Start tests
(async () => {
  console.log('🏥 MediIntel Phase 1 Test Suite\n');
  
  // Check if API is running
  const apiHealthy = await checkApiHealth();
  if (!apiHealthy) {
    console.error('❌ API is not running. Please start the backend server first.');
    console.log('\n💡 Run: npm run dev (in backend directory)');
    process.exit(1);
  }
  
  await runTests();
})();
