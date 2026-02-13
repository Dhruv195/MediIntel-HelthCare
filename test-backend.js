const http = require('http');

async function testBackend() {
  console.log('🔍 Testing backend endpoints...\n');
  
  // Test health endpoint
  console.log('1. Testing health endpoint...');
  try {
    const healthResponse = await makeRequest('localhost', 5000, '/api/v1/health');
    console.log('✅ Health endpoint working:', healthResponse.status);
  } catch (error) {
    console.log('❌ Health endpoint failed:', error.message);
  }
  
  // Test doctors endpoint
  console.log('\n2. Testing doctors endpoint...');
  try {
    const doctorsResponse = await makeRequest('localhost', 5000, '/api/v1/users/doctors');
    console.log('✅ Doctors endpoint working:', doctorsResponse.status);
    if (doctorsResponse.data) {
      const data = JSON.parse(doctorsResponse.data);
      console.log('   Doctors found:', data.doctors?.length || 0);
    }
  } catch (error) {
    console.log('❌ Doctors endpoint failed:', error.message);
  }
  
  console.log('\n🔍 Test completed.');
}

function makeRequest(hostname, port, path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname,
      port,
      path,
      method: 'GET',
      timeout: 5000
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: data
        });
      });
    });
    
    req.on('error', reject);
    req.on('timeout', () => reject(new Error('Request timeout')));
    req.setTimeout(5000);
    req.end();
  });
}

testBackend();
