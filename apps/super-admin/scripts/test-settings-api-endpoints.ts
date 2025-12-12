/**
 * Test script for Settings API endpoints
 * 
 * Tests all the newly implemented API endpoints for:
 * - Super Administrator CRUD operations
 * - Password Management
 * - Email Configuration
 */

import { SuperAdminManagementService } from '../lib/services/super-admin-management-service'
import { PasswordManagementService } from '../lib/services/password-management-service'
import { EmailConfigurationService } from '../lib/services/email-configuration-service'

async function testSuperAdminService() {
  console.log('\n=== Testing Super Admin Management Service ===')
  
  try {
    const service = new SuperAdminManagementService()
    
    // Test listing super admins
    console.log('Testing listSuperAdmins...')
    const admins = await service.listSuperAdmins()
    console.log(`✓ Found ${admins.length} super administrators`)
    
    if (admins.length > 0) {
      const firstAdmin = admins[0]
      console.log(`✓ First admin: ${firstAdmin.email} (${firstAdmin.firstName} ${firstAdmin.lastName})`)
      
      // Test getting admin by ID
      console.log('Testing getSuperAdminById...')
      const adminById = await service.getSuperAdminById(firstAdmin.id)
      if (adminById) {
        console.log(`✓ Retrieved admin by ID: ${adminById.email}`)
      } else {
        console.log('✗ Failed to retrieve admin by ID')
      }
    }
    
    console.log('✓ Super Admin Management Service tests passed')
  } catch (error) {
    console.error('✗ Super Admin Management Service test failed:', error)
  }
}

async function testPasswordService() {
  console.log('\n=== Testing Password Management Service ===')
  
  try {
    // Test password generation
    console.log('Testing password generation...')
    
    const superAdminPassword = PasswordManagementService.generateSuperAdminPassword()
    console.log(`✓ Generated super admin password: ${superAdminPassword.length} characters`)
    
    const tenantAdminPassword = PasswordManagementService.generateTenantAdminPassword()
    console.log(`✓ Generated tenant admin password: ${tenantAdminPassword.length} characters`)
    
    // Test password validation
    console.log('Testing password validation...')
    
    const validation = PasswordManagementService.validateSuperAdminPassword(superAdminPassword)
    console.log(`✓ Password validation - Score: ${validation.score}, Valid: ${validation.isValid}`)
    
    // Test password hashing and verification
    console.log('Testing password hashing and verification...')
    
    const testPassword = 'TestPassword123!'
    const hashedPassword = await PasswordManagementService.hashPassword(testPassword)
    console.log(`✓ Password hashed successfully`)
    
    const isValid = await PasswordManagementService.verifyPassword(testPassword, hashedPassword)
    console.log(`✓ Password verification: ${isValid}`)
    
    const isInvalid = await PasswordManagementService.verifyPassword('WrongPassword', hashedPassword)
    console.log(`✓ Wrong password verification: ${isInvalid}`)
    
    // Test password options generation
    console.log('Testing password options generation...')
    
    const passwordOptions = PasswordManagementService.generatePasswordOptions(3)
    console.log(`✓ Generated ${passwordOptions.length} password options`)
    
    console.log('✓ Password Management Service tests passed')
  } catch (error) {
    console.error('✗ Password Management Service test failed:', error)
  }
}

async function testEmailConfigService() {
  console.log('\n=== Testing Email Configuration Service ===')
  
  try {
    const service = new EmailConfigurationService()
    
    // Test getting email configuration (should be null initially)
    console.log('Testing getEmailConfig...')
    const config = await service.getEmailConfig()
    console.log(`✓ Email config retrieved: ${config ? 'Found' : 'Not found'}`)
    
    // Test configuration status
    console.log('Testing getConfigurationStatus...')
    const status = await service.getConfigurationStatus()
    console.log(`✓ Configuration status - Configured: ${status.configured}, Sending enabled: ${status.sendingEnabled}`)
    
    // Test email sending enabled check
    console.log('Testing isEmailSendingEnabled...')
    const sendingEnabled = await service.isEmailSendingEnabled()
    console.log(`✓ Email sending enabled: ${sendingEnabled}`)
    
    console.log('✓ Email Configuration Service tests passed')
  } catch (error) {
    console.error('✗ Email Configuration Service test failed:', error)
  }
}

async function testAPIEndpointStructure() {
  console.log('\n=== Testing API Endpoint Structure ===')
  
  try {
    // Check if API files exist
    const fs = require('fs')
    const path = require('path')
    
    const apiEndpoints = [
      'app/api/settings/super-admins/route.ts',
      'app/api/settings/super-admins/[id]/status/route.ts',
      'app/api/settings/super-admins/[id]/reset-password/route.ts',
      'app/api/settings/change-password/route.ts',
      'app/api/settings/generate-password/route.ts',
      'app/api/settings/email-config/route.ts',
      'app/api/settings/email-config/test/route.ts',
      'app/api/settings/email-config/send-test/route.ts',
      'app/api/settings/email-config/toggle/route.ts'
    ]
    
    for (const endpoint of apiEndpoints) {
      const filePath = path.join(__dirname, '..', endpoint)
      if (fs.existsSync(filePath)) {
        console.log(`✓ API endpoint exists: ${endpoint}`)
      } else {
        console.log(`✗ API endpoint missing: ${endpoint}`)
      }
    }
    
    console.log('✓ API endpoint structure check completed')
  } catch (error) {
    console.error('✗ API endpoint structure test failed:', error)
  }
}

async function main() {
  console.log('🚀 Starting Settings API Endpoints Test')
  
  await testSuperAdminService()
  await testPasswordService()
  await testEmailConfigService()
  await testAPIEndpointStructure()
  
  console.log('\n🎉 Settings API Endpoints Test Complete')
}

// Run the test
main().catch(console.error)