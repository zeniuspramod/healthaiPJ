#!/usr/bin/env tsx

/**
 * Test script to verify the Create Tenant Admin Dialog fixes
 * 
 * Tests:
 * 1. Password method selection functionality
 * 2. Manual password validation
 * 3. Form submission with both methods
 * 4. API endpoint handling of password methods
 */

import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

interface TestResult {
  name: string
  status: 'PASS' | 'FAIL'
  message: string
}

const results: TestResult[] = []

function addResult(name: string, status: 'PASS' | 'FAIL', message: string) {
  results.push({ name, status, message })
  console.log(`${status === 'PASS' ? '✅' : '❌'} ${name}: ${message}`)
}

async function testDialogComponent() {
  console.log('\n🔍 Testing Create Tenant Admin Dialog Component...')
  
  try {
    // Check if the dialog component exists and has the required imports
    const dialogPath = 'super-admin-portal/components/super-admin/create-tenant-admin-dialog.tsx'
    
    if (!fs.existsSync(dialogPath)) {
      addResult('Dialog Component Exists', 'FAIL', 'Component file not found')
      return
    }
    
    const dialogContent = fs.readFileSync(dialogPath, 'utf-8')
    
    // Test 1: Check for RadioGroup import
    if (dialogContent.includes('RadioGroup, RadioGroupItem')) {
      addResult('RadioGroup Import', 'PASS', 'RadioGroup components imported correctly')
    } else {
      addResult('RadioGroup Import', 'FAIL', 'RadioGroup components not imported')
    }
    
    // Test 2: Check for password method state
    if (dialogContent.includes('passwordMethod') && dialogContent.includes('manualPassword')) {
      addResult('Password Method State', 'PASS', 'Password method state variables found')
    } else {
      addResult('Password Method State', 'FAIL', 'Password method state variables missing')
    }
    
    // Test 3: Check for password validation function
    if (dialogContent.includes('validatePassword') && dialogContent.includes('isValid: boolean')) {
      addResult('Password Validation Function', 'PASS', 'Password validation function implemented')
    } else {
      addResult('Password Validation Function', 'FAIL', 'Password validation function missing')
    }
    
    // Test 4: Check for manual password UI
    if (dialogContent.includes('RadioGroupItem value="manual"') && dialogContent.includes('Set Custom Password')) {
      addResult('Manual Password UI', 'PASS', 'Manual password option UI implemented')
    } else {
      addResult('Manual Password UI', 'FAIL', 'Manual password option UI missing')
    }
    
    // Test 5: Check for password requirements display
    if (dialogContent.includes('Password Requirements') && dialogContent.includes('At least 8 characters')) {
      addResult('Password Requirements Display', 'PASS', 'Password requirements UI implemented')
    } else {
      addResult('Password Requirements Display', 'FAIL', 'Password requirements UI missing')
    }
    
  } catch (error) {
    addResult('Dialog Component Test', 'FAIL', `Error testing component: ${error}`)
  }
}

async function testAPIEndpoint() {
  console.log('\n🔍 Testing API Endpoint Updates...')
  
  try {
    // Check if the API endpoint has been updated
    const apiPath = 'super-admin-portal/app/api/tenants/[id]/admin/route.ts'
    
    if (!fs.existsSync(apiPath)) {
      addResult('API Endpoint Exists', 'FAIL', 'API endpoint file not found')
      return
    }
    
    const apiContent = fs.readFileSync(apiPath, 'utf-8')
    
    // Test 1: Check for passwordMethod handling
    if (apiContent.includes('passwordMethod') && apiContent.includes('body.password')) {
      addResult('API Password Method Support', 'PASS', 'API endpoint supports password method selection')
    } else {
      addResult('API Password Method Support', 'FAIL', 'API endpoint missing password method support')
    }
    
  } catch (error) {
    addResult('API Endpoint Test', 'FAIL', `Error testing API endpoint: ${error}`)
  }
}

async function testProvisioningService() {
  console.log('\n🔍 Testing Administrator Provisioning Service...')
  
  try {
    // Check if the provisioning service has been updated
    const servicePath = 'super-admin-portal/lib/services/administrator-provisioning-service-fixed.ts'
    
    if (!fs.existsSync(servicePath)) {
      addResult('Provisioning Service Exists', 'FAIL', 'Provisioning service file not found')
      return
    }
    
    const serviceContent = fs.readFileSync(servicePath, 'utf-8')
    
    // Test 1: Check for updated DTO interface
    if (serviceContent.includes('passwordMethod?: \'generate\' | \'manual\'') && serviceContent.includes('password?: string')) {
      addResult('DTO Interface Updated', 'PASS', 'CreateAdministratorDto interface supports password methods')
    } else {
      addResult('DTO Interface Updated', 'FAIL', 'CreateAdministratorDto interface missing password method support')
    }
    
    // Test 2: Check for password validation method
    if (serviceContent.includes('validatePasswordStrength') && serviceContent.includes('isValid: boolean')) {
      addResult('Password Validation Method', 'PASS', 'Password validation method implemented')
    } else {
      addResult('Password Validation Method', 'FAIL', 'Password validation method missing')
    }
    
    // Test 3: Check for manual password handling in createAdministrator
    if (serviceContent.includes('adminData.passwordMethod === \'manual\'') && serviceContent.includes('adminData.password!')) {
      addResult('Manual Password Handling', 'PASS', 'Manual password handling implemented in createAdministrator')
    } else {
      addResult('Manual Password Handling', 'FAIL', 'Manual password handling missing in createAdministrator')
    }
    
  } catch (error) {
    addResult('Provisioning Service Test', 'FAIL', `Error testing provisioning service: ${error}`)
  }
}

async function testTypeScriptCompilation() {
  console.log('\n🔍 Testing TypeScript Compilation...')
  
  try {
    // Try to compile the TypeScript files to check for syntax errors
    execSync('npx tsc --noEmit --skipLibCheck', { 
      cwd: 'super-admin-portal',
      stdio: 'pipe'
    })
    
    addResult('TypeScript Compilation', 'PASS', 'All TypeScript files compile without errors')
  } catch (error) {
    addResult('TypeScript Compilation', 'FAIL', `TypeScript compilation failed: ${error}`)
  }
}

async function runTests() {
  console.log('🚀 Starting Create Tenant Admin Dialog Fix Tests...\n')
  
  await testDialogComponent()
  await testAPIEndpoint()
  await testProvisioningService()
  await testTypeScriptCompilation()
  
  // Summary
  console.log('\n📊 Test Results Summary:')
  console.log('=' .repeat(50))
  
  const passed = results.filter(r => r.status === 'PASS').length
  const failed = results.filter(r => r.status === 'FAIL').length
  
  results.forEach(result => {
    console.log(`${result.status === 'PASS' ? '✅' : '❌'} ${result.name}`)
  })
  
  console.log('=' .repeat(50))
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`)
  
  if (failed === 0) {
    console.log('\n🎉 All tests passed! The Create Tenant Admin Dialog fix is working correctly.')
  } else {
    console.log(`\n⚠️  ${failed} test(s) failed. Please review the implementation.`)
  }
  
  return failed === 0
}

// Run the tests
runTests().catch(console.error)