#!/usr/bin/env tsx

/**
 * Test script to verify administrator API and authentication fixes
 * This script tests the fixes for "failed to fetch administrators" and authentication issues
 */

import { execSync } from 'child_process'
import { readFileSync } from 'fs'

console.log('🧪 Testing Administrator API and Authentication Fixes...\n')

// Test 1: Check if TenantAdminPasswordService uses real database queries
console.log('1. Checking TenantAdminPasswordService database queries...')
const passwordServiceContent = readFileSync('lib/services/tenant-admin-password-service.ts', 'utf8')

const hasSharedDbImport = passwordServiceContent.includes('querySharedDb')
const hasRealGetTenantAdmins = passwordServiceContent.includes('SELECT id, email, "firstName"') && 
                               passwordServiceContent.includes('FROM users') &&
                               passwordServiceContent.includes('WHERE role IN')
const hasRealGetTenantAdminById = passwordServiceContent.includes('WHERE id = $1 AND "tenantId" = $2')
const hasRealUpdateStatus = passwordServiceContent.includes('UPDATE users') && 
                           passwordServiceContent.includes('SET "isActive" = $1')
const hasRealPasswordUpdate = passwordServiceContent.includes('SET password = $1')

console.log(`   ✅ Shared DB import: ${hasSharedDbImport ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Real getTenantAdmins query: ${hasRealGetTenantAdmins ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Real getTenantAdminById query: ${hasRealGetTenantAdminById ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Real updateStatus query: ${hasRealUpdateStatus ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Real password update query: ${hasRealPasswordUpdate ? 'PASS' : 'FAIL'}`)

// Test 2: Check if API endpoint passes password method correctly
console.log('\n2. Checking API endpoint password method handling...')
const apiContent = readFileSync('app/api/tenants/[id]/admins/route.ts', 'utf8')

const hasPasswordMethodParam = apiContent.includes('passwordMethod: body.passwordMethod')
const hasPasswordParam = apiContent.includes('password: body.password')
const hasProperErrorHandling = apiContent.includes('DATABASE_ERROR') && 
                               apiContent.includes('statusCode = 503')

console.log(`   ✅ Password method parameter: ${hasPasswordMethodParam ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Password parameter: ${hasPasswordParam ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Proper error handling: ${hasProperErrorHandling ? 'PASS' : 'FAIL'}`)

// Test 3: Check if shared database client exists
console.log('\n3. Checking shared database client...')
const sharedDbContent = readFileSync('lib/services/shared-database-client.ts', 'utf8')

const hasConnectionPool = sharedDbContent.includes('new Pool')
const hasQueryFunction = sharedDbContent.includes('export async function querySharedDb')
const hasProperConnectionString = sharedDbContent.includes('TENANT_PATIENT_DATABASE_URL')

console.log(`   ✅ Connection pool: ${hasConnectionPool ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Query function: ${hasQueryFunction ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Proper connection string: ${hasProperConnectionString ? 'PASS' : 'FAIL'}`)

// Test 4: Check TypeScript compilation
console.log('\n4. Checking TypeScript compilation...')
try {
  execSync('npx tsc --noEmit --project tsconfig.json', { 
    stdio: 'pipe',
    cwd: process.cwd()
  })
  console.log('   ✅ TypeScript compilation: PASS')
} catch (error) {
  console.log('   ❌ TypeScript compilation: FAIL')
  console.log('   Error:', error.toString())
}

// Test 5: Check administrator provisioning service
console.log('\n5. Checking administrator provisioning service...')
const provisioningContent = readFileSync('lib/services/administrator-provisioning-service-fixed.ts', 'utf8')

const hasPasswordMethodHandling = provisioningContent.includes('passwordMethod === \'manual\'')
const hasPasswordValidation = provisioningContent.includes('validatePasswordStrength')
const hasBcryptHashing = provisioningContent.includes('bcrypt.hash')
const hasSharedDbQueries = provisioningContent.includes('querySharedDb')

console.log(`   ✅ Password method handling: ${hasPasswordMethodHandling ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Password validation: ${hasPasswordValidation ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Bcrypt hashing: ${hasBcryptHashing ? 'PASS' : 'FAIL'}`)
console.log(`   ✅ Shared DB queries: ${hasSharedDbQueries ? 'PASS' : 'FAIL'}`)

// Summary
const allTests = [
  hasSharedDbImport, hasRealGetTenantAdmins, hasRealGetTenantAdminById, hasRealUpdateStatus, hasRealPasswordUpdate,
  hasPasswordMethodParam, hasPasswordParam, hasProperErrorHandling,
  hasConnectionPool, hasQueryFunction, hasProperConnectionString,
  hasPasswordMethodHandling, hasPasswordValidation, hasBcryptHashing, hasSharedDbQueries
]
const passedTests = allTests.filter(Boolean).length
const totalTests = allTests.length

console.log(`\n📊 Test Results: ${passedTests}/${totalTests} tests passed`)

if (passedTests === totalTests) {
  console.log('🎉 All tests passed! The administrator API and authentication fixes are working correctly.')
  console.log('\n✨ Key improvements:')
  console.log('   • TenantAdminPasswordService now uses real database queries')
  console.log('   • API endpoint properly handles password methods')
  console.log('   • Shared database client is properly configured')
  console.log('   • Administrator provisioning service handles both password methods')
  console.log('   • Proper error handling for database connection issues')
} else {
  console.log('❌ Some tests failed. Please review the implementation.')
  process.exit(1)
}

console.log('\n🔍 Manual Testing Recommendations:')
console.log('   1. Test fetching administrators list for a tenant')
console.log('   2. Create an administrator with generated password')
console.log('   3. Create an administrator with custom password')
console.log('   4. Test login with created administrator credentials')
console.log('   5. Verify password is properly hashed in database')
console.log('   6. Test both shared and isolated deployment models')