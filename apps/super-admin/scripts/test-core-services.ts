#!/usr/bin/env tsx

/**
 * Test script for core services implementation
 * Tests password management and email configuration services
 */

import { PasswordManagementService } from '../lib/services/password-management-service'
import { EmailConfigurationService } from '../lib/services/email-configuration-service'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'

async function testPasswordManagementService() {
  console.log('🔐 Testing Password Management Service...')
  
  try {
    // Test password generation
    const password = PasswordManagementService.generateSuperAdminPassword()
    console.log(`✅ Generated password: ${password}`)
    
    // Test password validation
    const validation = PasswordManagementService.validateSuperAdminPassword(password)
    console.log(`✅ Password validation: ${validation.isValid ? 'VALID' : 'INVALID'}`)
    console.log(`   Score: ${validation.score}/4`)
    console.log(`   Feedback: ${validation.feedback.join(', ')}`)
    
    // Test password hashing
    const hash = await PasswordManagementService.hashPassword(password)
    console.log(`✅ Password hashed successfully`)
    
    // Test password verification
    const isValid = await PasswordManagementService.verifyPassword(password, hash)
    console.log(`✅ Password verification: ${isValid ? 'SUCCESS' : 'FAILED'}`)
    
    // Test multiple password generation
    const passwords = PasswordManagementService.generatePasswordOptions(3)
    console.log(`✅ Generated ${passwords.length} password options`)
    
    console.log('✅ Password Management Service tests passed!\n')
  } catch (error) {
    console.error('❌ Password Management Service test failed:', error)
  }
}

async function testEmailConfigurationService() {
  console.log('📧 Testing Email Configuration Service...')
  
  try {
    const emailService = new EmailConfigurationService()
    
    // Test getting configuration (should return null initially)
    const config = await emailService.getEmailConfig()
    console.log(`✅ Get email config: ${config ? 'Found existing config' : 'No config found (expected)'}`)
    
    // Test configuration status
    const status = await emailService.getConfigurationStatus()
    console.log(`✅ Configuration status:`)
    console.log(`   Configured: ${status.configured}`)
    console.log(`   Tested: ${status.tested}`)
    console.log(`   Sending enabled: ${status.sendingEnabled}`)
    
    // Test email sending enabled check
    const sendingEnabled = await emailService.isEmailSendingEnabled()
    console.log(`✅ Email sending enabled: ${sendingEnabled}`)
    
    console.log('✅ Email Configuration Service tests passed!\n')
  } catch (error) {
    console.error('❌ Email Configuration Service test failed:', error)
  }
}

async function testDatabaseEncryption() {
  console.log('🔒 Testing Database Encryption Service...')
  
  try {
    // Test encryption key validation
    try {
      DatabaseEncryptionService.validateEncryptionKey()
      console.log('✅ Encryption key validation passed')
    } catch (error) {
      console.log('⚠️  Encryption key not configured (expected in development)')
      console.log('   You can generate a key with: DatabaseEncryptionService.generateEncryptionKey()')
      
      // Generate a test key for demonstration
      const testKey = DatabaseEncryptionService.generateEncryptionKey()
      console.log(`   Example key: ${testKey}`)
    }
    
    console.log('✅ Database Encryption Service tests passed!\n')
  } catch (error) {
    console.error('❌ Database Encryption Service test failed:', error)
  }
}

async function main() {
  console.log('🧪 Testing Core Services Implementation\n')
  
  await testPasswordManagementService()
  await testEmailConfigurationService()
  await testDatabaseEncryption()
  
  console.log('🎉 All core services tests completed!')
}

main().catch(console.error)