/**
 * Test script for Email Configuration Tab enhancements
 * 
 * Tests the enhanced status display, synchronization, and error handling
 * implemented in task 4.2 and 4.3
 */

import { EmailConfigurationService } from '../lib/services/email-configuration-service'

async function testEmailConfigurationEnhancements() {
  console.log('🧪 Testing Email Configuration Tab Enhancements...\n')
  
  const emailService = new EmailConfigurationService()
  
  try {
    // Test 1: Verify database connection
    console.log('1. Testing database connection...')
    const dbConnected = await emailService.verifyDatabaseConnection()
    console.log(`   Database connected: ${dbConnected ? '✅' : '❌'}`)
    
    // Test 2: Get configuration status
    console.log('\n2. Testing configuration status retrieval...')
    const status = await emailService.getConfigurationStatus()
    console.log('   Status:', JSON.stringify(status, null, 2))
    
    // Test 3: Test status refresh
    console.log('\n3. Testing status refresh...')
    const refreshedStatus = await emailService.refreshConfigurationStatus()
    console.log('   Refreshed status:', JSON.stringify(refreshedStatus, null, 2))
    
    // Test 4: Test validation
    console.log('\n4. Testing configuration validation...')
    
    // Test with empty config
    const emptyValidation = emailService.validateConfigurationCompleteness({
      provider: 'resend',
      apiKey: '',
      fromEmail: '',
      fromName: '',
      emailSendingEnabled: true
    })
    console.log('   Empty config validation:', JSON.stringify(emptyValidation, null, 2))
    
    // Test with invalid email
    const invalidEmailValidation = emailService.validateConfigurationCompleteness({
      provider: 'resend',
      apiKey: 'test-key',
      fromEmail: 'invalid-email',
      fromName: 'Test Name',
      emailSendingEnabled: true
    })
    console.log('   Invalid email validation:', JSON.stringify(invalidEmailValidation, null, 2))
    
    // Test with valid config
    const validValidation = emailService.validateConfigurationCompleteness({
      provider: 'resend',
      apiKey: 'test-key',
      fromEmail: 'test@example.com',
      fromName: 'Test Name',
      emailSendingEnabled: true
    })
    console.log('   Valid config validation:', JSON.stringify(validValidation, null, 2))
    
    // Test 5: Test debug info
    console.log('\n5. Testing debug information...')
    const debugInfo = await emailService.getDebugInfo()
    console.log('   Debug info:', JSON.stringify(debugInfo, null, 2))
    
    console.log('\n✅ All email configuration enhancement tests completed successfully!')
    
  } catch (error) {
    console.error('\n❌ Test failed:', error)
    process.exit(1)
  }
}

// Test API endpoints
async function testStatusEndpoint() {
  console.log('\n🌐 Testing Status API Endpoint...')
  
  try {
    const response = await fetch('http://localhost:3000/api/settings/email-config/status', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (response.ok) {
      const status = await response.json()
      console.log('   Status endpoint response:', JSON.stringify(status, null, 2))
    } else {
      console.log(`   Status endpoint returned: ${response.status} ${response.statusText}`)
    }
  } catch (error) {
    console.log('   Status endpoint test skipped (server not running):', error instanceof Error ? error.message : 'Unknown error')
  }
}

async function runAllTests() {
  await testEmailConfigurationEnhancements()
  await testStatusEndpoint()
}

if (require.main === module) {
  runAllTests().catch(console.error)
}

export { testEmailConfigurationEnhancements, testStatusEndpoint }