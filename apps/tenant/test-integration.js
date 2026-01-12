#!/usr/bin/env node

/**
 * Quick Integration Test Script
 * Tests basic functionality of the integrated tenant portal
 */

const https = require('https');
const http = require('http');

const BASE_URL = 'http://localhost:3001';

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const options = {
      method,
      timeout: 5000
    };

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: data
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

async function testEndpoint(name, path, expectedStatus = 200) {
  try {
    log(`Testing ${name}...`, 'blue');
    const response = await makeRequest(path);
    
    if (response.status === expectedStatus) {
      log(`✅ ${name}: PASS (${response.status})`, 'green');
      return true;
    } else {
      log(`❌ ${name}: FAIL (Expected ${expectedStatus}, got ${response.status})`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ ${name}: ERROR (${error.message})`, 'red');
    return false;
  }
}

async function runTests() {
  log('🧪 Starting Integration Tests for Tenant Portal', 'yellow');
  log('=' .repeat(50), 'yellow');

  const tests = [
    // Basic connectivity
    { name: 'Home Page Redirect', path: '/', expectedStatus: 302 }, // Should redirect to login
    { name: 'Login Page', path: '/login', expectedStatus: 200 },
    { name: 'Health Check API', path: '/api/health', expectedStatus: 200 },
    
    // Authentication endpoints
    { name: 'Auth Session API', path: '/api/auth/session', expectedStatus: 200 },
    
    // Protected routes (should redirect to login)
    { name: 'Dashboard (Protected)', path: '/dashboard', expectedStatus: 302 },
    { name: 'Patients Page (Protected)', path: '/dashboard/patients', expectedStatus: 302 },
    { name: 'Appointments Page (Protected)', path: '/dashboard/appointments', expectedStatus: 302 },
    
    // API endpoints (should require auth)
    { name: 'Patients API (Protected)', path: '/api/patients', expectedStatus: 401 },
    { name: 'Appointments API (Protected)', path: '/api/appointments', expectedStatus: 401 },
  ];

  let passed = 0;
  let total = tests.length;

  for (const test of tests) {
    const result = await testEndpoint(test.name, test.path, test.expectedStatus);
    if (result) passed++;
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  log('=' .repeat(50), 'yellow');
  log(`📊 Test Results: ${passed}/${total} tests passed`, passed === total ? 'green' : 'yellow');
  
  if (passed === total) {
    log('🎉 All basic integration tests passed!', 'green');
    log('✅ The tenant portal integration is working correctly', 'green');
  } else {
    log(`⚠️  ${total - passed} tests failed - check the issues above`, 'yellow');
  }

  log('\n📋 Next Steps:', 'blue');
  log('1. Open http://localhost:3001 in your browser', 'reset');
  log('2. Test manual login and navigation', 'reset');
  log('3. Verify core features work as expected', 'reset');
  log('4. Check the TESTING_GUIDE.md for detailed testing instructions', 'reset');
}

// Run the tests
runTests().catch(error => {
  log(`💥 Test runner error: ${error.message}`, 'red');
  process.exit(1);
});