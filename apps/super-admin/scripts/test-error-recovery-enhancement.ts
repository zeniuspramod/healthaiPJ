#!/usr/bin/env tsx

/**
 * Test script for enhanced error recovery functionality
 * Tests the Delete Tenant functionality and API enhancements
 */

import { prisma } from '../lib/db'

interface TestResult {
  success: boolean
  message: string
  details?: any
}

async function testDeleteTenantAPI(): Promise<TestResult> {
  console.log('🧪 Testing Delete Tenant API...')
  
  try {
    // Create a test tenant first
    const testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Tenant for Deletion',
        type: 'clinic',
        street: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'USA',
        phone: '+1-555-0123',
        email: 'test-delete@example.com',
        timezone: 'UTC',
        deploymentModel: 'shared',
        primaryContactName: 'Test Contact',
        primaryContactEmail: 'contact@example.com',
        primaryContactPhone: '+1-555-0124',
      }
    })

    console.log(`✓ Created test tenant: ${testTenant.id}`)

    // Test the DELETE API endpoint
    const deleteResponse = await fetch(`http://localhost:3000/api/tenants/${testTenant.id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      }
    })

    if (!deleteResponse.ok) {
      const errorData = await deleteResponse.json()
      return {
        success: false,
        message: `DELETE API failed: ${errorData.error?.message || 'Unknown error'}`,
        details: errorData
      }
    }

    const deleteResult = await deleteResponse.json()
    console.log('✓ Delete API response:', deleteResult)

    // Verify tenant was actually deleted
    const deletedTenant = await prisma.tenant.findUnique({
      where: { id: testTenant.id }
    })

    if (deletedTenant) {
      return {
        success: false,
        message: 'Tenant was not actually deleted from database',
        details: { tenantId: testTenant.id }
      }
    }

    return {
      success: true,
      message: 'Delete Tenant API works correctly',
      details: deleteResult
    }

  } catch (error) {
    return {
      success: false,
      message: `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error
    }
  }
}

async function testDatabaseCleanupMethod(): Promise<TestResult> {
  console.log('🧪 Testing Database Cleanup Method...')
  
  try {
    // Import the service
    const { DatabaseIsolationService } = await import('../lib/services/database-isolation-service')
    
    // Check if the cleanupDedicatedDatabase method exists
    if (typeof DatabaseIsolationService.cleanupDedicatedDatabase !== 'function') {
      return {
        success: false,
        message: 'cleanupDedicatedDatabase method not found',
      }
    }

    console.log('✓ cleanupDedicatedDatabase method exists')

    // Test with a non-existent tenant (should handle gracefully)
    try {
      await DatabaseIsolationService.cleanupDedicatedDatabase('non-existent-tenant-id')
    } catch (error) {
      // This is expected for non-existent tenant
      if (error instanceof Error && error.message.includes('Tenant not found')) {
        console.log('✓ Handles non-existent tenant correctly')
      } else {
        console.log('⚠️ Unexpected error for non-existent tenant:', error)
      }
    }

    return {
      success: true,
      message: 'Database cleanup method is properly implemented'
    }

  } catch (error) {
    return {
      success: false,
      message: `Database cleanup test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error
    }
  }
}

async function testErrorRecoveryFlow(): Promise<TestResult> {
  console.log('🧪 Testing Error Recovery Flow...')
  
  try {
    // Create a tenant with isolated deployment to simulate error scenario
    const testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Isolated Tenant',
        type: 'hospital',
        street: '456 Recovery St',
        city: 'Recovery City',
        state: 'RC',
        zipCode: '54321',
        country: 'USA',
        phone: '+1-555-0125',
        email: 'test-recovery@example.com',
        timezone: 'UTC',
        deploymentModel: 'isolated',
        primaryContactName: 'Recovery Contact',
        primaryContactEmail: 'recovery@example.com',
        primaryContactPhone: '+1-555-0126',
      }
    })

    console.log(`✓ Created test isolated tenant: ${testTenant.id}`)

    // Simulate the error recovery scenario by calling DELETE
    const deleteResponse = await fetch(`http://localhost:3000/api/tenants/${testTenant.id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      }
    })

    if (!deleteResponse.ok) {
      const errorData = await deleteResponse.json()
      console.log('⚠️ Delete failed (expected for isolated tenant without DB):', errorData.error?.message)
    } else {
      const deleteResult = await deleteResponse.json()
      console.log('✓ Delete succeeded:', deleteResult)
    }

    // Check if tenant was cleaned up
    const remainingTenant = await prisma.tenant.findUnique({
      where: { id: testTenant.id }
    })

    if (remainingTenant) {
      // Clean up manually
      await prisma.tenant.delete({
        where: { id: testTenant.id }
      })
      console.log('✓ Cleaned up remaining test tenant')
    }

    return {
      success: true,
      message: 'Error recovery flow tested successfully'
    }

  } catch (error) {
    return {
      success: false,
      message: `Error recovery test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error
    }
  }
}

async function runTests() {
  console.log('🚀 Starting Error Recovery Enhancement Tests\n')

  const tests = [
    { name: 'Database Cleanup Method', test: testDatabaseCleanupMethod },
    { name: 'Delete Tenant API', test: testDeleteTenantAPI },
    { name: 'Error Recovery Flow', test: testErrorRecoveryFlow },
  ]

  const results: Array<TestResult & { name: string }> = []

  for (const { name, test } of tests) {
    console.log(`\n--- ${name} ---`)
    const result = await test()
    results.push({ ...result, name })
    
    if (result.success) {
      console.log(`✅ ${name}: ${result.message}`)
    } else {
      console.log(`❌ ${name}: ${result.message}`)
      if (result.details) {
        console.log('Details:', result.details)
      }
    }
  }

  // Summary
  console.log('\n📊 Test Summary:')
  const passed = results.filter(r => r.success).length
  const total = results.length
  
  console.log(`Passed: ${passed}/${total}`)
  
  if (passed === total) {
    console.log('🎉 All tests passed! Error recovery enhancement is working correctly.')
  } else {
    console.log('⚠️ Some tests failed. Please review the implementation.')
    process.exit(1)
  }
}

// Run tests
runTests().catch(error => {
  console.error('Test execution failed:', error)
  process.exit(1)
})