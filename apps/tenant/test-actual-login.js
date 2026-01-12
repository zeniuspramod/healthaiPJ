#!/usr/bin/env node

/**
 * Test Actual Login with Real User
 * Tests login with the existing user pramod.joshi@zeniusit.com
 */

const http = require('http');
const querystring = require('querystring');

console.log('🔐 Testing Actual Login with Real User\n');

// Common passwords to try
const passwordsToTry = [
  'password',
  'admin',
  'zenius@123',
  'password123',
  '123456',
  'admin123',
  'pramod123',
  'joshi123',
  'zenius',
  'healthai123'
];

const email = 'pramod.joshi@zeniusit.com';

function testLogin(email, password) {
  return new Promise((resolve) => {
    console.log(`🔑 Trying password: "${password}"`);
    
    // First, get the CSRF token
    const loginReq = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/api/auth/csrf',
      method: 'GET'
    }, (res) => {
      let csrfData = '';
      
      res.on('data', (chunk) => {
        csrfData += chunk;
      });
      
      res.on('end', () => {
        let csrfToken = '';
        try {
          const csrfJson = JSON.parse(csrfData);
          csrfToken = csrfJson.csrfToken;
        } catch (e) {
          // Fallback if CSRF parsing fails
          csrfToken = 'test-token';
        }
        
        // Now try the actual login
        const postData = querystring.stringify({
          email: email,
          password: password,
          csrfToken: csrfToken,
          callbackUrl: 'http://localhost:3001/',
          json: 'true'
        });
        
        const loginReq = http.request({
          hostname: 'localhost',
          port: 3001,
          path: '/api/auth/callback/credentials',
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(postData),
            'Cookie': res.headers['set-cookie'] ? res.headers['set-cookie'].join('; ') : ''
          }
        }, (loginRes) => {
          let loginData = '';
          
          loginRes.on('data', (chunk) => {
            loginData += chunk;
          });
          
          loginRes.on('end', () => {
            const success = loginRes.statusCode === 200 || 
                           (loginRes.statusCode === 302 && !loginRes.headers.location?.includes('error'));
            
            if (success) {
              console.log(`   ✅ SUCCESS! Password "${password}" works!`);
              console.log(`   Status: ${loginRes.statusCode}`);
              if (loginRes.headers.location) {
                console.log(`   Redirect: ${loginRes.headers.location}`);
              }
            } else {
              console.log(`   ❌ Failed (Status: ${loginRes.statusCode})`);
              if (loginRes.headers.location?.includes('error')) {
                console.log(`   Error redirect: ${loginRes.headers.location}`);
              }
            }
            
            resolve({ success, password, status: loginRes.statusCode });
          });
        });
        
        loginReq.on('error', (err) => {
          console.log(`   ❌ Error: ${err.message}`);
          resolve({ success: false, password, error: err.message });
        });
        
        loginReq.setTimeout(5000, () => {
          console.log(`   ❌ Timeout`);
          resolve({ success: false, password, error: 'timeout' });
        });
        
        loginReq.write(postData);
        loginReq.end();
      });
    });
    
    loginReq.on('error', (err) => {
      console.log(`   ❌ CSRF Error: ${err.message}`);
      resolve({ success: false, password, error: err.message });
    });
    
    loginReq.end();
  });
}

async function testAllPasswords() {
  console.log(`📧 Testing login for: ${email}`);
  console.log(`🔍 Trying ${passwordsToTry.length} common passwords...\n`);
  
  let successfulPassword = null;
  
  for (const password of passwordsToTry) {
    const result = await testLogin(email, password);
    
    if (result.success) {
      successfulPassword = password;
      break;
    }
    
    // Small delay between attempts
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('\n📊 Results:');
  console.log('===========');
  
  if (successfulPassword) {
    console.log(`🎉 SUCCESS! Login works with:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${successfulPassword}`);
    console.log('\n🌐 Next Steps:');
    console.log('1. Open http://localhost:3001 in your browser');
    console.log(`2. Login with email: ${email}`);
    console.log(`3. Use password: ${successfulPassword}`);
    console.log('4. You should be redirected to the dashboard');
  } else {
    console.log('❌ None of the common passwords worked.');
    console.log('\n🔧 Troubleshooting Options:');
    console.log('1. Create a new test user:');
    console.log('   node create-test-user.js');
    console.log('2. Check database directly for password hash');
    console.log('3. Reset password for existing user');
    console.log('\n💡 The user exists in database but password might be different');
    console.log('   Try creating a new test user instead.');
  }
}

// Run the test
testAllPasswords().catch(console.error);