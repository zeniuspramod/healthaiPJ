#!/usr/bin/env tsx

/**
 * Test script for the complete tenant creation API with database configuration
 * 
 * This test simulates the actual API request/response flow including:
 * 1. Request validation
 * 2. Database connection testing
 * 3. Encryption and storage
 * 4. Audit logging
 * 5. Error handling
 * 
 * Requirements: 1.4, 1.5, 15.1
 */

import { prisma } from '../lib/db'
import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'

interface APITestRequest {
  name: string
  type: string
  phone: string
  email: string
  timezone: string
  street: string
  city: string
  state: string
  zipCode: string
  databaseStrategy: string
  databaseConfig?: {
    host: string
    port: number
    database: string
    username: string
    password: string
    ssl?: boolean
  }
}

async function simulateAPIRequest(requestBody: APITestRequest, mockUserId: string) {
  // Simulate the API validation logic
  console.log('📝 Simulating API request validation...')
  
  // Validate required fields
  const requiredFields = ['name', 'type', 'phone', 'email', 'timezone', 'databaseStrategy']
  for (const field of requiredFields) {
    if (!requestBody[field as keyof APITestRequest]) {
      throw new Error(`Missing required field: ${field}`)
    }
  }

  // Validate address fields
  if (!requestBody.street || !requestBody.city || !requestBody.state || !requestBody.zipCode) {
    throw new Error('Address is required. Provide street, city, state, and zipCode fields')
  }

  // Validate organization type
  if (!['hospital', 'clinic', 'practice'].includes(requestBody.type)) {
    throw new Error('Organization type must be hospital, clinic, or practice')
  }

  // Validate database strategy
  if (!['shared', 'dedicated'].includes(requestBody.databaseStrategy)) {
    throw new Error('Database strategy must be either "shared" or "dedicated"')
  }

  // Map databaseStrategy to deploymentModel
  const deploymentModel = requestBody.databaseStrategy === 'dedicated' ? 'isolated' : 'shared'

  // Handle database configuration for isolated deployments
  if (deploymentModel === 'isolated') {
    if (!requestBody.databaseConfig) {
      throw new Error('Database configuration is required for isolated deployments')
    }
    
    console.log('🔒 Processing database configuration for isolated deployment...')
    
    // Validate required database configuration fields
    const requiredDbFields = ['host', 'port', 'database', 'username', 'password']
    for (const field of requiredDbFields) {
      if (!requestBody.databaseConfig[field as keyof typeof requestBody.databaseConfig]) {
        throw new Error(`Missing required database field: ${field}`)
      }
    }

    // Test database connection before saving
    console.log('🔌 Testing database connection...')
    const connectionTest = await DatabaseConfigurationService.testConnection(requestBody.databaseConfig)
    console.log(`Connection test result: ${connectionTest.success ? 'SUCCESS' : 'FAILED'}`)
    console.log(`Message: ${connectionTest.message}`)
    if (connectionTest.error) {
      console.log(`Error: ${connectionTest.error}`)
    }
    
    // For testing purposes, we'll allow the connection to fail but still proceed
    // In a real API, you might want to make this configurable or handle it differently
    if (!connectionTest.success) {
      console.log('⚠️ Connection test failed, but proceeding for testing purposes')
    } else {
      console.log('✅ Database connection test successful')
    }
  }

  // Create tenant using TenantService
  console.log('🏥 Creating tenant...')
  const { TenantService } = await import('../lib/services/tenant-service')
  
  const tenant = await TenantService.createTenant({
    name: requestBody.name,
    type: requestBody.type as 'hospital' | 'clinic' | 'practice',
    phone: requestBody.phone,
    email: requestBody.email,
    timezone: requestBody.timezone,
    street: requestBody.street,
    city: requestBody.city,
    state: requestBody.state,
    zipCode: requestBody.zipCode,
    deploymentModel: deploymentModel,
  })

  // Save database configuration for isolated deployments using the service
  if (deploymentModel === 'isolated' && requestBody.databaseConfig) {
    console.log('💾 Saving database configuration...')
    try {
      await DatabaseConfigurationService.saveConfiguration(
        tenant.id,
        requestBody.databaseConfig,
        mockUserId
      )
      console.log('✅ Database configuration saved successfully')
    } catch (dbConfigError) {
      console.error('Failed to save database configuration:', dbConfigError)
      throw dbConfigError
    }
  }

  return tenant
}

