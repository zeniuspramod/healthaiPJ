#!/usr/bin/env tsx

/**
 * Test script for post-tenant-creation database provisioning workflow
 * 
 * This script tests the implementation of Requirements 2.1, 2.2, 2.3:
 * - Tenant creation precedes database provisioning
 * - Progressive creation process with proper error handling
 * - Database provisioning with tenant context
 */

import { prisma } from '../lib/db'

interface TestResult {
  success: boolean
  message: string
  details?: any
}

async function testTenantCreationFirst(): Promise<TestResult> {
  console.log('\n🧪 Testing tenant creation precedes database provisioning...')
  
  try {
    // Create a test tenant with isolated deployment
    const testTenant = {
      name: 'Test Hospital for DB Provisioning',
      type: 'hospital' as const,
      street: '123 Test Street',
      city: 'Test City',
      state: 'TS',
      zipCode: '12345',
      country: 'USA',
      phone: '+1-555-0123',
      email: `test-db-provisioning-${Date.now()}@example.com`,
      timezone: 'UTC',
      deploymentModel: 'isolated' as const,
      databaseProvisioningMode: 'new',
      primaryContact: {
        name: 'Test Contact',
        email: 'contact@test.com',
        phone: '+1-555-0124',
      },
    }

    // Simulate API call to create tenant
    const response = await fetch('http://localhost:3000/api/tenants', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token', // This would be a real token in practice
      },
      body: JSON.stringify(testTenant),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return {
        success: false,
        message: `Tenant creation failed: ${errorData.error?.message || 'Unknown error'}`,
        details: errorData,
      }
    }

    const createdTenant = await response.json()
    
    // Verify tenant was created without database instance
    const tenantFromDb = await prisma.tenant.findUnique({
      where: { id: createdTenant.id },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenantFromDb) {
      return {
        success: false,
        message: 'Tenant not found in database after creation',
      }
    }

    if (tenantFromDb.databaseInstance) {
      return {
        success: false,
        message: 'Database instance was created during tenant creation (should be created separately)',
        details: { databaseInstance: tenantFromDb.databaseInstance },
      }
    }

    // Clean up
    await prisma.tenant.delete({ where: { id: createdTenant.id } })

    return {
      success: true,
      message: 'Tenant created successfully without immediate database provisioning',
      details: {
        tenantId: createdTenant.id,
        deploymentModel: tenantFromDb.deploymentModel,
      },
    }
  } catch (error) {
    return {
      success: false,
      message: `Test failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error,
    }
  }
}

async function testDatabaseProvisioningWithTenantContext(): Promise<TestResult> {
  console.log('\n🧪 Testing database provisioning with tenant context...')
  
  try {
    // First create a tenant
    const tenant = await prisma.tenant.create({
      data: {
        name: 'Test Tenant for DB Context',
        type: 'clinic',
        street: '456 Context Street',
        city: 'Context City',
        state: 'CT',
        zipCode: '67890',
        country: 'USA',
        phone: '+1-555-0125',
        email: `test-context-${Date.now()}@example.com`,
        timezone: 'UTC',
        deploymentModel: 'isolated',
        status: 'trial',
        maxUsers: 10,
        currentUserCount: 0,
        storageQuotaMB: 1000,
        apiRateLimit: 1000,
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    // Create tenant metrics record
    await prisma.tenantMetrics.create({
      data: {
        tenantId: tenant.id,
        activeUsers: 0,
        totalUsers: 0,
        storageUsedMB: 0,
        apiCallsToday: 0,
      },
    })

    // Test database provisioning API endpoint
    const provisioningResponse = await fetch(`http://localhost:3000/api/tenants/${tenant.id}/database/provision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token',
      },
      body: JSON.stringify({
        mode: 'new',
      }),
    })

    if (!provisioningResponse.ok) {
      const errorData = await provisioningResponse.json()
      
      // Clean up
      await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
      await prisma.tenant.delete({ where: { id: tenant.id } })
      
      return {
        success: false,
        message: `Database provisioning failed: ${errorData.error?.message || 'Unknown error'}`,
        details: errorData,
      }
    }

    const provisioningResult = await provisioningResponse.json()

    // Verify database was provisioned with tenant context
    const updatedTenant = await prisma.tenant.findUnique({
      where: { id: tenant.id },
      include: {
        databaseInstance: true,
      },
    })

    if (!updatedTenant?.databaseInstance) {
      // Clean up
      await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
      await prisma.tenant.delete({ where: { id: tenant.id } })
      
      return {
        success: false,
        message: 'Database instance not created after provisioning',
      }
    }

    // Verify database name includes tenant ID
    const expectedDatabaseName = `tenant_${tenant.id.toLowerCase().replace(/-/g, '_')}`
    if (updatedTenant.databaseInstance.database !== expectedDatabaseName) {
      // Clean up
      await prisma.databaseInstance.delete({ where: { id: updatedTenant.databaseInstance.id } })
      await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
      await prisma.tenant.delete({ where: { id: tenant.id } })
      
      return {
        success: false,
        message: `Database name does not include tenant context. Expected: ${expectedDatabaseName}, Got: ${updatedTenant.databaseInstance.database}`,
      }
    }

    // Clean up
    await prisma.databaseInstance.delete({ where: { id: updatedTenant.databaseInstance.id } })
    await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
    await prisma.tenant.delete({ where: { id: tenant.id } })

    return {
      success: true,
      message: 'Database provisioned successfully with proper tenant context',
      details: {
        tenantId: tenant.id,
        databaseName: updatedTenant.databaseInstance.database,
        provisioningResult,
      },
    }
  } catch (error) {
    return {
      success: false,
      message: `Test failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error,
    }
  }
}

async function testErrorHandlingAndRollback(): Promise<TestResult> {
  console.log('\n🧪 Testing error handling and rollback logic...')
  
  try {
    // Create a tenant
    const tenant = await prisma.tenant.create({
      data: {
        name: 'Test Tenant for Error Handling',
        type: 'practice',
        street: '789 Error Street',
        city: 'Error City',
        state: 'ER',
        zipCode: '11111',
        country: 'USA',
        phone: '+1-555-0126',
        email: `test-error-${Date.now()}@example.com`,
        timezone: 'UTC',
        deploymentModel: 'isolated',
        status: 'trial',
        maxUsers: 10,
        currentUserCount: 0,
        storageQuotaMB: 1000,
        apiRateLimit: 1000,
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    // Create tenant metrics record
    await prisma.tenantMetrics.create({
      data: {
        tenantId: tenant.id,
        activeUsers: 0,
        totalUsers: 0,
        storageUsedMB: 0,
        apiCallsToday: 0,
      },
    })

    // Test with invalid connection configuration to trigger error
    const provisioningResponse = await fetch(`http://localhost:3000/api/tenants/${tenant.id}/database/provision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token',
      },
      body: JSON.stringify({
        mode: 'existing',
        connectionConfig: {
          host: 'invalid-host-that-does-not-exist',
          port: 5432,
          username: 'invalid-user',
          password: 'invalid-password',
        },
      }),
    })

    // Should fail with connection error
    if (provisioningResponse.ok) {
      // Clean up
      await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
      await prisma.tenant.delete({ where: { id: tenant.id } })
      
      return {
        success: false,
        message: 'Expected provisioning to fail with invalid connection, but it succeeded',
      }
    }

    const errorData = await provisioningResponse.json()

    // Verify tenant still exists (no rollback of tenant creation)
    const tenantAfterError = await prisma.tenant.findUnique({
      where: { id: tenant.id },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenantAfterError) {
      return {
        success: false,
        message: 'Tenant was incorrectly deleted after database provisioning error',
      }
    }

    if (tenantAfterError.databaseInstance) {
      // Clean up
      await prisma.databaseInstance.delete({ where: { id: tenantAfterError.databaseInstance.id } })
      await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
      await prisma.tenant.delete({ where: { id: tenant.id } })
      
      return {
        success: false,
        message: 'Database instance was created despite connection error',
      }
    }

    // Clean up
    await prisma.tenantMetrics.delete({ where: { tenantId: tenant.id } })
    await prisma.tenant.delete({ where: { id: tenant.id } })

    return {
      success: true,
      message: 'Error handling works correctly - tenant preserved, database not created on failure',
      details: {
        errorResponse: errorData,
        tenantPreserved: true,
      },
    }
  } catch (error) {
    return {
      success: false,
      message: `Test failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error,
    }
  }
}

async function runAllTests() {
  console.log('🚀 Starting Post-Tenant-Creation Database Provisioning Tests')
  console.log('=' .repeat(60))

  const tests = [
    { name: 'Tenant Creation First', fn: testTenantCreationFirst },
    { name: 'Database Provisioning with Tenant Context', fn: testDatabaseProvisioningWithTenantContext },
    { name: 'Error Handling and Rollback', fn: testErrorHandlingAndRollback },
  ]

  const results: Array<{ name: string; result: TestResult }> = []

  for (const test of tests) {
    try {
      const result = await test.fn()
      results.push({ name: test.name, result })
      
      if (result.success) {
        console.log(`✅ ${test.name}: ${result.message}`)
      } else {
        console.log(`❌ ${test.name}: ${result.message}`)
        if (result.details) {
          console.log('   Details:', JSON.stringify(result.details, null, 2))
        }
      }
    } catch (error) {
      console.log(`💥 ${test.name}: Unexpected error - ${error instanceof Error ? error.message : 'Unknown error'}`)
      results.push({
        name: test.name,
        result: {
          success: false,
          message: `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      })
    }
  }

  console.log('\n' + '=' .repeat(60))
  console.log('📊 Test Summary')
  console.log('=' .repeat(60))

  const passed = results.filter(r => r.result.success).length
  const failed = results.filter(r => !r.result.success).length

  console.log(`Total Tests: ${results.length}`)
  console.log(`Passed: ${passed}`)
  console.log(`Failed: ${failed}`)

  if (failed > 0) {
    console.log('\n❌ Failed Tests:')
    results
      .filter(r => !r.result.success)
      .forEach(r => console.log(`  - ${r.name}: ${r.result.message}`))
  }

  console.log(`\n${failed === 0 ? '🎉 All tests passed!' : '⚠️  Some tests failed'}`)
  
  return failed === 0
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests()
    .then(success => {
      process.exit(success ? 0 : 1)
    })
    .catch(error => {
      console.error('💥 Test runner failed:', error)
      process.exit(1)
    })
}

export { runAllTests }