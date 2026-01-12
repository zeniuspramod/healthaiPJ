const http = require('http');

console.log('🔧 Testing Super Admin Portal after Next.js 16 fix...\n');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log(`✅ Super Admin Portal Status: ${res.statusCode}`);
  console.log(`📋 Headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`📄 Response length: ${data.length} characters`);
    
    // Check for Next.js 16 compatibility
    if (data.includes('This page could not be found')) {
      console.log('❌ Still showing "page not found" error');
    } else if (data.includes('HealthAI Command Center')) {
      console.log('✅ Super Admin Portal loading correctly!');
    } else {
      console.log('⚠️  Unexpected response content');
    }
    
    // Check for middleware warnings
    if (res.headers['x-middleware-warning']) {
      console.log('⚠️  Middleware warning detected');
    } else {
      console.log('✅ No middleware warnings');
    }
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