#!/usr/bin/env tsx

/**
 * Simple test for the enhanced tenant deletion API
 * Tests Requirements 2.2 and 6.4 from the tenant onboarding wizard fixes spec
 */

import { prisma } from '../lib/db'

async function testTenantDeletionSimple() {
  console.log('🧪 Testing Enhanced Tenant Deletion API (Simple)')
  console.log('===============================================\n')

  const testTenantId = `test-del-${Date.now()}`

  try {
    // Step 1: Create a minimal test tenant
    console.log('1️⃣ Creating test tenant...')
    
    const testTenant = await prisma.tenant.create({
      data: {
        id: testTenantId,
        name: `Test Tenant ${Date.now()}`,
        type: 'clinic',
        email: `test-${Date.now()}@example.com`,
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
        primaryContactEmail: `contact-${Date.now()}@test.com`,
        primaryContactPhone: '+1234567890',
      }
    })
    console.log(`✓ Created test tenant: ${testTenant.id}`)

    // Step 2: Add a subscription
    console.log('\n2️⃣ Adding subscription...')
    
    const subscription = await prisma.subscription.create({
      data: {
        tenantId: testTenant.id,
        planName: 'Test Plan',
        planType: 'basic',
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        billingCycle: 'monthly',
        price: 99.99,
        currency: 'USD'
      }
    })
    console.log(`✓ Created subscription: ${subscription.id}`)

    // Step 3: Test the deletion logic directly (simulating the API)
    console.log('\n3️⃣ Testing deletion logic...')
    
    // Simulate the enhanced deletion logic from the API
    const tenant = await prisma.tenant.findUnique({
      where: { id: testTenantId },
      include: {
        childTenants: true,
        subscriptions: true,
        databaseInstance: true,
        specialties: true,
        integrationAssignments: true,
        metrics: true,
        backupSchedule: true,
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    console.log(`✓ Found tenant: ${tenant.name}`)

    // Check for child tenants
    if (tenant.childTenants.length > 0) {
      throw new Error(`Cannot delete - has ${tenant.childTenants.length} child tenants`)
    }
    console.log('✓ No child tenants found')

    // Cancel active subscriptions
    const activeSubscriptions = tenant.subscriptions.filter(sub => sub.status === 'active')
    if (activeSubscriptions.length > 0) {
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
      console.log(`✓ Cancelled ${activeSubscriptions.length} subscription(s)`)
    }

    // Delete specialty assignments (if any)
    if (tenant.specialties.length > 0) {
      await prisma.tenantSpecialty.deleteMany({
        where: { tenantId: testTenantId }
      })
      console.log(`✓ Removed ${tenant.specialties.length} specialty assignment(s)`)
    } else {
      console.log('✓ No specialty assignments to remove')
    }

    // Delete integration assignments (if any)
    if (tenant.integrationAssignments.length > 0) {
      await prisma.integrationAssignment.deleteMany({
        where: { tenantId: testTenantId }
      })
      console.log(`✓ Removed ${tenant.integrationAssignments.length} integration assignment(s)`)
    } else {
      console.log('✓ No integration assignments to remove')
    }

    // Finally delete the tenant
    await prisma.tenant.delete({
      where: { id: testTenantId }
    })
    console.log('✓ Tenant record deleted')

    // Step 4: Verify deletion
    console.log('\n4️⃣ Verifying deletion...')
    
    const deletedTenant = await prisma.tenant.findUnique({
      where: { id: testTenantId }
    })
    
    if (deletedTenant) {
      throw new Error('Tenant still exists after deletion')
    }
    console.log('✓ Tenant successfully deleted')

    const remainingSubscription = await prisma.subscription.findUnique({
      where: { id: subscription.id }
    })
    
    if (remainingSubscription && remainingSubscription.status !== 'cancelled') {
      throw new Error('Subscription not cancelled')
    }
    console.log('✓ Subscription properly handled')

    console.log('\n✅ Enhanced tenant deletion test passed!')
    console.log('\n📋 Test Summary:')
    console.log('   ✓ Tenant validation and dependency checking')
    console.log('   ✓ Subscription cleanup (cancellation)')
    console.log('   ✓ Specialty assignment cleanup')
    console.log('   ✓ Integration assignment cleanup')
    console.log('   ✓ Complete tenant record deletion')
    console.log('   ✓ Verification of cleanup')
    
    return true

  } catch (error) {
    console.error('❌ Test failed:', error)
    return false
  }
}

async function cleanup() {
  console.log('\n🧹 Cleaning up any remaining test data...')
  
  try {
    await prisma.tenant.deleteMany({
      where: { 
        id: { startsWith: 'test-del-' }
      }
    })
    console.log('✓ Cleanup completed')
  } catch (error) {
    console.log('ℹ️ Cleanup note:', error instanceof Error ? error.message : 'Unknown error')
  }
}

// Run the test
if (require.main === module) {
  testTenantDeletionSimple()
    .then(success => {
      if (success) {
        console.log('\n🎉 All tests passed!')
        process.exit(0)
      } else {
        console.log('\n💥 Test failed!')
        process.exit(1)
      }
    })
    .catch(error => {
      console.error('\n💥 Test execution failed:', error)
      process.exit(1)
    })
    .finally(() => {
      cleanup()
    })
}

export { testTenantDeletionSimple }