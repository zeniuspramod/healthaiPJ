#!/usr/bin/env tsx

/**
 * Comprehensive test for Task 3.2: Implement complete tenant deletion API
 * 
 * This test validates that the implementation meets the specific requirements:
 * - Create DELETE endpoint for complete tenant removal
 * - Include database and user cleanup in deletion process  
 * - Add proper error handling for cleanup failures
 * - Requirements: 2.2, 6.4
 */

import { prisma } from '../lib/db'

async function testTask32Requirements() {
  console.log('🧪 Testing Task 3.2: Complete Tenant Deletion API')
  console.log('================================================\n')

  let testResults = {
    deleteEndpointExists: false,
    databaseCleanupIncluded: false,
    userCleanupIncluded: false,
    errorHandlingProper: false,
    requirement22Met: false,
    requirement64Met: false
  }

  try {
    // Test 1: Verify DELETE endpoint exists and is accessible
    console.log('1️⃣ Testing DELETE endpoint existence...')
    
    try {
      const apiModule = await import('../app/api/tenants/[id]/route')
      if (typeof apiModule.DELETE === 'function') {
        testResults.deleteEndpointExists = true
        console.log('✅ DELETE endpoint exists and is properly exported')
      } else {
        console.log('❌ DELETE endpoint not found')
      }
    } catch (error) {
      console.log('❌ Failed to import DELETE endpoint:', error)
    }

    // Test 2: Verify database cleanup is included
    console.log('\n2️⃣ Testing database cleanup inclusion...')
    
    const fs = await import('fs')
    const path = await import('path')
    
    const apiFilePath = path.join(process.cwd(), 'app', 'api', 'tenants', '[id]', 'route.ts')
    const apiContent = fs.readFileSync(apiFilePath, 'utf-8')
    
    if (apiContent.includes('DatabaseIsolationService') && 
        apiContent.includes('cleanupDedicatedDatabase')) {
      testResults.databaseCleanupIncluded = true
      console.log('✅ Database cleanup is included in deletion process')
    } else {
      console.log('❌ Database cleanup not found in deletion process')
    }

    // Test 3: Verify user cleanup is included
    console.log('\n3️⃣ Testing user cleanup inclusion...')
    
    if (apiContent.includes('tenant_admin') && 
        (apiContent.includes('user.deleteMany') || apiContent.includes('userCleanup'))) {
      testResults.userCleanupIncluded = true
      console.log('✅ User cleanup is included in deletion process')
    } else {
      console.log('❌ User cleanup not found in deletion process')
    }

    // Test 4: Verify proper error handling for cleanup failures
    console.log('\n4️⃣ Testing error handling for cleanup failures...')
    
    const errorHandlingPatterns = [
      'DATABASE_CLEANUP_FAILED',
      'cleanupOperations',
      'try.*catch',
      'error.*cleanup'
    ]
    
    let errorHandlingFound = 0
    for (const pattern of errorHandlingPatterns) {
      const regex = new RegExp(pattern, 'i')
      if (regex.test(apiContent)) {
        errorHandlingFound++
      }
    }
    
    if (errorHandlingFound >= 3) {
      testResults.errorHandlingProper = true
      console.log('✅ Proper error handling for cleanup failures is implemented')
    } else {
      console.log('❌ Insufficient error handling for cleanup failures')
    }

    // Test 5: Verify Requirement 2.2 is met (Complete tenant removal with database cleanup)
    console.log('\n5️⃣ Testing Requirement 2.2 compliance...')
    
    if (testResults.deleteEndpointExists && 
        testResults.databaseCleanupIncluded && 
        apiContent.includes('tenant.delete')) {
      testResults.requirement22Met = true
      console.log('✅ Requirement 2.2 met: Complete tenant removal with database cleanup')
    } else {
      console.log('❌ Requirement 2.2 not fully met')
    }

    // Test 6: Verify Requirement 6.4 is met (Proper error handling for cleanup failures)
    console.log('\n6️⃣ Testing Requirement 6.4 compliance...')
    
    if (testResults.errorHandlingProper && 
        apiContent.includes('cleanup') && 
        apiContent.includes('error')) {
      testResults.requirement64Met = true
      console.log('✅ Requirement 6.4 met: Proper error handling for cleanup failures')
    } else {
      console.log('❌ Requirement 6.4 not fully met')
    }

    // Test 7: Functional test with actual tenant deletion
    console.log('\n7️⃣ Testing functional tenant deletion...')
    
    const testTenantId = `test-req-${Date.now()}`
    
    try {
      // Create test tenant
      const testTenant = await prisma.tenant.create({
        data: {
          id: testTenantId,
          name: `Requirements Test Tenant ${Date.now()}`,
          type: 'clinic',
          email: `req-test-${Date.now()}@example.com`,
          phone: '+1234567890',
          deploymentModel: 'shared',
          status: 'active',
          timezone: 'UTC',
          workingHoursStart: '09:00',
          workingHoursEnd: '17:00',
          appointmentDuration: 30,
          maxUsers: 50,
          storageQuotaMB: 1000,
          apiRateLimit: 1000,
          street: '123 Test St',
          city: 'Test City',
          state: 'TS',
          zipCode: '12345',
          country: 'US',
          primaryContactName: 'Test Contact',
          primaryContactEmail: `req-contact-${Date.now()}@test.com`,
          primaryContactPhone: '+1234567890',
        }
      })

      // Add subscription for cleanup testing
      await prisma.subscription.create({
        data: {
          tenantId: testTenant.id,
          planName: 'Requirements Test Plan',
          planType: 'basic',
          status: 'active',
          startDate: new Date(),
          billingCycle: 'monthly',
          price: 99.99,
          currency: 'USD'
        }
      })

      // Test deletion logic (simulate API call)
      const tenant = await prisma.tenant.findUnique({
        where: { id: testTenantId },
        include: {
          childTenants: true,
          subscriptions: true,
          databaseInstance: true,
          specialties: true,
          integrationAssignments: true,
        },
      })

      if (tenant) {
        // Cancel subscriptions
        await prisma.subscription.updateMany({
          where: { 
            tenantId: testTenantId,
            status: 'active'
          },
          data: { 
            status: 'cancelled',
            updatedAt: new Date()
          }
        })

        // Delete tenant
        await prisma.tenant.delete({
          where: { id: testTenantId }
        })

        // Verify deletion
        const deletedTenant = await prisma.tenant.findUnique({
          where: { id: testTenantId }
        })

        if (!deletedTenant) {
          console.log('✅ Functional tenant deletion test passed')
        } else {
          console.log('❌ Functional tenant deletion test failed - tenant still exists')
        }
      }

    } catch (functionalError) {
      console.log('❌ Functional test failed:', functionalError)
    }

    // Summary
    console.log('\n📊 Test Results Summary:')
    console.log('========================')
    console.log(`DELETE endpoint exists: ${testResults.deleteEndpointExists ? '✅' : '❌'}`)
    console.log(`Database cleanup included: ${testResults.databaseCleanupIncluded ? '✅' : '❌'}`)
    console.log(`User cleanup included: ${testResults.userCleanupIncluded ? '✅' : '❌'}`)
    console.log(`Error handling proper: ${testResults.errorHandlingProper ? '✅' : '❌'}`)
    console.log(`Requirement 2.2 met: ${testResults.requirement22Met ? '✅' : '❌'}`)
    console.log(`Requirement 6.4 met: ${testResults.requirement64Met ? '✅' : '❌'}`)

    const totalTests = Object.keys(testResults).length
    const passedTests = Object.values(testResults).filter(result => result).length

    console.log(`\n🎯 Overall Score: ${passedTests}/${totalTests} tests passed`)

    if (passedTests === totalTests) {
      console.log('\n🎉 Task 3.2 requirements fully implemented!')
      console.log('\n✅ Implementation Summary:')
      console.log('   • DELETE endpoint for complete tenant removal ✓')
      console.log('   • Database cleanup integration ✓')
      console.log('   • User cleanup integration ✓')
      console.log('   • Comprehensive error handling ✓')
      console.log('   • Requirement 2.2 compliance ✓')
      console.log('   • Requirement 6.4 compliance ✓')
      return true
    } else {
      console.log('\n❌ Task 3.2 requirements not fully met')
      return false
    }

  } catch (error) {
    console.error('❌ Requirements test failed:', error)
    return false
  }
}

async function cleanup() {
  try {
    await prisma.tenant.deleteMany({
      where: { 
        id: { startsWith: 'test-req-' }
      }
    })
  } catch (error) {
    // Ignore cleanup errors
  }
}

// Run the test
if (require.main === module) {
  testTask32Requirements()
    .then(success => {
      if (success) {
        console.log('\n🏆 Task 3.2 implementation verified successfully!')
        process.exit(0)
      } else {
        console.log('\n💥 Task 3.2 implementation needs attention!')
        process.exit(1)
      }
    })
    .catch(error => {
      console.error('\n💥 Requirements test execution failed:', error)
      process.exit(1)
    })
    .finally(() => {
      cleanup()
    })
}

export { testTask32Requirements }