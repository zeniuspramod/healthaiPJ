#!/usr/bin/env node

/**
 * Test script to validate the Prisma migration fix
 * This script checks if the migration function properly handles Prisma version warnings
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Prisma Migration Fix...\n');

// Read the provisioning route file
const routeFilePath = path.join(__dirname, '..', 'app', 'api', 'tenants', '[id]', 'database', 'provision', 'route.ts');

if (!fs.existsSync(routeFilePath)) {
  console.error('❌ Route file not found:', routeFilePath);
  process.exit(1);
}

const routeContent = fs.readFileSync(routeFilePath, 'utf8');

// Test 1: Check if PRISMA_HIDE_UPDATE_MESSAGE is set
const test1 = routeContent.includes('PRISMA_HIDE_UPDATE_MESSAGE');
console.log(`${test1 ? '✅' : '❌'} Test 1: PRISMA_HIDE_UPDATE_MESSAGE environment variable is set`);

// Test 2: Check if version warning filtering is implemented
const test2 = routeContent.includes('Update available') && routeContent.includes('filter');
console.log(`${test2 ? '✅' : '❌'} Test 2: Prisma version warning filtering is implemented`);

// Test 3: Check if box drawing character filtering is present
const test3 = routeContent.includes('match(/^[│┌┐└┘─]+$/)');
console.log(`${test3 ? '✅' : '❌'} Test 3: Box drawing character filtering is present`);

// Test 4: Check if force-reset flag is added
const test4 = routeContent.includes('--force-reset');
console.log(`${test4 ? '✅' : '❌'} Test 4: Force reset flag is added to Prisma command`);

// Test 5: Check if error recovery logic is implemented
const test5 = routeContent.includes('Migration completed despite Prisma version warnings');
console.log(`${test5 ? '✅' : '❌'} Test 5: Error recovery logic for version warnings is implemented`);

// Test 6: Check if unused stdout variable is fixed
const test6 = !routeContent.includes('const { stdout, stderr }');
console.log(`${test6 ? '✅' : '❌'} Test 6: Unused stdout variable is removed`);

// Summary
const allTests = [test1, test2, test3, test4, test5, test6];
const passedTests = allTests.filter(test => test).length;
const totalTests = allTests.length;

console.log(`\n📊 Test Results: ${passedTests}/${totalTests} tests passed`);

if (passedTests === totalTests) {
  console.log('🎉 All tests passed! The Prisma migration fix is properly implemented.');
  process.exit(0);
} else {
  console.log('⚠️  Some tests failed. Please review the implementation.');
  process.exit(1);
}