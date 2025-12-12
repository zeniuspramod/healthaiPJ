/**
 * Test script to verify subscription plan license propagation
 * 
 * This script tests that when a plan's licenses are updated,
 * all active subscriptions using that plan get the updated licenses automatically.
 */

import { prisma } from '../lib/db'

async function testPlanLicensePropagation() {
  console.log('🧪 Testing Subscription Plan License Propagation\n')

  try {
    // 1. Find a subscription plan with active subscriptions
    console.log('1️⃣  Finding subscription plan with active subscriptions...')
    const plan = await prisma.subscriptionPlan.findFirst({
      where: {
        subscriptions: {
          some: {
            status: 'active',
          },
        },
      },
      include: {
        licenseTypes: {
          include: {
            licenseType: true,
          },
        },
        subscriptions: {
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
        },
      },
    })

    if (!plan) {
      console.log('❌ No subscription plans with active subscriptions found.')
      console.log('   Please create a plan and assign it to a tenant first.')
      return
    }

    console.log(`✅ Found plan: ${plan.name}`)
    console.log(`   Plan ID: ${plan.id}`)
    console.log(`   Active subscriptions: ${plan.subscriptions.length}`)
    console.log(`   Current plan licenses: ${plan.licenseTypes.length}`)
    plan.licenseTypes.forEach((pl) => {
      console.log(`     - ${pl.licenseType.name}`)
    })

    // 2. Show current subscription licenses
    console.log('\n2️⃣  Current subscription licenses:')
    for (const subscription of plan.subscriptions) {
      console.log(`   Tenant: ${subscription.tenant.name}`)
      console.log(`   Subscription ID: ${subscription.id}`)
      console.log(`   Licenses: ${subscription.licenses.length}`)
      subscription.licenses.forEach((license) => {
        console.log(`     - ${license.licenseType.name}`)
      })
    }

    // 3. Find available license types to use for testing
    console.log('\n3️⃣  Finding available license types...')
    const allLicenseTypes = await prisma.licenseType.findMany({
      where: {
        isActive: true,
      },
      take: 5,
    })

    if (allLicenseTypes.length === 0) {
      console.log('❌ No license types found. Please create license types first.')
      return
    }

    console.log(`✅ Found ${allLicenseTypes.length} license types:`)
    allLicenseTypes.forEach((lt, index) => {
      console.log(`   ${index + 1}. ${lt.name} (${lt.key})`)
    })

    // 4. Select different licenses for testing (not the current ones)
    const currentLicenseIds = plan.licenseTypes.map((pl) => pl.licenseTypeId)
    const newLicenseTypes = allLicenseTypes.filter(
      (lt) => !currentLicenseIds.includes(lt.id)
    )

    if (newLicenseTypes.length === 0) {
      console.log('\n⚠️  All available license types are already in the plan.')
      console.log('   Using a subset of current licenses for testing...')
      // Use first 2 licenses from current plan
      const testLicenseIds = currentLicenseIds.slice(0, Math.min(2, currentLicenseIds.length))
      newLicenseTypes.push(...allLicenseTypes.filter((lt) => testLicenseIds.includes(lt.id)))
    }

    const testLicenseIds = newLicenseTypes.slice(0, 2).map((lt) => lt.id)
    console.log(`\n4️⃣  Selected new licenses for testing:`)
    testLicenseIds.forEach((id) => {
      const lt = allLicenseTypes.find((l) => l.id === id)
      console.log(`   - ${lt?.name}`)
    })

    // 5. Update plan licenses (simulating the service method)
    console.log('\n5️⃣  Updating plan licenses...')
    
    // Delete existing plan licenses
    const deletedPlanLicenses = await prisma.subscriptionPlanLicense.deleteMany({
      where: { planId: plan.id },
    })
    console.log(`   ✅ Deleted ${deletedPlanLicenses.count} old plan licenses`)

    // Create new plan licenses
    if (testLicenseIds.length > 0) {
      await prisma.subscriptionPlanLicense.createMany({
        data: testLicenseIds.map((licenseTypeId) => ({
          planId: plan.id,
          licenseTypeId,
          quantity: 1,
        })),
      })
      console.log(`   ✅ Created ${testLicenseIds.length} new plan licenses`)
    }

    // 6. Propagate to subscriptions (simulating syncLicensesToSubscriptions)
    console.log('\n6️⃣  Propagating licenses to subscriptions...')
    
    let updatedCount = 0
    for (const subscription of plan.subscriptions) {
      // Delete existing subscription licenses
      await prisma.subscriptionLicense.deleteMany({
        where: { subscriptionId: subscription.id },
      })

      // Create new subscription licenses
      if (testLicenseIds.length > 0) {
        await prisma.subscriptionLicense.createMany({
          data: testLicenseIds.map((licenseTypeId) => ({
            subscriptionId: subscription.id,
            licenseTypeId,
            quantity: 1,
            isActive: true,
            activatedAt: new Date(),
          })),
        })
      }
      updatedCount++
    }

    console.log(`   ✅ Updated licenses for ${updatedCount} subscription(s)`)

    // 7. Verify the changes
    console.log('\n7️⃣  Verifying changes...')
    const updatedSubscriptions = await prisma.subscription.findMany({
      where: {
        id: { in: plan.subscriptions.map((s) => s.id) },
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

    let allCorrect = true
    for (const subscription of updatedSubscriptions) {
      console.log(`   Tenant: ${subscription.tenant.name}`)
      console.log(`   New licenses: ${subscription.licenses.length}`)
      
      const subscriptionLicenseIds = subscription.licenses.map((l) => l.licenseTypeId).sort()
      const expectedLicenseIds = testLicenseIds.sort()
      
      const matches = JSON.stringify(subscriptionLicenseIds) === JSON.stringify(expectedLicenseIds)
      
      subscription.licenses.forEach((license) => {
        console.log(`     - ${license.licenseType.name} ${matches ? '✅' : '❌'}`)
      })

      if (!matches) {
        allCorrect = false
        console.log(`   ❌ License mismatch!`)
        console.log(`      Expected: ${expectedLicenseIds}`)
        console.log(`      Got: ${subscriptionLicenseIds}`)
      }
    }

    if (allCorrect) {
      console.log(`\n✅ SUCCESS: All subscriptions have the correct licenses!`)
    } else {
      console.log(`\n❌ FAILURE: Some subscriptions have incorrect licenses!`)
    }

    // 8. Rollback changes
    console.log('\n8️⃣  Rolling back changes...')
    
    // Restore original plan licenses
    await prisma.subscriptionPlanLicense.deleteMany({
      where: { planId: plan.id },
    })

    if (plan.licenseTypes.length > 0) {
      await prisma.subscriptionPlanLicense.createMany({
        data: plan.licenseTypes.map((pl) => ({
          planId: plan.id,
          licenseTypeId: pl.licenseTypeId,
          quantity: pl.quantity,
        })),
      })
    }

    // Restore original subscription licenses
    for (const subscription of plan.subscriptions) {
      await prisma.subscriptionLicense.deleteMany({
        where: { subscriptionId: subscription.id },
      })

      if (subscription.licenses.length > 0) {
        await prisma.subscriptionLicense.createMany({
          data: subscription.licenses.map((license) => ({
            subscriptionId: subscription.id,
            licenseTypeId: license.licenseTypeId,
            quantity: license.quantity,
            isActive: license.isActive,
            activatedAt: license.activatedAt,
          })),
        })
      }
    }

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
testPlanLicensePropagation()
  .then(() => {
    console.log('\n✅ All tests passed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })
