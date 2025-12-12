#!/usr/bin/env tsx

/**
 * Test script to verify database schema and core services integration
 */

import { PrismaClient } from '@prisma/client'
import { PasswordManagementService } from '../lib/services/password-management-service'
import { EmailConfigurationService } from '../lib/services/email-configuration-service'

const prisma = new PrismaClient()

async function testDatabaseSchema() {
  console.log('🗄️  Testing Database Schema...')
  
  try {
    // Test SuperAdmin table with new fields
    const adminCount = await prisma.superAdmin.count()
    console.log(`✅ SuperAdmin table accessible, count: ${adminCount}`)
    
    // Test EmailProviderConfig table
    const emailConfigCount = await prisma.emailProviderConfig.count()
    console.log(`✅ EmailProviderConfig table accessible, count: ${emailConfigCount}`)
    
    console.log('✅ Database schema tests passed!\n')
  } catch (error) {
    console.error('❌ Database schema test failed:', error)
  }
}

async function testServiceIntegration() {
  console.log('🔗 Testing Service Integration...')
  
  try {
    const emailService = new EmailConfigurationService(prisma)
    
    // Test that the service can interact with the database
    const status = await emailService.getConfigurationStatus()
    console.log(`✅ Email service database integration working`)
    console.log(`   Status: configured=${status.configured}, tested=${status.tested}`)
    
    // Test password service (no database dependency)
    const password = PasswordManagementService.generateSuperAdminPassword()
    const validation = PasswordManagementService.validateSuperAdminPassword(password)
    console.log(`✅ Password service working, generated valid password: ${validation.isValid}`)
    
    console.log('✅ Service integration tests passed!\n')
  } catch (error) {
    console.error('❌ Service integration test failed:', error)
  }
}

async function main() {
  console.log('🧪 Testing Database Schema and Service Integration\n')
  
  await testDatabaseSchema()
  await testServiceIntegration()
  
  console.log('🎉 All integration tests completed!')
  
  await prisma.$disconnect()
}

main().catch(console.error)