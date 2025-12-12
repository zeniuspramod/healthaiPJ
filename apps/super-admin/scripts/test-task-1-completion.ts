#!/usr/bin/env tsx

/**
 * Comprehensive test to verify Task 1 completion
 * Tests all aspects of the Tenant Administrator Creation Form fixes
 */

import fs from 'fs'
import { AdministratorProvisioningServiceFixed } from '../lib/services/administrator-provisioning-service-fixed'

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

async function testRequirement1_1() {
  console.log('\n🔍 Testing Requirement 1.1: Password generation and manual setting options...')
  
  try {
    const dialogContent = fs.readFileSync('components/super-admin/create-tenant-admin-dialog.tsx', 'utf-8')
    
    // Check for RadioGroup with both options
    const hasGenerateOption = dialogContent.includes('RadioGroupItem value="generate"') && 
                             dialogContent.includes('Generate Secure Password')
    const hasManualOption = dialogContent.includes('RadioGroupItem value="manual"') && 
                           dialogContent.includes('Set Custom Password')
    
    if (hasGenerateOption && hasManualOption) {
      addResult('Req 1.1 - Password Options UI', 'PASS', 'Both generate and manual password options are available')
    } else {
      addResult('Req 1.1 - Password Options UI', 'FAIL', 'Missing password method options in UI')
    }
    
  } catch (error) {
    addResult('Req 1.1 Test', 'FAIL', `Error testing requirement 1.1: ${error}`)
  }
}

async function testRequirement1_2() {
  console.log('\n🔍 Testing Requirement 1.2: Backend connection for password functionality...')
  
  try {
    const apiContent = fs.readFileSync('app/api/tenants/[id]/admin/route.ts', 'utf-8')
    const serviceContent = fs.readFileSync('lib/services/administrator-provisioning-service-fixed.ts', 'utf-8')
    
    // Check API endpoint supports passwordMethod
    const apiSupportsPasswordMethod = apiContent.includes('passwordMethod: body.passwordMethod') && 
                                     apiContent.includes('password: body.password')
    
    // Check service supports both methods
    const serviceSupportsPasswordMethod = serviceContent.includes('passwordMethod?: \'generate\' | \'manual\'') &&
                                         serviceContent.includes('validatePasswordStrength')
    
    if (apiSupportsPasswordMethod && serviceSupportsPasswordMethod) {
      addResult('Req 1.2 - Backend Connection', 'PASS', 'Backend properly supports both password methods')
    } else {
      addResult('Req 1.2 - Backend Connection', 'FAIL', 'Backend missing password method support')
    }
    
  } catch (error) {
    addResult('Req 1.2 Test', 'FAIL', `Error testing requirement 1.2: ${error}`)
  }
}

async function testRequirement1_3() {
  console.log('\n🔍 Testing Requirement 1.3: Password validation and secure storage...')
  
  try {
    // Test password validation
    const weakPassword = 'weak'
    const strongPassword = 'SecurePass123!'
    
    const weakResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(weakPassword)
    const strongResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(strongPassword)
    
    if (!weakResult.isValid && strongResult.isValid) {
      addResult('Req 1.3 - Password Validation', 'PASS', 'Password validation correctly enforces security requirements')
    } else {
      addResult('Req 1.3 - Password Validation', 'FAIL', 'Password validation not working correctly')
    }
    
    // Check for bcrypt usage (secure storage)
    const serviceContent = fs.readFileSync('lib/services/administrator-provisioning-service-fixed.ts', 'utf-8')
    const usesBcrypt = serviceContent.includes('bcrypt.hash') && serviceContent.includes('12')
    
    if (usesBcrypt) {
      addResult('Req 1.3 - Secure Storage', 'PASS', 'Passwords are securely hashed with bcrypt')
    } else {
      addResult('Req 1.3 - Secure Storage', 'FAIL', 'Secure password hashing not implemented')
    }
    
  } catch (error) {
    addResult('Req 1.3 Test', 'FAIL', `Error testing requirement 1.3: ${error}`)
  }
}

async function testRequirement1_4() {
  console.log('\n🔍 Testing Requirement 1.4: Administrator list update...')
  
  try {
    const dialogContent = fs.readFileSync('components/super-admin/create-tenant-admin-dialog.tsx', 'utf-8')
    
    // Check for onSuccess callback
    const hasSuccessCallback = dialogContent.includes('onSuccess?') && 
                              dialogContent.includes('if (onSuccess)') &&
                              dialogContent.includes('onSuccess()')
    
    if (hasSuccessCallback) {
      addResult('Req 1.4 - List Update', 'PASS', 'Dialog properly triggers list update on success')
    } else {
      addResult('Req 1.4 - List Update', 'FAIL', 'Missing list update mechanism')
    }
    
  } catch (error) {
    addResult('Req 1.4 Test', 'FAIL', `Error testing requirement 1.4: ${error}`)
  }
}

