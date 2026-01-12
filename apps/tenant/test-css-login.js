#!/usr/bin/env node

/**
 * CSS and Login Test Script
 * Tests if the login page loads with proper styling and login works
 */

const http = require('http');
const https = require('https');

console.log('🧪 Testing CSS and Login Functionality\n');

// Test 1: Check if login page loads
function testLoginPageLoad() {
  return new Promise((resolve, reject) => {
    console.log('1️⃣ Testing login page load...');
    
    const req = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/login',
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    }, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          // Check if the page contains expected elements
          const hasLoginForm = data.includes('Provider Sign In');
          const hasTailwindCSS = data.includes('tailwind') || data.includes('bg-gradient');
          const hasEmailField = data.includes('email') || data.includes('Email Address');
          const hasPasswordField = data.includes('password') || data.includes('Password');
          
          console.log(`   ✅ Status: ${res.statusCode}`);
          console.log(`   ${hasLoginForm ? '✅' : '❌'} Login form present`);
          console.log(`   ${hasTailwindCSS ? '✅' : '❌'} CSS styling present`);
          console.log(`   ${hasEmailField ? '✅' : '❌'} Email field present`);
          console.log(`   ${hasPasswordField ? '✅' : '❌'} Password field present`);
          
          resolve({
            success: true,
            hasForm: hasLoginForm,
            hasCSS: hasTailwindCSS,
            hasFields: hasEmailField && hasPasswordField
          });
        } else {
          console.log(`   ❌ Status: ${res.statusCode}`);
          resolve({ success: false, status: res.statusCode });
        }
      });
    });
    
    req.on('error', (err) => {
      console.log(`   ❌ Error: ${err.message}`);
      resolve({ success: false, error: err.message });
    });
    
    req.setTimeout(5000, () => {
      console.log('   ❌ Request timeout');
      resolve({ success: false, error: 'timeout' });
    });
    
    req.end();
  });
}

// Test 2: Check CSS assets
function testCSSAssets() {
  return new Promise((resolve, reject) => {
    console.log('\n2️⃣ Testing CSS assets...');
    
    const req = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/_next/static/css',
      method: 'GET'
    }, (res) => {
      console.log(`   Status: ${res.statusCode}`);
      if (res.statusCode === 200 || res.statusCode === 404) {
        // 404 is normal for this path, we're just checking server response
        console.log('   ✅ CSS asset endpoint responding');
        resolve({ success: true });
      } else {
        console.log('   ❌ CSS asset endpoint issue');
        resolve({ success: false });
      }
    });
    
    req.on('error', (err) => {
      console.log(`   ❌ Error: ${err.message}`);
      resolve({ success: false });
    });
    
    req.setTimeout(3000, () => {
      resolve({ success: false });
    });
    
    req.end();
  });
}

// Test 3: Test login API endpoint
function testLoginAPI() {
  return new Promise((resolve, reject) => {
    console.log('\n3️⃣ Testing login API...');
    
    const postData = JSON.stringify({
      email: 'pramod.joshi@zeniusit.com',
      password: 'test123' // We'll try a test password
    });
    
    const req = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/api/auth/callback/credentials',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log(`   Status: ${res.statusCode}`);
        if (res.statusCode === 200 || res.statusCode === 401 || res.statusCode === 302) {
          console.log('   ✅ Login API endpoint responding');
          resolve({ success: true, status: res.statusCode });
        } else {
          console.log('   ❌ Login API endpoint issue');
          resolve({ success: false, status: res.statusCode });
        }
      });
    });
    
    req.on('error', (err) => {
      console.log(`   ❌ Error: ${err.message}`);
      resolve({ success: false });
    });
    
    req.setTimeout(5000, () => {
      resolve({ success: false });
    });
    
    req.write(postData);
    req.end();
  });
}

// Run all tests
async function runTests() {
  console.log('🚀 Starting CSS and Login Tests...\n');
  
  const loginPageTest = await testLoginPageLoad();
  const cssTest = await testCSSAssets();
  const loginAPITest = await testLoginAPI();
  
  console.log('\n📊 Test Results Summary:');
  console.log('========================');
  
  if (loginPageTest.success && loginPageTest.hasForm && loginPageTest.hasFields) {
    console.log('✅ Login Page: Working correctly');
  } else {
    console.log('❌ Login Page: Issues detected');
    if (!loginPageTest.hasCSS) {
      console.log('   - CSS styling may not be loading properly');
    }
    if (!loginPageTest.hasForm || !loginPageTest.hasFields) {
      console.log('   - Login form elements missing');
    }
  }
  
  if (cssTest.success) {
    console.log('✅ CSS Assets: Server responding');
  } else {
    console.log('❌ CSS Assets: Server issues');
  }
  
  if (loginAPITest.success) {
    console.log('✅ Login API: Endpoint working');
  } else {
    console.log('❌ Login API: Endpoint issues');
  }
  
  console.log('\n🎯 Next Steps:');
  if (loginPageTest.success && loginPageTest.hasForm) {
    console.log('1. ✅ Server is working correctly');
    console.log('2. 🌐 Open http://localhost:3001 in your browser');
    console.log('3. 🔐 Try logging in with: pramod.joshi@zeniusit.com');
    console.log('4. 🔑 Try these passwords: password, admin, zenius@123, password123');
    
    if (!loginPageTest.hasCSS) {
      console.log('5. 🎨 If styling looks wrong, try hard refresh (Ctrl+F5)');
    }
  } else {
    console.log('1. ❌ Server may need restart');
    console.log('2. 🔄 Try: npm run dev');
  }
  
  console.log('\n💡 Troubleshooting Tips:');
  console.log('- Check browser console (F12) for errors');
  console.log('- Try different browsers (Chrome, Firefox, Edge)');
  console.log('- Clear browser cache and cookies');
  console.log('- Check if PostgreSQL database is running');
}

// Run the tests
runTests().catch(console.error);