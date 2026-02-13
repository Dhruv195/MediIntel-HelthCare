const axios = require('axios');

async function testLogin() {
  try {
    console.log('Testing login functionality...\n');
    
    // Test patient login
    const patientLogin = await axios.post('http://localhost:5000/api/v1/auth/login', {
      email: 'patient1@mediintel.com',
      password: 'password123'
    });
    
    console.log('✅ Patient login successful!');
    console.log('User:', patientLogin.data.user);
    console.log('Token (truncated):', patientLogin.data.tokens.accessToken.substring(0, 50) + '...');
    
    // Test doctor login
    const doctorLogin = await axios.post('http://localhost:5000/api/v1/auth/login', {
      email: 'doctor1@mediintel.com',
      password: 'password123'
    });
    
    console.log('\n✅ Doctor login successful!');
    console.log('User:', doctorLogin.data.user);
    
    // Test authenticated request
    const meResponse = await axios.get('http://localhost:5000/api/v1/auth/me', {
      headers: {
        'Authorization': `Bearer ${patientLogin.data.tokens.accessToken}`
      }
    });
    
    console.log('\n✅ Authenticated request successful!');
    console.log('Current user:', meResponse.data.user);
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Add delay to ensure server is ready
setTimeout(testLogin, 2000);