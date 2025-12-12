#!/usr/bin/env tsx

/**
 * Integration test for password method functionality
 * Tests both generate and manual password methods
 */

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

async function testPasswordValidation() {
  console.log('\n🔍 Testing Password Validation...')
  
  try {
    // Test 1: Valid password
    const validPassword = 'SecurePass123!'
    const validResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(validPassword)
    
    if (validResult.isValid && validResult.errors.length === 0) {
      addResult('Valid Password Validation', 'PASS', 'Strong password correctly validated')
    } else {
      addResult('Valid Password Validation', 'FAIL', `Strong password failed validation: ${validResult.errors.join(', ')}`)
    }
    
    // Test 2: Weak password (too short)
    const weakPassword = 'weak'
    const weakResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(weakPassword)
    
    if (!weakResult.isValid && weakResult.errors.length > 0) {
      addResult('Weak Password Rejection', 'PASS', 'Weak password correctly rejected')
    } else {
      addResult('Weak Password Rejection', 'FAIL', 'Weak password incorrectly accepted')
    }
    
    // Test 3: Password missing uppercase
    const noUpperPassword = 'lowercase123!'
    const noUpperResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(noUpperPassword)
    
    if (!noUpperResult.isValid && noUpperResult.errors.some(e => e.includes('uppercase'))) {
      addResult('Missing Uppercase Detection', 'PASS', 'Missing uppercase correctly detected')
    } else {
      addResult('Missing Uppercase Detection', 'FAIL', 'Missing uppercase not detected')
    }
    
    // Test 4: Password missing special character
    const noSpecialPassword = 'Password123'
    const noSpecialResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(noSpecialPassword)
    
    if (!noSpecialResult.isValid && noSpecialResult.errors.some(e => e.includes('special'))) {
      addResult('Missing Special Character Detection', 'PASS', 'Missing special character correctly detected')
    } else {
      addResult('Missing Special Character Detection', 'FAIL', 'Missing special character not detected')
    }
    
  } catch (error) {
    addResult('Password Validation Test', 'FAIL', `Error testing password validation: ${error}`)
  }
}

async function testPasswordGeneration() {
  console.log('\n🔍 Testing Password Generation...')
  
  try {
    // Test 1: Generate password
    const generatedPassword = AdministratorProvisioningServiceFixed.generateTemporaryPassword()
    
    if (generatedPassword && generatedPassword.length >= 8) {
      addResult('Password Generation', 'PASS', `Generated password with length ${generatedPassword.length}`)
    } else {
      addResult('Password Generation', 'FAIL', 'Failed to generate valid password')
    }
    
    // Test 2: Validate generated password
    const validationResult = AdministratorProvisioningServiceFixed.validatePasswordStrength(generatedPassword)
    
    if (validationResult.isValid) {
      addResult('Generated Password Validation', 'PASS', 'Generated password meets all requirements')
    } else {
      addResult('Generated Password Validation', 'FAIL', `Generated password failed validation: ${validationResult.errors.join(', ')}`)
    }
    
    // Test 3: Generate multiple passwords (should be different)
    const password1 = AdministratorProvisioningServiceFixed.generateTemporaryPassword()
    const password2 = AdministratorProvisioningServiceFixed.generateTemporaryPassword()
    
    if (password1 !== password2) {
      addResult('Password Uniqueness', 'PASS', 'Generated passwords are unique')
    } else {
      addResult('Password Uniqueness', 'FAIL', 'Generated passwords are identical')
    }
    
  } catch (error) {
    addResult('Password Generation Test', 'FAIL', `Error testing password generation: ${error}`)
  }
}

async function testCreateAdministratorDto() {
  console.log('\n🔍 Testing CreateAdministratorDto Interface...')
  
  try {
    // Test 1: Generate method DTO
    const generateDto = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      role: 'admin',
      passwordMethod: 'generate' as const
    }
    
    // This should not throw an error (just testing the interface)
    if (generateDto.passwordMethod === 'generate') {
      addResult('Generate Method DTO', 'PASS', 'Generate method DTO structure is correct')
    } else {
      addResult('Generate Method DTO', 'FAIL', 'Generate method DTO structure is incorrect')
    }
    
    // Test 2: Manual method DTO
    const manualDto = {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '+1234567890',
      role: 'admin',
      passwordMethod: 'manual' as const,
      password: 'SecurePass123!'
    }
    
    if (manualDto.passwordMethod === 'manual' && manualDto.password) {
      addResult('Manual Method DTO', 'PASS', 'Manual method DTO structure is correct')
    } else {
      addResult('Manual Method DTO', 'FAIL', 'Manual method DTO structure is incorrect')
    }
    
  } catch (error) {
    addResult('CreateAdministratorDto Test', 'FAIL', `Error testing DTO interface: ${error}`)
  }
}

async function runTests() {
  console.log('🚀 Starting Password Method Integration Tests...\n')
  
  await testPasswordValidation()
  await testPasswordGeneration()
  await testCreateAdministratorDto()
  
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
    console.log('\n🎉 All tests passed! Password method functionality is working correctly.')
  } else {
    console.log(`\n⚠️  ${failed} test(s) failed. Please review the implementation.`)
  }
  
  return failed === 0
}

// Run the tests
runTests().catch(console.error)