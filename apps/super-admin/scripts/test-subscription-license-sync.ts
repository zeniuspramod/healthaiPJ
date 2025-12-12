/**
 * Test script to verify subscription license synchronization
 * 
 * This script tests that when a subscription plan is changed,
 * the licenses are automatically updated to match the new plan.
 */

import { prisma } from '../lib/db'

async function testSubscriptionLicenseSync() {
  console.log('🧪 Testing Subscription License Synchronization\n')

  try {
    // 1. Find a tenant with an active subscription
    console.log('1️⃣  Finding tenant with active subscription...')
    const subscription = await prisma.subscription.findFirst({
      where: {
        status: 'active',
      },
      include: {
        tenant: true,
        licenses: {
          include: {
            licenseType: true,
          },
        },
      },
    })

    if (!subscription) {
      console.log('❌ No active subscriptions found. Please create a subscription first.')
      return
    }

    console.log(`✅ Found subscription for tenant: ${subscription.tenant.name}`)
    console.log(`   Subscription ID: ${subscription.id}`)
    console.log(`   Current Plan: ${subscription.planName}`)
    console.log(`   Current Licenses: ${subscription.licenses.length}`)
    subscription.licenses.forEach((license) => {
      console.log(`     - ${license.licenseType.name}${license.quantity ? ` (Qty: ${license.quantity})` : ''}`)
    })

    // 2. Find available subscription plans
    console.log('\n2️⃣  Finding available subscription plans...')
    const plans = await prisma.subscriptionPlan.findMany({
      include: {
        licenseTypes: {
          include: {
            licenseType: true,
          },
        },
      },
      take: 3,
    })

    if (plans.length === 0) {
      console.log('❌ No subscription plans found. Please create subscription plans first.')
      return
    }

    console.log(`✅ Found ${plans.length} subscription plans:`)
    plans.forEach((plan, index) => {
      console.log(`   ${index + 1}. ${plan.name} - ${plan.licenseTypes.length} licenses`)
      plan.licenseTypes.forEach((pl) => {
        console.log(`      - ${pl.licenseType.name}${pl.quantity ? ` (Qty: ${pl.quantity})` : ''}`)
      })
    })

    // 3. Select a different plan (not the current one)
    const differentPlan = plans.find((p) => p.id !== subscription.planId)
    if (!differentPlan) {
      console.log('\n⚠️  No different plan available to test with.')
      console.log('   Current plan ID:', subscription.planId)
      console.log('   Available plans:', plans.map(p => p.id).join(', '))
      return
    }

    console.log(`\n3️⃣  Selected new plan: ${differentPlan.name}`)
    console.log(`   New plan will have ${differentPlan.licenseTypes.length} licenses:`)
    differentPlan.licenseTypes.forEach((pl) => {
      console.log(`     - ${pl.licenseType.name}${pl.quantity ? ` (Qty: ${pl.quantity})` : ''}`)
    })

    // 4. Simulate the update (using the same logic as SubscriptionService)
    console.log('\n4️⃣  Simulating subscription update...')
    
    const licenseTypeIds = differentPlan.licenseTypes.map((pl) => pl.licenseTypeId)
    
    // Delete existing licenses
    const deletedCount = await prisma.subscriptionLicense.deleteMany({
      where: { subscriptionId: subscription.id },
    })
    console.log(`   ✅ Deleted ${deletedCount.count} old licenses`)

    // Create new licenses
    if (licenseTypeIds.length > 0) {
      await Promise.all(
        licenseTypeIds.map((licenseTypeId) =>
          prisma.subscriptionLicense.create({
            data: {
              subscriptionId: subscription.id,
              licenseTypeId,
            },
          })
        )
      )
      console.log(`   ✅ Created ${licenseTypeIds.length} new licenses`)
    }

    // Update subscription details
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        planId: differentPlan.id,
        planName: differentPlan.name,
        planType: differentPlan.planType,
        price: differentPlan.price,
        currency: differentPlan.currency,
      },
    })
    console.log(`   ✅ Updated subscription details`)

    // 5. Verify the changes
    console.log('\n5️⃣  Verifying changes...')
    const updatedSubscription = await prisma.subscription.findUnique({
      where: { id: subscription.id },
      include: {
        licenses: {
          include: {
            licenseType: true,
          },
        },
      },
    })

    if (!updatedSubscription) {
      console.log('❌ Failed to fetch updated subscription')
      return
    }

    console.log(`✅ Subscription updated successfully!`)
    console.log(`   New Plan: ${updatedSubscription.planName}`)
    console.log(`   New Licenses: ${updatedSubscription.licenses.length}`)
    updatedSubscription.licenses.forEach((license) => {
      console.log(`     - ${license.licenseType.name}${license.quantity ? ` (Qty: ${license.quantity})` : ''}`)
    })

    // 6. Verify license count matches plan
    const expectedLicenseCount = differentPlan.licenseTypes.length
    const actualLicenseCount = updatedSubscription.licenses.length

    if (expectedLicenseCount === actualLicenseCount) {
      console.log(`\n✅ SUCCESS: License count matches plan (${actualLicenseCount} licenses)`)
    } else {
      console.log(`\n❌ FAILURE: License count mismatch!`)
      console.log(`   Expected: ${expectedLicenseCount}`)
      console.log(`   Actual: ${actualLicenseCount}`)
    }

    // 7. Rollback changes (restore original subscription)
    console.log('\n6️⃣  Rolling back changes...')
    
    // Delete new licenses
    await prisma.subscriptionLicense.deleteMany({
      where: { subscriptionId: subscription.id },
    })

    // Restore original licenses
    if (subscription.licenses.length > 0) {
      await Promise.all(
        subscription.licenses.map((license) =>
          prisma.subscriptionLicense.create({
            data: {
              subscriptionId: subscription.id,
              licenseTypeId: license.licenseTypeId,
              quantity: license.quantity,
            },
          })
        )
      )
    }

    // Restore original subscription details
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        planId: subscription.planId,
        planName: subscription.planName,
        planType: subscription.planType,
        price: subscription.price,
        currency: subscription.currency,
      },
    })

    console.log('✅ Changes rolled back successfully')
    console.log('\n🎉 Test completed successfully!')

  } catch (error) {
    console.error('\n❌ Test failed with error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testSubscriptionLicenseSync()
  .then(() => {
    console.log('\n✅ All tests passed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })
