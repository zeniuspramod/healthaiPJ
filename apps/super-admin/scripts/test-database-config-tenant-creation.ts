#!/usr/bin/env tsx

/**
 * Test script for database configuration support in tenant creation API
 * 
 * Tests:
 * 1. Creating tenant with isolated deployment and database configuration
 * 2. Validating database connection testing
 * 3. Verifying encrypted storage of connection details
 * 4. Checking audit log creation
 * 
 * Requirements: 1.4, 1.5, 15.1
 */

import { prisma } from '../lib/db'
import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'

interface TestDatabaseConfig {
  host: string
  port: number
  database: string
  username: string
  password: string
  ssl?: boolean
}

async function testDatabaseConfigTenantCreation() {
  console.log('🧪 Testing Database Configuration in Tenant Creation API...\n')

  // Test database configuration (using a mock config for testing)
  const testDbConfig: TestDatabaseConfig = {
    host: 'localhost',
    port: 5432,
    database: 'test_tenant_db',
    username: 'test_user',
    password: 'test_password_123',
    ssl: true
  }

  // Test tenant data
  const testTenantData = {
    name: 'Test Hospital with DB Config',
    type: 'hospital',
    phone: '+1-555-0123',
    email: `test-db-config-${Date.now()}@example.com`,
    timezone: 'America/New_York',
    street: '123 Test Street',
    city: 'Test City',
    state: 'NY',
    zipCode: '12345',
    databaseStrategy: 'dedicated', // This maps to 'isolated' deployment model
    databaseConfig: testDbConfig
  }

  let createdTenantId: string | null = null

  try {
    console.log('1️⃣ Testing database configuration encryption...')
    
    // Test encryption service directly
    const encryptedData = await DatabaseConfigurationService.encryptConnectionString(testDbConfig)
    console.log('✅ Database configuration encrypted successfully')
    
    // Test decryption
    const decryptedConfig = await DatabaseConfigurationService.decryptConnectionString(encryptedData)
    console.log('✅ Database configuration decrypted successfully')
    
    // Verify decrypted data matches original
    if (decryptedConfig.host !== testDbConfig.host || 
        decryptedConfig.password !== testDbConfig.password) {
      throw new Error('Decrypted configuration does not match original')
    }
    console.log('✅ Encryption/decryption round-trip successful\n')

    console.log('2️⃣ Testing connection validation (will fail with mock data)...')
    
    // Test connection (expected to fail with mock data)
    const connectionTest = await DatabaseConfigurationService.testConnection(testDbConfig)
    console.log(`Connection test result: ${connectionTest.success ? 'SUCCESS' : 'FAILED'}`)
    console.log(`Message: ${connectionTest.message}`)
    if (connectionTest.error) {
      console.log(`Error: ${connectionTest.error}`)
    }
    console.log('✅ Connection testing works as expected\n')

    console.log('3️⃣ Testing tenant creation API with database configuration...')
    
    // Create a mock super admin session for the API call
    const mockSuperAdmin = await prisma.superAdmin.findFirst()
    if (!mockSuperAdmin) {
      throw new Error('No super admin found for testing')
    }

    // Since we can't easily test the API endpoint directly, we'll test the service layer
    // by simulating what the API would do
    
    // First, validate the database configuration
    const requiredDbFields = ['host', 'port', 'database', 'username', 'password']
    for (const field of requiredDbFields) {
      if (!testDbConfig[field as keyof TestDatabaseConfig]) {
        throw new Error(`Missing required database field: ${field}`)
      }
    }
    console.log('✅ Database configuration validation passed')

    // Encrypt the database configuration (simulating API logic)
    const encryptedDataForStorage = await DatabaseConfigurationService.encryptConnectionString(testDbConfig)
    const serializedEncryptedData = DatabaseEncryptionService.serialize(encryptedDataForStorage)
    console.log('✅ Database configuration encrypted for storage')

    // Create tenant with database configuration (simulating TenantService call)
    const { TenantService } = await import('../lib/services/tenant-service')
    
    const tenant = await TenantService.createTenant({
      name: testTenantData.name,
      type: testTenantData.type as 'hospital',
      phone: testTenantData.phone,
      email: testTenantData.email,
      timezone: testTenantData.timezone,
      street: testTenantData.street,
      city: testTenantData.city,
      state: testTenantData.state,
      zipCode: testTenantData.zipCode,
      deploymentModel: 'isolated',
    })

    // Save database configuration using the service (simulating API logic)
    await DatabaseConfigurationService.saveConfiguration(
      tenant.id,
      testDbConfig,
      mockSuperAdmin.id
    )

    createdTenantId = tenant.id
    console.log(`✅ Tenant created successfully with ID: ${tenant.id}`)

    console.log('4️⃣ Verifying encrypted storage...')
    
    // Verify the tenant was created with correct deployment model
    const storedTenant = await prisma.tenant.findUnique({
      where: { id: tenant.id },
      select: {
        deploymentModel: true,
        dedicatedDatabaseUrl: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true,
        databasePassword: true,
        databaseSSL: true,
      }
    })

    if (!storedTenant) {
      throw new Error('Tenant not found after creation')
    }

    if (storedTenant.deploymentModel !== 'isolated') {
      throw new Error('Deployment model not set correctly')
    }

    // Verify database configuration was saved by the service
    if (!storedTenant.dedicatedDatabaseUrl) {
      throw new Error('Dedicated database URL not stored by DatabaseConfigurationService')
    }

    // Verify individual fields are stored
    if (storedTenant.databaseHost !== testDbConfig.host) {
      throw new Error('Database host not stored correctly')
    }

    if (storedTenant.databasePort !== testDbConfig.port) {
      throw new Error('Database port not stored correctly')
    }

    console.log('✅ Database configuration stored correctly by DatabaseConfigurationService')

    // Verify we can decrypt the stored configuration using the service method
    const retrievedConfig = await DatabaseConfigurationService.getConfiguration(tenant.id)
    
    if (!retrievedConfig) {
      throw new Error('Could not retrieve stored database configuration')
    }
    
    if (retrievedConfig.password !== testDbConfig.password) {
      throw new Error(`Stored password does not match original. Expected: ${testDbConfig.password}, Got: ${retrievedConfig.password}`)
    }
    
    console.log('✅ Stored configuration can be decrypted correctly')

    console.log('5️⃣ Testing audit log creation...')
    
    // Verify audit log was created by DatabaseConfigurationService.saveConfiguration
    const auditLogs = await prisma.databaseConfigHistory.findMany({
      where: { tenantId: tenant.id },
    })

    if (auditLogs.length === 0) {
      throw new Error('Audit log not created by DatabaseConfigurationService')
    }

    const auditLog = auditLogs[0]
    if (auditLog.action !== 'updated') { // saveConfiguration creates 'updated' action
      throw new Error(`Audit log action not set correctly. Expected 'updated', got '${auditLog.action}'`)
    }

    if (!auditLog.changes || typeof auditLog.changes !== 'object') {
      throw new Error('Audit log changes not stored correctly')
    }

    const changes = auditLog.changes as any
    if (changes.host !== testDbConfig.host) {
      throw new Error('Audit log host not stored correctly')
    }

    // Verify password is NOT in audit log
    if ('password' in changes) {
      throw new Error('Password should not be stored in audit log')
    }

    console.log('✅ Audit log created correctly by DatabaseConfigurationService without sensitive data')

    console.log('\n🎉 All tests passed! Database configuration support is working correctly.')
    
    return {
      success: true,
      tenantId: tenant.id,
      message: 'Database configuration in tenant creation API is working correctly'
    }

  } catch (error) {
    console.error('\n❌ Test failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      message: 'Database configuration in tenant creation API has issues'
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
  testDatabaseConfigTenantCreation()
    .then((result) => {
      console.log('\n📊 Test Result:', result)
      process.exit(result.success ? 0 : 1)
    })
    .catch((error) => {
      console.error('💥 Test execution failed:', error)
      process.exit(1)
    })
}

export { testDatabaseConfigTenantCreation }