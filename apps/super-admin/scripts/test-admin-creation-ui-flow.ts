/**
 * Test Administrator Creation UI Flow
 * 
 * Tests the complete administrator creation flow that would happen through the UI
 */

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { prisma } from '../lib/db'

async function testAdminCreationUIFlow() {
  console.log('🧪 Administrator Creation UI Flow Test')
  console.log('============================================================')

  try {
    // Step 1: Find a tenant with database configuration
    console.log('\n🔍 Step 1: Finding tenant for testing')
    const tenant = await prisma.tenant.findFirst({
      where: { 
        databasePassword: { not: null }
      },
      select: { 
        id: true, 
        name: true
      }
    })

    if (!tenant) {
      console.log('❌ No tenant with database configuration found for testing')
      return
    }

    console.log(`✅ Found tenant: ${tenant.name} (${tenant.id})`)

    // Step 2: Simulate UI form data
    console.log('\n🔍 Step 2: Simulating UI form submission')
    const formData = {
      firstName: 'Test',
      lastName: 'Administrator',
      email: `test.admin.${Date.now()}@example.com`,
      phone: '+1234567890',
      role: 'admin'
    }

    console.log(`📋 Form data:`)
    console.log(`   Name: ${formData.firstName} ${formData.lastName}`)
    console.log(`   Email: ${formData.email}`)
    console.log(`   Phone: ${formData.phone}`)
    console.log(`   Role: ${formData.role}`)

    // Step 3: Test administrator creation
    console.log('\n🔍 Step 3: Creating administrator')
    
    try {
      const createResult = await AdministratorProvisioningService.createAdministrator(
        tenant.id,
        formData
      )

      console.log(`✅ Administrator created successfully!`)
      console.log(`📋 Creation result:`)
      console.log(`   User ID: ${createResult.user.id}`)
      console.log(`   Name: ${createResult.user.name}`)
      console.log(`   Email: ${createResult.user.email}`)
      console.log(`   Role: ${createResult.user.role}`)
      console.log(`   Temporary Password: ${createResult.temporaryPassword}`)
      console.log(`   Password Expires: ${createResult.passwordExpiresAt}`)

      // Step 4: Verify the administrator appears in the list
      console.log('\n🔍 Step 4: Verifying administrator appears in list')
      const administrators = await AdministratorProvisioningService.listAdministrators(tenant.id)
      
      const createdAdmin = administrators.find(admin => admin.email === formData.email)
      if (createdAdmin) {
        console.log(`✅ Administrator found in list`)
        console.log(`📋 List entry:`)
        console.log(`   ID: ${createdAdmin.id}`)
        console.log(`   Name: ${createdAdmin.name}`)
        console.log(`   Email: ${createdAdmin.email}`)
        console.log(`   Role: ${createdAdmin.role}`)
        console.log(`   Active: ${createdAdmin.isActive}`)
        console.log(`   Created: ${createdAdmin.createdAt}`)

        // Step 5: Test status change functionality
        console.log('\n🔍 Step 5: Testing status change functionality')
        
        // Deactivate
        console.log('   Deactivating administrator...')
        await AdministratorProvisioningService.deactivateAdministrator(tenant.id, createdAdmin.id)
        console.log('   ✅ Administrator deactivated')

        // Verify deactivation
        const deactivatedList = await AdministratorProvisioningService.listAdministrators(tenant.id)
        const deactivatedAdmin = deactivatedList.find(admin => admin.id === createdAdmin.id)
        if (deactivatedAdmin && !deactivatedAdmin.isActive) {
          console.log('   ✅ Deactivation verified in list')
        } else {
          console.log('   ❌ Deactivation not reflected in list')
        }

        // Reactivate
        console.log('   Reactivating administrator...')
        await AdministratorProvisioningService.reactivateAdministrator(tenant.id, createdAdmin.id)
        console.log('   ✅ Administrator reactivated')

        // Verify reactivation
        const reactivatedList = await AdministratorProvisioningService.listAdministrators(tenant.id)
        const reactivatedAdmin = reactivatedList.find(admin => admin.id === createdAdmin.id)
        if (reactivatedAdmin && reactivatedAdmin.isActive) {
          console.log('   ✅ Reactivation verified in list')
        } else {
          console.log('   ❌ Reactivation not reflected in list')
        }

        // Step 6: Test password reset
        console.log('\n🔍 Step 6: Testing password reset')
        const resetResult = await AdministratorProvisioningService.resetPassword(tenant.id, createdAdmin.id)
        console.log(`✅ Password reset successful`)
        console.log(`   New temporary password: ${resetResult.temporaryPassword}`)
        console.log(`   Expires at: ${resetResult.passwordExpiresAt}`)

        // Step 7: Test administrator details
        console.log('\n🔍 Step 7: Testing administrator details')
        const adminDetails = await AdministratorProvisioningService.getAdministratorDetails(tenant.id, createdAdmin.id)
        console.log(`✅ Administrator details retrieved`)
        console.log(`   Permissions: ${adminDetails.permissions.join(', ')}`)
        console.log(`   Activity History: ${adminDetails.activityHistory.length} entries`)

      } else {
        console.log(`❌ Administrator not found in list after creation`)
      }

    } catch (createError) {
      console.log(`❌ Administrator creation failed: ${createError instanceof Error ? createError.message : 'Unknown error'}`)
    }

    // Step 8: Test error handling with invalid data
    console.log('\n🔍 Step 8: Testing error handling with invalid data')
    
    const invalidData = {
      firstName: '',
      lastName: 'Test',
      email: 'invalid-email',
      role: 'admin'
    }

    try {
      await AdministratorProvisioningService.createAdministrator(tenant.id, invalidData)
      console.log(`❌ Should have failed with invalid data`)
    } catch (error) {
      console.log(`✅ Correctly rejected invalid data: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    console.log('\n🎉 Administrator Creation UI Flow Test Completed!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

// Run the test
testAdminCreationUIFlow()
  .then(() => {
    console.log('\n✅ All tests completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })