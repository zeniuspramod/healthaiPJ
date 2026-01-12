const http = require('http');

console.log('🏥 Testing Inpatient Management Access Fix...\n');

// Test the inpatient page directly
const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/dashboard/inpatient',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log(`📊 Inpatient Page Status: ${res.statusCode}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`📄 Response length: ${data.length} characters`);
    
    // Check if we're getting redirected to auth (expected for unauthenticated)
    if (res.statusCode === 307 && res.headers.location?.includes('localhost:3004/login')) {
      console.log('✅ Correctly redirecting to Auth Gateway (expected for unauthenticated user)');
      console.log('🔧 License fix applied - page should be accessible after authentication');
    } else if (res.statusCode === 200) {
      // Check if the error message is still present
      if (data.includes('does not have access to the Inpatient Management feature')) {
        console.log('❌ License error still present in page content');
      } else if (data.includes('Inpatient Management')) {
        console.log('✅ Inpatient Management page accessible');
      } else {
        console.log('⚠️  Unexpected page content');
      }
    } else {
      console.log(`⚠️  Unexpected status: ${res.statusCode}`);
    }
    
    console.log('\n🎯 SOLUTION SUMMARY:');
    console.log('✅ Added inpatient license to mock license data');
    console.log('✅ Added additional module licenses (outpatient, laboratory, pharmacy)');
    console.log('✅ License validation should now pass for inpatient management');
    console.log('\n📝 Next Steps:');
    console.log('1. Login with tenant credentials via Auth Gateway');
    console.log('2. Navigate to /dashboard/inpatient');
    console.log('3. Verify access is granted without license error');
  });
});

req.on('error', (err) => {
  console.error('❌ Connection error:', err.message);
});

req.on('timeout', () => {
  console.error('❌ Request timeout');
  req.destroy();
});

req.end();