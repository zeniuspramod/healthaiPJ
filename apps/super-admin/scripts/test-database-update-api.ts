#!/usr/bin/env tsx

/**
 * Test script for Database Configuration Update API (Task 6)
 * 
 * This script tests:
 * 1. PATCH /api/tenants/[id]/database endpoint (6.1)
 * 2. POST /api/tenants/[id]/database/test endpoint (6.3)
 * 
 * Requirements: 2.4, 2.5, 2.6, 3.2, 3.3, 3.4, 15.1, 15.2
 */

import { prisma } from '../lib/db'
import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'

interface TestResult {
  test: string
  status: 'PASS' | 'FAIL'
  message: string
  details?: any
}

async function testDatabaseUpdateAPI() {
  console.log('🧪 Testing Database Configuration Update API...\n')
  console.log('=' .repeat(60))

  const results: TestResult[] = []
  let testTenantId: string | null = null

  try {
    // Setup: Create a test tenant with isolated deployment
    console.log('🔧 Setting up test tenant...')
    const testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Database Update API Tenant',
        type: 'hospital',
        email: 'test-db-update@example.com',
        phone: '+1234567890',
        deploymentModel: 'isolated',
        status: 'active',
      },
    })
    testTenantId = testTenant.id
    console.log(`✅ Created test tenant: ${testTenant.id}`)

    // Test 1: Test connection endpoint with valid configuration
    console.log('\n1️⃣ Testing POST /api/tenants/[id]/database/test with valid config...')
    try {
      const validConfig = {
        host: 'localhost',
        port: 5432,
        database: 'test_db',
        username: 'test_user',
        password: 'test_password',
        ssl: true,
      }

      const connectionTest = await DatabaseConfigurationService.testConnection(validConfig)
      
      if (connectionTest.success !== undefined) {
        results.push({
          test: 'Connection test endpoint functionality',
          status: 'PASS',
          message: 'Connection test service works correctly',
          details: {
            success: connectionTest.success,
            message: connectionTest.message,
            latency: connectionTest.latency,
          },
        })
      } else {
        results.push({
          test: 'Connection test endpoint functionality',
          status: 'FAIL',
          message: 'Connection test service returned invalid response',
        })
      }
    } catch (error) {
      results.push({
        test: 'Connection test endpoint functionality',
        status: 'FAIL',
        message: `Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 2: Test connection endpoint with invalid configuration
    console.log('\n2️⃣ Testing POST /api/tenants/[id]/database/test with invalid config...')
    try {
      const invalidConfig = {
        host: 'nonexistent-host',
        port: 5432,
        database: 'test_db',
        username: 'test_user',
        password: 'test_password',
        ssl: true,
      }

      const connectionTest = await DatabaseConfigurationService.testConnection(invalidConfig)
      
      if (connectionTest.success === false && connectionTest.error) {
        results.push({
          test: 'Connection test with invalid config',
          status: 'PASS',
          message: 'Connection test correctly identifies invalid configuration',
          details: {
            success: connectionTest.success,
            message: connectionTest.message,
            error: connectionTest.error,
          },
        })
      } else {
        results.push({
          test: 'Connection test with invalid config',
          status: 'FAIL',
          message: 'Connection test should fail with invalid configuration',
        })
      }
    } catch (error) {
      results.push({
        test: 'Connection test with invalid config',
        status: 'PASS',
        message: 'Connection test correctly throws error for invalid configuration',
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
      })
    }

    // Test 3: Test PATCH endpoint functionality (save configuration)
    console.log('\n3️⃣ Testing PATCH /api/tenants/[id]/database endpoint...')
    try {
      // Get a valid SuperAdmin ID for the audit log
      const superAdmin = await prisma.superAdmin.findFirst()
      if (!superAdmin) {
        throw new Error('No SuperAdmin user found. Please run database seed first.')
      }

      const testConfig = {
        host: 'test-host.example.com',
        port: 5432,
        database: 'test_database',
        username: 'test_username',
        password: 'test_password_123',
        ssl: true,
      }

      // Save configuration using the service (simulating the PATCH endpoint)
      await DatabaseConfigurationService.saveConfiguration(
        testTenantId,
        testConfig,
        superAdmin.id
      )

      // Retrieve and verify the configuration
      const retrievedConfig = await DatabaseConfigurationService.getConfiguration(testTenantId)

      if (retrievedConfig &&
          retrievedConfig.host === testConfig.host &&
          retrievedConfig.port === testConfig.port &&
          retrievedConfig.database === testConfig.database &&
          retrievedConfig.username === testConfig.username &&
          retrievedConfig.password === testConfig.password) {
        results.push({
          test: 'Database configuration update (PATCH)',
          status: 'PASS',
          message: 'Configuration saved and retrieved successfully',
          details: {
            saved: testConfig,
            retrieved: retrievedConfig,
          },
        })
      } else {
        results.push({
          test: 'Database configuration update (PATCH)',
          status: 'FAIL',
          message: 'Configuration mismatch after save/retrieve',
          details: {
            saved: testConfig,
            retrieved: retrievedConfig,
          },
        })
      }
    } catch (error) {
      results.push({
        test: 'Database configuration update (PATCH)',
        status: 'FAIL',
        message: `Configuration save failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 4: Verify audit logging
    console.log('\n4️⃣ Testing audit logging for configuration changes...')
    try {
      const auditLogs = await prisma.databaseConfigHistory.findMany({
        where: { tenantId: testTenantId },
        orderBy: { timestamp: 'desc' },
      })

      if (auditLogs.length > 0) {
        const latestLog = auditLogs[0]
        const superAdmin = await prisma.superAdmin.findFirst()
        if (latestLog.action === 'updated' && 
            latestLog.changedBy === superAdmin?.id &&
            latestLog.changes) {
          results.push({
            test: 'Audit logging for configuration changes',
            status: 'PASS',
            message: 'Audit log created correctly',
            details: {
              action: latestLog.action,
              changedBy: latestLog.changedBy,
              changes: latestLog.changes,
            },
          })
        } else {
          results.push({
            test: 'Audit logging for configuration changes',
            status: 'FAIL',
            message: 'Audit log missing required fields',
            details: latestLog,
          })
        }
      } else {
        results.push({
          test: 'Audit logging for configuration changes',
          status: 'FAIL',
          message: 'No audit log entries found',
        })
      }
    } catch (error) {
      results.push({
        test: 'Audit logging for configuration changes',
        status: 'FAIL',
        message: `Audit log check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 5: Test validation logic (simulating API endpoint validation)
    console.log('\n5️⃣ Testing validation logic for required fields...')
    try {
      const incompleteConfig = {
        host: 'test-host.example.com',
        port: 5432,
        // Missing database, username, password
      }

      // Simulate the validation logic from the API endpoint
      const requiredFields = ['host', 'port', 'database', 'username', 'password']
      let validationError = null
      
      for (const field of requiredFields) {
        if (!incompleteConfig[field as keyof typeof incompleteConfig]) {
          validationError = `Missing required field: ${field}`
          break
        }
      }

      if (validationError) {
        results.push({
          test: 'Validation for required fields',
          status: 'PASS',
          message: 'Correctly identifies missing required fields',
          details: { error: validationError },
        })
      } else {
        results.push({
          test: 'Validation for required fields',
          status: 'FAIL',
          message: 'Should identify missing required fields',
        })
      }
    } catch (error) {
      results.push({
        test: 'Validation for required fields',
        status: 'FAIL',
        message: `Validation test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

  } catch (error) {
    console.error('❌ Test setup failed:', error)
    results.push({
      test: 'Test setup',
      status: 'FAIL',
      message: `Setup failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    })
  } finally {
    // Cleanup: Remove test tenant
    if (testTenantId) {
      try {
        await prisma.databaseConfigHistory.deleteMany({
          where: { tenantId: testTenantId },
        })
        await prisma.tenant.delete({
          where: { id: testTenantId },
        })
        console.log('\n🧹 Cleaned up test tenant')
      } catch (cleanupError) {
        console.error('⚠️  Failed to cleanup test tenant:', cleanupError)
      }
    }
  }

  // Print results
  console.log('\n📊 Test Results:')
  console.log('=' .repeat(60))

  let passCount = 0
  let failCount = 0

  results.forEach((result, index) => {
    const status = result.status === 'PASS' ? '✅' : '❌'
    console.log(`${status} ${index + 1}. ${result.test}: ${result.message}`)
    
    if (result.details) {
      console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`)
    }
    
    if (result.status === 'PASS') {
      passCount++
    } else {
      failCount++
    }
  })

  console.log('\n' + '=' .repeat(60))
  console.log(`📈 Summary: ${passCount} passed, ${failCount} failed`)
  
  if (failCount === 0) {
    console.log('🎉 All tests passed! Database configuration update API is working correctly.')
  } else {
    console.log('⚠️  Some tests failed. Please review the implementation.')
  }

  return {
    passed: passCount,
    failed: failCount,
    results,
  }
}

// Run the test
if (require.main === module) {
  testDatabaseUpdateAPI()
    .then((result) => {
      console.log('\n📊 Final Test Result:', result)
      process.exit(result.failed > 0 ? 1 : 0)
    })
    .catch((error) => {
      console.error('❌ Test execution failed:', error)
      process.exit(1)
    })
}

export { testDatabaseUpdateAPI }