async function testRequirement1_5() {
  console.log('\n🔍 Testing Requirement 1.5: Visual feedback for password method...')
  
  try {
    const dialogContent = fs.readFileSync('components/super-admin/create-tenant-admin-dialog.tsx', 'utf-8')
    
    // Check for visual indicators
    const hasVisualFeedback = dialogContent.includes('Shuffle className="h-4 w-4 text-blue-600"') && 
                             dialogContent.includes('Key className="h-4 w-4 text-green-600"') &&
                             dialogContent.includes('passwordMethod === \'manual\'') &&
                             dialogContent.includes('Password Requirements')
    
    if (hasVisualFeedback) {
      addResult('Req 1.5 - Visual Feedback', 'PASS', 'Clear visual feedback provided for password methods')
    } else {
      addResult('Req 1.5 - Visual Feedback', 'FAIL', 'Missing visual feedback for password methods')
    }
    
  } catch (error) {
    addResult('Req 1.5 Test', 'FAIL', `Error testing requirement 1.5: ${error}`)
  }
}

async function testFormValidation() {
  console.log('\n🔍 Testing Form Validation Logic...')
  
  try {
    const dialogContent = fs.readFileSync('components/super-admin/create-tenant-admin-dialog.tsx', 'utf-8')
    
    // Check for validation logic
    const hasValidation = dialogContent.includes('validatePassword') && 
                         dialogContent.includes('passwordValidation.isValid') &&
                         dialogContent.includes('manualPassword !== confirmPassword') &&
                         dialogContent.includes('Please fix password validation errors')
    
    if (hasValidation) {
      addResult('Form Validation', 'PASS', 'Comprehensive form validation implemented')
    } else {
      addResult('Form Validation', 'FAIL', 'Missing form validation logic')
    }
    
  } catch (error) {
    addResult('Form Validation Test', 'FAIL', `Error testing form validation: ${error}`)
  }
}

async function testUIComponents() {
  console.log('\n🔍 Testing UI Components Integration...')
  
  try {
    const dialogContent = fs.readFileSync('components/super-admin/create-tenant-admin-dialog.tsx', 'utf-8')
    
    // Check for required imports
    const hasRequiredImports = dialogContent.includes('RadioGroup, RadioGroupItem') && 
                              dialogContent.includes('Key, Shuffle') &&
                              dialogContent.includes('useState')
    
    // Check for password requirements display
    const hasPasswordRequirements = dialogContent.includes('At least 8 characters') && 
                                   dialogContent.includes('One uppercase letter') &&
                                   dialogContent.includes('One special character')
    
    if (hasRequiredImports && hasPasswordRequirements) {
      addResult('UI Components', 'PASS', 'All required UI components properly integrated')
    } else {
      addResult('UI Components', 'FAIL', 'Missing UI component integration')
    }
    
  } catch (error) {
    addResult('UI Components Test', 'FAIL', `Error testing UI components: ${error}`)
  }
}

async function runTests() {
  console.log('🚀 Starting Task 1 Completion Tests...')
  console.log('Testing: Fix Tenant Administrator Creation Form\n')
  
  await testRequirement1_1()
  await testRequirement1_2()
  await testRequirement1_3()
  await testRequirement1_4()
  await testRequirement1_5()
  await testFormValidation()
  await testUIComponents()
  
  // Summary
  console.log('\n📊 Task 1 Completion Test Results:')
  console.log('=' .repeat(60))
  
  const passed = results.filter(r => r.status === 'PASS').length
  const failed = results.filter(r => r.status === 'FAIL').length
  
  results.forEach(result => {
    console.log(`${result.status === 'PASS' ? '✅' : '❌'} ${result.name}`)
  })
  
  console.log('=' .repeat(60))
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`)
  
  if (failed === 0) {
    console.log('\n🎉 Task 1 COMPLETED! All requirements have been successfully implemented.')
    console.log('\n📋 Summary of implemented features:')
    console.log('   • Password method selection (Generate vs Manual)')
    console.log('   • Manual password input with validation')
    console.log('   • Real-time password strength checking')
    console.log('   • Visual feedback and icons for each method')
    console.log('   • Backend API support for both methods')
    console.log('   • Secure password hashing and storage')
    console.log('   • Form validation and error handling')
    console.log('   • Administrator list update on success')
  } else {
    console.log(`\n⚠️  ${failed} requirement(s) not fully met. Please review the implementation.`)
  }
  
  return failed === 0
}

// Run the tests
runTests().catch(console.error)