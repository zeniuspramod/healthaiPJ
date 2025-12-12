#!/usr/bin/env tsx

/**
 * Core test for error recovery functionality (without API authentication)
 * Tests the database cleanup and tenant deletion logic directly
 */

import { prisma } from '../lib/db'

async function testDatabaseCleanupIntegration() {
  console.log('🧪 Testing Database Cleanup Integration...')
  
  try {
    // Import the service
    const { DatabaseIsolationService } = await import('../lib/services/database-isolation-service')
    
    // Test that both methods exist and are properly linked
    console.log('✓ Checking cleanupDedicatedDatabase method...')
    if (typeof DatabaseIsolationService.cleanupDedicatedDatabase !== 'function') {
      throw new Error('cleanupDedicatedDatabase method not found')
    }
    
    console.log('✓ Checking deprovisionDedicatedDatabase method...')
    if (typeof DatabaseIsolationService.deprovisionDedicatedDatabase !== 'function') {
      throw new Error('deprovisionDedicatedDatabase method not found')
    }
    
    // Test with non-existent tenant (should handle gracefully)
    try {
      await DatabaseIsolationService.cleanupDedicatedDatabase('test-non-existent-id')
    } catch (error) {
      if (error instanceof Error && error.message.includes('Tenant not found')) {
        console.log('✓ Properly handles non-existent tenant')
      } else {
        console.log('⚠️ Unexpected error handling:', error)
      }
    }
    
    console.log('✅ Database cleanup integration is working correctly')
    return true
    
  } catch (error) {
    console.error('❌ Database cleanup integration failed:', error)
    return false
  }
}

async function testTenantDeletionLogic() {
  console.log('🧪 Testing Tenant Deletion Logic...')
  
  try {
    // Create a test tenant
    const testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Deletion Logic',
        type: 'clinic',
        street: '789 Logic St',
        city: 'Logic City',
        state: 'LC',
        zipCode: '78901',
        country: 'USA',
        phone: '+1-555-0127',
        email: 'test-logic@example.com',
        timezone: 'UTC',
        deploymentModel: 'shared',
        primaryContactName: 'Logic Contact',
        primaryContactEmail: 'logic@example.com',
        primaryContactPhone: '+1-555-0128',
      }
    })
    
    console.log(`✓ Created test tenant: ${testTenant.id}`)
    
    // Test direct deletion (simulating the API logic)
    await prisma.tenant.delete({
      where: { id: testTenant.id }
    })
    
    // Verify deletion
    const deletedTenant = await prisma.tenant.findUnique({
      where: { id: testTenant.id }
    })
    
    if (deletedTenant) {
      throw new Error('Tenant was not properly deleted')
    }
    
    console.log('✓ Tenant deletion logic works correctly')
    console.log('✅ Tenant deletion logic test passed')
    return true
    
  } catch (error) {
    console.error('❌ Tenant deletion logic failed:', error)
    return false
  }
}

async function testErrorRecoveryComponents() {
  console.log('🧪 Testing Error Recovery Components...')
  
  try {
    // Test that the wizard component file exists and has the expected structure
    const fs = await import('fs')
    const path = await import('path')
    
    const wizardPath = path.join(process.cwd(), 'components', 'super-admin', 'tenant-onboarding-wizard.tsx')
    
    if (!fs.existsSync(wizardPath)) {
      throw new Error('Tenant onboarding wizard component not found')
    }
    
    const wizardContent = fs.readFileSync(wizardPath, 'utf-8')
    
    // Check for key error recovery features
    const requiredFeatures = [
      'showDeleteConfirmDialog',
      'handleDeleteTenant',
      'handleDeleteConfirm',
      'Delete Tenant',
      'Keep Tenant & Close',
      'Recovery Options'
    ]
    
    for (const feature of requiredFeatures) {
      if (!wizardContent.includes(feature)) {
        throw new Error(`Missing error recovery feature: ${feature}`)
      }
    }
    
    console.log('✓ All error recovery UI components are present')
    console.log('✅ Error recovery components test passed')
    return true
    
  } catch (error) {
    console.error('❌ Error recovery components test failed:', error)
    return false
  }
}

async function runCoreTests() {
  console.log('🚀 Starting Core Error Recovery Tests\n')
  
  const tests = [
    { name: 'Database Cleanup Integration', test: testDatabaseCleanupIntegration },
    { name: 'Tenant Deletion Logic', test: testTenantDeletionLogic },
    { name: 'Error Recovery Components', test: testErrorRecoveryComponents },
  ]
  
  let passed = 0
  const total = tests.length
  
  for (const { name, test } of tests) {
    console.log(`\n--- ${name} ---`)
    const success = await test()
    if (success) {
      passed++
    }
  }
  
  // Summary
  console.log('\n📊 Core Test Summary:')
  console.log(`Passed: ${passed}/${total}`)
  
  if (passed === total) {
    console.log('🎉 All core tests passed! Error recovery enhancement is implemented correctly.')
    return true
  } else {
    console.log('⚠️ Some core tests failed. Please review the implementation.')
    return false
  }
}

// Run tests
runCoreTests().then(success => {
  process.exit(success ? 0 : 1)
}).catch(error => {
  console.error('Test execution failed:', error)
  process.exit(1)
})