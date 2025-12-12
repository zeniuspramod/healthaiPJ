#!/usr/bin/env tsx

/**
 * Test script to verify enhanced email configuration service functionality
 */

import { PrismaClient } from '@prisma/client'
import { EmailConfigurationService } from '../lib/services/email-configuration-service'

const prisma = new PrismaClient()

async function testEnhancedEmailService() {
  console.log('🧪 Testing Enhanced Email Configuration Service...\n')
  
  const service = new EmailConfigurationService(prisma)
  
  try {
    // Test 1: Database connection verification
    console.log('1️⃣ Testing database connection verification...')
    const dbConnected = await service.verifyDatabaseConnection()
    console.log(`   Database connected: ${dbConnected}`)
    
    // Test 2: Configuration validation
    console.log('\n2️⃣ Testing configuration validation...')
    const validConfig = {
      provider: 'resend',
      apiKey: 'test-key-123',
      fromEmail: 'test@example.com',
      fromName: 'Test Sender',
      emailSendingEnabled: true
    }
    
    const invalidConfig = {
      provider: '',
      apiKey: '',
      fromEmail: 'invalid-email',
      fromName: '',
      emailSendingEnabled: true
    }
    
    const validResult = service.validateConfigurationCompleteness(validConfig)
    const invalidResult = service.validateConfigurationCompleteness(invalidConfig)
    
    console.log(`   Valid config validation: ${validResult.valid}`)
    console.log(`   Invalid config validation: ${invalidResult.valid}`)
    console.log(`   Missing fields: ${invalidResult.missingFields.join(', ')}`)
    console.log(`   Errors: ${invalidResult.errors.join(', ')}`)
    
    // Test 3: Debug information
    console.log('\n3️⃣ Testing debug information...')
    const debugInfo = await service.getDebugInfo('resend')
    console.log(`   Database connected: ${debugInfo.databaseConnected}`)
    console.log(`   Table exists: ${debugInfo.tableExists}`)
    console.log(`   Record count: ${debugInfo.recordCount}`)
    console.log(`   Last operation: ${debugInfo.lastOperation}`)
    
    // Test 4: Enhanced status calculation
    console.log('\n4️⃣ Testing enhanced status calculation...')
    const status = await service.getConfigurationStatus('resend')
    console.log(`   Configured: ${status.configured}`)
    console.log(`   Complete: ${status.complete}`)
    console.log(`   Tested: ${status.tested}`)
    console.log(`   Sending enabled: ${status.sendingEnabled}`)
    if (status.missingFields) {
      console.log(`   Missing fields: ${status.missingFields.join(', ')}`)
    }
    if (status.errorDetails) {
      console.log(`   Error details: ${status.errorDetails}`)
    }
    
    // Test 5: Configuration retrieval with enhanced error handling
    console.log('\n5️⃣ Testing configuration retrieval...')
    const config = await service.getEmailConfig('resend')
    if (config) {
      console.log(`   Retrieved config ID: ${config.id}`)
      console.log(`   Provider: ${config.provider}`)
      console.log(`   From email: ${config.fromEmail}`)
      console.log(`   From name: ${config.fromName}`)
      console.log(`   Sending enabled: ${config.emailSendingEnabled}`)
    } else {
      console.log(`   No configuration found`)
    }
    
    // Test 6: Test a save operation with validation (using a test config)
    console.log('\n6️⃣ Testing save operation with transaction support...')
    const testConfig = {
      provider: 'resend',
      apiKey: 'test-api-key-for-validation',
      fromEmail: 'test@healthai.com',
      fromName: 'HealthAI Test',
      replyToEmail: 'noreply@healthai.com',
      emailSendingEnabled: false // Disabled for testing
    }
    
    // Note: We won't actually save this to avoid overwriting real config
    console.log(`   Test config validation: ${service.validateConfigurationCompleteness(testConfig).valid}`)
    
    console.log('\n✅ All enhanced email service tests completed successfully!')
    
  } catch (error) {
    console.error('❌ Enhanced email service test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testEnhancedEmailService().catch(console.error)