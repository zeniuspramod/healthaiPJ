/**
 * Test script for Database Configuration Management in Database Tab
 * 
 * This script tests the enhanced Database tab functionality including:
 * - Database configuration CRUD operations
 * - Connection testing
 * - Health metrics retrieval
 * - Configuration export/import
 * - Configuration history tracking
 * 
 * Requirements tested: 2.2, 2.3, 2.4, 17.1, 18.1
 */

import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'
import { prisma } from '../lib/db'

interface TestResult {
  test: string
  status: 'PASS' | 'FAIL' | 'SKIP'
  message: string
  details?: any
}

async function runDatabaseConfigManagementTests(): Promise<TestResult[]> {
  const results: TestResult[] = []
  let testTenantId: string | null = null
  let testUserId: string | null = null

  try {
    // Test 0: Create a test SuperAdmin user
    console.log('🧪 Test 0: Creating test SuperAdmin user...')
    try {
      const testUser = await prisma.superAdmin.create({
        data: {
          email: 'test-db-config-admin@example.com',
          password: 'hashed_password',
          firstName: 'Test',
          lastName: 'Admin',
          role: 'super_admin',
        },
      })
      testUserId = testUser.id
      
      results.push({
        test: 'Create test SuperAdmin user',
        status: 'PASS',
        message: 'Test SuperAdmin user created successfully',
        details: { userId: testUserId },
      })
    } catch (error) {
      results.push({
        test: 'Create test SuperAdmin user',
        status: 'FAIL',
        message: `Failed to create test SuperAdmin user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
      return results
    }

    // Test 1: Create a test tenant for isolated deployment
    console.log('🧪 Test 1: Creating test tenant for isolated deployment...')
    try {
      const testTenant = await prisma.tenant.create({
        data: {
          name: 'Test Database Config Tenant',
          email: 'test-db-config@example.com',
          phone: '+1234567890',
          type: 'hospital',
          status: 'active',
          deploymentModel: 'isolated',
          subdomain: 'test-db-config',
          subdomainStatus: 'active',
        },
      })
      testTenantId = testTenant.id
      
      results.push({
        test: 'Create test tenant',
        status: 'PASS',
        message: 'Test tenant created successfully',
        details: { tenantId: testTenantId },
      })
    } catch (error) {
      results.push({
        test: 'Create test tenant',
        status: 'FAIL',
        message: `Failed to create test tenant: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
      return results
    }

    // Test 2: Test database configuration save/retrieve
    console.log('🧪 Test 2: Testing database configuration save and retrieve...')
    try {
      const testConfig = {
        host: 'localhost',
        port: 5432,
        database: 'test_db',
        username: 'test_user',
        password: 'test_password',
        ssl: true,
      }

      // Save configuration
      await DatabaseConfigurationService.saveConfiguration(
        testTenantId!,
        testConfig,
        testUserId!
      )

      // Retrieve configuration
      const retrievedConfig = await DatabaseConfigurationService.getConfiguration(testTenantId!)
      
      if (retrievedConfig && 
          retrievedConfig.host === testConfig.host &&
          retrievedConfig.port === testConfig.port &&
          retrievedConfig.database === testConfig.database &&
          retrievedConfig.username === testConfig.username &&
          retrievedConfig.password === testConfig.password) {
        results.push({
          test: 'Database configuration save/retrieve',
          status: 'PASS',
          message: 'Configuration saved and retrieved successfully',
          details: { config: retrievedConfig },
        })
      } else {
        results.push({
          test: 'Database configuration save/retrieve',
          status: 'FAIL',
          message: 'Configuration mismatch after save/retrieve',
          details: { expected: testConfig, actual: retrievedConfig },
        })
      }
    } catch (error) {
      results.push({
        test: 'Database configuration save/retrieve',
        status: 'FAIL',
        message: `Configuration save/retrieve failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 3: Test connection testing (will fail but should handle gracefully)
    console.log('🧪 Test 3: Testing database connection test...')
    try {
      const testConfig = {
        host: 'nonexistent-host',
        port: 5432,
        database: 'test_db',
        username: 'test_user',
        password: 'test_password',
        ssl: false,
      }

      const connectionResult = await DatabaseConfigurationService.testConnection(testConfig)
      
      if (!connectionResult.success && connectionResult.error) {
        results.push({
          test: 'Database connection test',
          status: 'PASS',
          message: 'Connection test handled failure gracefully',
          details: connectionResult,
        })
      } else {
        results.push({
          test: 'Database connection test',
          status: 'FAIL',
          message: 'Connection test should have failed for invalid host',
          details: connectionResult,
        })
      }
    } catch (error) {
      results.push({
        test: 'Database connection test',
        status: 'FAIL',
        message: `Connection test threw error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 4: Test configuration export
    console.log('🧪 Test 4: Testing configuration export...')
    try {
      const exportData = await DatabaseConfigurationService.exportConfiguration(
        testTenantId!,
        testUserId!
      )
      
      if (exportData.tenantId === testTenantId && 
          exportData.encryptedConfig && 
          exportData.exportTimestamp) {
        results.push({
          test: 'Configuration export',
          status: 'PASS',
          message: 'Configuration exported successfully',
          details: { 
            tenantId: exportData.tenantId,
            hasEncryptedConfig: !!exportData.encryptedConfig,
            exportTimestamp: exportData.exportTimestamp,
          },
        })
      } else {
        results.push({
          test: 'Configuration export',
          status: 'FAIL',
          message: 'Export data incomplete',
          details: exportData,
        })
      }
    } catch (error) {
      results.push({
        test: 'Configuration export',
        status: 'FAIL',
        message: `Configuration export failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 5: Test configuration history
    console.log('🧪 Test 5: Testing configuration history...')
    try {
      const history = await prisma.databaseConfigHistory.findMany({
        where: { tenantId: testTenantId! },
        include: {
          changedByUser: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { timestamp: 'desc' },
      })
      
      if (history.length > 0) {
        const hasUpdateAction = history.some(entry => entry.action === 'updated')
        const hasExportAction = history.some(entry => entry.action === 'exported')
        
        results.push({
          test: 'Configuration history',
          status: 'PASS',
          message: `Found ${history.length} history entries`,
          details: { 
            totalEntries: history.length,
            hasUpdateAction,
            hasExportAction,
            actions: history.map(h => h.action),
          },
        })
      } else {
        results.push({
          test: 'Configuration history',
          status: 'FAIL',
          message: 'No history entries found',
        })
      }
    } catch (error) {
      results.push({
        test: 'Configuration history',
        status: 'FAIL',
        message: `History retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

    // Test 6: Test health metrics (will fail but should handle gracefully)
    console.log('🧪 Test 6: Testing health metrics...')
    try {
      const config = await DatabaseConfigurationService.getConfiguration(testTenantId!)
      if (config) {
        const healthMetrics = await DatabaseConfigurationService.getHealthMetrics(config)
        
        if (healthMetrics.status === 'unhealthy' && !healthMetrics.connectionStatus) {
          results.push({
            test: 'Health metrics',
            status: 'PASS',
            message: 'Health metrics handled connection failure gracefully',
            details: healthMetrics,
          })
        } else {
          results.push({
            test: 'Health metrics',
            status: 'FAIL',
            message: 'Health metrics should show unhealthy status for invalid config',
            details: healthMetrics,
          })
        }
      } else {
        results.push({
          test: 'Health metrics',
          status: 'SKIP',
          message: 'No configuration found for health metrics test',
        })
      }
    } catch (error) {
      results.push({
        test: 'Health metrics',
        status: 'FAIL',
        message: `Health metrics failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    }

  } finally {
    // Cleanup: Delete test tenant and user
    if (testTenantId) {
      console.log('🧹 Cleaning up test tenant...')
      try {
        await prisma.tenant.delete({
          where: { id: testTenantId },
        })
        console.log('✅ Test tenant cleaned up successfully')
      } catch (error) {
        console.error('❌ Failed to clean up test tenant:', error)
      }
    }
    
    if (testUserId) {
      console.log('🧹 Cleaning up test SuperAdmin user...')
      try {
        await prisma.superAdmin.delete({
          where: { id: testUserId },
        })
        console.log('✅ Test SuperAdmin user cleaned up successfully')
      } catch (error) {
        console.error('❌ Failed to clean up test SuperAdmin user:', error)
      }
    }
  }

  return results
}

async function main() {
  console.log('🚀 Starting Database Configuration Management Tests...\n')
  
  const results = await runDatabaseConfigManagementTests()
  
  console.log('\n📊 Test Results Summary:')
  console.log('=' .repeat(50))
  
  let passCount = 0
  let failCount = 0
  let skipCount = 0
  
  results.forEach((result, index) => {
    const statusIcon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⏭️'
    console.log(`${statusIcon} ${index + 1}. ${result.test}: ${result.status}`)
    console.log(`   ${result.message}`)
    if (result.details) {
      console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`)
    }
    console.log()
    
    if (result.status === 'PASS') passCount++
    else if (result.status === 'FAIL') failCount++
    else skipCount++
  })
  
  console.log('=' .repeat(50))
  console.log(`📈 Summary: ${passCount} passed, ${failCount} failed, ${skipCount} skipped`)
  
  if (failCount === 0) {
    console.log('🎉 All tests passed! Database configuration management is working correctly.')
  } else {
    console.log('⚠️  Some tests failed. Please review the implementation.')
  }
  
  process.exit(failCount > 0 ? 1 : 0)
}

if (require.main === module) {
  main().catch((error) => {
    console.error('💥 Test execution failed:', error)
    process.exit(1)
  })
}

export { runDatabaseConfigManagementTests }