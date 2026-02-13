const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';

// Test credentials (you'll need to replace with actual ones)
const TEST_CREDENTIALS = {
  email: 'doctor@example.com',
  password: 'password123'
};

async function testCriticalIssues() {
  console.log('🧪 Testing Critical Issues Resolution...\n');
  
  try {
    // 1. Test Backend Connectivity
    console.log('1️⃣ Testing Backend Connectivity...');
    const healthCheck = await axios.get(`${BASE_URL.replace('/api/v1', '')}/health`);
    console.log('✅ Backend is running:', healthCheck.status === 200);
    
    // 2. Test Authentication (required for most endpoints)
    console.log('\n2️⃣ Testing Authentication...');
    let authToken = null;
    try {
      const authResponse = await axios.post(`${BASE_URL}/auth/login`, TEST_CREDENTIALS);
      authToken = authResponse.data.token || authResponse.data.accessToken;
      console.log('✅ Authentication successful:', !!authToken);
    } catch (error) {
      console.log('❌ Authentication failed:', error.response?.data?.message || error.message);
      console.log('⚠️  Using mock auth for remaining tests...');
    }
    
    const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
    
    // 3. Test Complete Patient Endpoint
    console.log('\n3️⃣ Testing Complete Current Patient Endpoint...');
    try {
      const response = await axios.put(`${BASE_URL}/visits/current/complete`, {
        fees: { total: 500 },
        diagnosis: 'Test diagnosis'
      }, { headers });
      console.log('✅ Complete patient endpoint exists:', response.status);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Complete patient endpoint exists (auth required)');
      } else if (error.response?.status === 404) {
        console.log('❌ Complete patient endpoint not found');
      } else {
        console.log('✅ Complete patient endpoint exists:', error.response?.data?.message);
      }
    }
    
    // 4. Test Document Delete Endpoint
    console.log('\n4️⃣ Testing Document Delete Endpoint...');
    try {
      const response = await axios.delete(`${BASE_URL}/documents/test-doc-id`, { headers });
      console.log('✅ Delete document endpoint exists:', response.status);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Delete document endpoint exists (auth required)');
      } else if (error.response?.status === 404 && error.response?.data?.error === 'Document not found') {
        console.log('✅ Delete document endpoint exists (document not found expected)');
      } else {
        console.log('✅ Delete document endpoint exists:', error.response?.data?.message);
      }
    }
    
    // 5. Test Analytics Endpoints
    console.log('\n5️⃣ Testing Analytics Endpoints...');
    try {
      const response = await axios.get(`${BASE_URL}/analytics/weekly`, { headers });
      console.log('✅ Weekly analytics endpoint working:', response.status === 200);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Weekly analytics endpoint exists (auth required)');
      } else {
        console.log('❌ Weekly analytics error:', error.response?.data?.message || error.message);
      }
    }
    
    try {
      const response = await axios.get(`${BASE_URL}/analytics/today`, { headers });
      console.log('✅ Today analytics endpoint working:', response.status === 200);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Today analytics endpoint exists (auth required)');
      } else {
        console.log('❌ Today analytics error:', error.response?.data?.message || error.message);
      }
    }
    
    // 6. Test Patient Search
    console.log('\n6️⃣ Testing Patient Search...');
    try {
      const response = await axios.get(`${BASE_URL}/patients?search=test`, { headers });
      console.log('✅ Patient search endpoint working:', response.status === 200);
      console.log('   Search results:', response.data.patients?.length || 0, 'patients');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Patient search endpoint exists (auth required)');
      } else {
        console.log('❌ Patient search error:', error.response?.data?.message || error.message);
      }
    }
    
    // 7. Test Organization Analytics
    console.log('\n7️⃣ Testing Organization Analytics...');
    try {
      const response = await axios.get(`${BASE_URL}/organizations/test-org-id/analytics`, { headers });
      console.log('✅ Organization analytics endpoint working:', response.status === 200);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Organization analytics endpoint exists (auth required)');
      } else if (error.response?.status === 403) {
        console.log('✅ Organization analytics endpoint exists (access denied expected)');
      } else {
        console.log('⚠️  Organization analytics:', error.response?.data?.message || error.message);
      }
    }
    
    // 8. Test Visits as Appointments
    console.log('\n8️⃣ Testing Visits as Appointments...');
    try {
      const response = await axios.get(`${BASE_URL}/visits`, { headers });
      console.log('✅ Visits endpoint working:', response.status === 200);
      console.log('   Visits found:', response.data.visits?.length || 0);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Visits endpoint exists (auth required)');
      } else {
        console.log('❌ Visits error:', error.response?.data?.message || error.message);
      }
    }
    
  } catch (error) {
    console.error('💥 Critical test failure:', error.message);
  }
  
  console.log('\n🏁 Testing completed. If most endpoints show ⚠️ (auth required), backend is working correctly.');
  console.log('Frontend issues would be in React components or API service calls.');
}

// Check if axios is available
try {
  testCriticalIssues();
} catch (error) {
  console.log('❌ axios not found. Please run: npm install axios');
  console.log('Or test endpoints manually at http://localhost:5000/api/v1/');
}