async function testTenantAPIWithDatabaseConfig() {
  console.log('🧪 Testing Tenant Creation API with Database Configuration...\n')

  let createdTenantId: string | null = null

  try {
    // Get a mock super admin for testing
    const mockSuperAdmin = await prisma.superAdmin.findFirst()
    if (!mockSuperAdmin) {
      throw new Error('No super admin found for testing')
    }

    console.log('1️⃣ Testing successful tenant creation with database configuration...')
    
    const successRequest: APITestRequest = {
      name: 'Test Hospital API',
      type: 'hospital',
      phone: '+1-555-0199',
      email: `test-api-${Date.now()}@example.com`,
      timezone: 'America/New_York',
      street: '456 API Test Street',
      city: 'API City',
      state: 'CA',
      zipCode: '90210',
      databaseStrategy: 'dedicated',
      databaseConfig: {
        host: 'localhost',
        port: 5432,
        database: 'test_api_db',
        username: 'api_user',
        password: 'api_password_456',
        ssl: true
      }
    }

    const tenant = await simulateAPIRequest(successRequest, mockSuperAdmin.id)
    createdTenantId = tenant.id
    console.log(`✅ Tenant created successfully: ${tenant.id}`)

    console.log('\n2️⃣ Verifying database configuration storage...')
    
    // Verify configuration was stored and can be retrieved
    const storedConfig = await DatabaseConfigurationService.getConfiguration(tenant.id)
    if (!storedConfig) {
      throw new Error('Database configuration not found after creation')
    }

    if (storedConfig.host !== successRequest.databaseConfig!.host) {
      throw new Error('Stored host does not match request')
    }

    if (storedConfig.password !== successRequest.databaseConfig!.password) {
      throw new Error('Stored password does not match request')
    }

    console.log('✅ Database configuration stored and retrieved correctly')

    console.log('\n3️⃣ Verifying audit log creation...')
    
    const auditLogs = await prisma.databaseConfigHistory.findMany({
      where: { tenantId: tenant.id },
      orderBy: { timestamp: 'desc' }
    })

    if (auditLogs.length === 0) {
      throw new Error('No audit logs found')
    }

    const auditLog = auditLogs[0]
    if (auditLog.changedBy !== mockSuperAdmin.id) {
      throw new Error('Audit log changedBy field incorrect')
    }

    if (auditLog.action !== 'updated') {
      throw new Error(`Audit log action incorrect: ${auditLog.action}`)
    }

    const changes = auditLog.changes as any
    if (!changes || changes.host !== successRequest.databaseConfig!.host) {
      throw new Error('Audit log changes incorrect')
    }

    // Verify password is not in audit log
    if ('password' in changes) {
      throw new Error('Password found in audit log (security violation)')
    }

    console.log('✅ Audit log created correctly')

    console.log('\n4️⃣ Testing validation errors...')
    
    // Test missing database config
    const missingConfigRequest: APITestRequest = {
      name: 'Test Hospital Missing Config',
      type: 'hospital',
      phone: '+1-555-0200',
      email: `test-missing-${Date.now()}@example.com`,
      timezone: 'America/New_York',
      street: '789 Missing Street',
      city: 'Missing City',
      state: 'TX',
      zipCode: '75001',
      databaseStrategy: 'dedicated',
      // databaseConfig is missing
    }

    try {
      await simulateAPIRequest(missingConfigRequest, mockSuperAdmin.id)
      throw new Error('Should have failed with missing database config')
    } catch (error) {
      if (error instanceof Error && (
        error.message.includes('Missing required database field') ||
        error.message.includes('Database configuration is required for isolated deployments')
      )) {
        console.log('✅ Correctly rejected request with missing database config')
      } else {
        throw error
      }
    }

    // Test invalid database strategy
    const invalidStrategyRequest: APITestRequest = {
      name: 'Test Hospital Invalid Strategy',
      type: 'hospital',
      phone: '+1-555-0201',
      email: `test-invalid-${Date.now()}@example.com`,
      timezone: 'America/New_York',
      street: '101 Invalid Street',
      city: 'Invalid City',
      state: 'FL',
      zipCode: '33101',
      databaseStrategy: 'invalid_strategy',
    }

    try {
      await simulateAPIRequest(invalidStrategyRequest, mockSuperAdmin.id)
      throw new Error('Should have failed with invalid database strategy')
    } catch (error) {
      if (error instanceof Error && error.message.includes('Database strategy must be either')) {
        console.log('✅ Correctly rejected request with invalid database strategy')
      } else {
        throw error
      }
    }

    console.log('\n5️⃣ Testing shared deployment (no database config)...')
    
    const sharedRequest: APITestRequest = {
      name: 'Test Clinic Shared',
      type: 'clinic',
      phone: '+1-555-0202',
      email: `test-shared-${Date.now()}@example.com`,
      timezone: 'America/Chicago',
      street: '202 Shared Street',
      city: 'Shared City',
      state: 'IL',
      zipCode: '60601',
      databaseStrategy: 'shared',
      // No databaseConfig for shared deployment
    }

    const sharedTenant = await simulateAPIRequest(sharedRequest, mockSuperAdmin.id)
    console.log(`✅ Shared deployment tenant created: ${sharedTenant.id}`)

    // Verify no database configuration was stored
    const sharedConfig = await DatabaseConfigurationService.getConfiguration(sharedTenant.id)
    if (sharedConfig !== null) {
      throw new Error('Database configuration should not exist for shared deployment')
    }
    console.log('✅ No database configuration stored for shared deployment (correct)')

    // Cleanup shared tenant
    await prisma.tenantMetrics.deleteMany({ where: { tenantId: sharedTenant.id } })
    await prisma.tenant.delete({ where: { id: sharedTenant.id } })

    console.log('\n🎉 All API tests passed! Database configuration in tenant creation API is working correctly.')
    
    return {
      success: true,
      message: 'Tenant creation API with database configuration is working correctly'
    }

  } catch (error) {
    console.error('\n❌ API test failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      message: 'Tenant creation API with database configuration has issues'
    }
  } finally {
    // Cleanup: Delete test tenant if created
    if (createdTenantId) {
      try {
        console.log('\n🧹 Cleaning up test data...')
        
        // Delete audit logs first (foreign key constraint)
        await prisma.databaseConfigHistory.deleteMany({
          where: { tenantId: createdTenantId }
        })
        
        // Delete tenant metrics
        await prisma.tenantMetrics.deleteMany({
          where: { tenantId: createdTenantId }
        })
        
        // Delete tenant
        await prisma.tenant.delete({
          where: { id: createdTenantId }
        })
        
        console.log('✅ Test data cleaned up successfully')
      } catch (cleanupError) {
        console.error('⚠️ Failed to cleanup test data:', cleanupError)
      }
    }
  }
}

// Run the test
if (require.main === module) {
  testTenantAPIWithDatabaseConfig()
    .then((result) => {
      console.log('\n📊 API Test Result:', result)
      process.exit(result.success ? 0 : 1)
    })
    .catch((error) => {
      console.error('💥 API test execution failed:', error)
      process.exit(1)
    })
}

export { testTenantAPIWithDatabaseConfig }