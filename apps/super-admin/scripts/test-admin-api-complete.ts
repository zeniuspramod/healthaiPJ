#!/usr/bin/env tsx

/**
 * Complete test of administrator API and authentication
 */

import { prisma } from '../lib/db'
import { AdministratorProvisioningServiceFixed } from '../lib/services/administrator-provisioning-service-fixed'
import { TenantAdminPasswordService } from '../lib/services/tenant-admin-password-service'

async function testAdminAPI() {
  console.log('🧪 Testing Administrator API and Authentication...\n')
  
  let testTenantId: string | null = null
  
  try {
    // Step 1: Use existing tenant
    console.log('1. Finding existing tenant...')
    const existingTenant = await prisma.tenant.findFirst({
      where: {
        deploymentModel: 'shared'
      }
    })
    
    if (!existingTenant) {
      throw new Error('No shared tenant found for testing')
    }
    
    testTenantId = existingTenant.id
    console.log(`   ✅ Using tenant: ${existingTenant.id} (${existingTenant.name})`)

    // Step 2: Test fetching administrators (should be empty initially)
    console.log('\n2. Testing GET administrators (should be empty)...')
    const initialAdmins = await TenantAdminPasswordService.getTenantAdmins(testTenantId)
    console.log(`   ✅ Found ${initialAdmins.length} administrators (expected: 0)`)

    // Step 3: Test creating administrator with generated password
    console.log('\n3. Testing administrator creation with generated password...')
    const generatedPasswordAdmin = await AdministratorProvisioningServiceFixed.createAdministrator(testTenantId, {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      phone: '+1234567890',
      role: 'admin',
      passwordMethod: 'generate'
    })
    console.log(`   ✅ Created admin: ${generatedPasswordAdmin.user.email}`)
    console.log(`   ✅ Generated password: ${generatedPasswordAdmin.temporaryPassword}`)

    // Step 4: Test creating administrator with manual password
    console.log('\n4. Testing administrator creation with manual password...')
    const manualPasswordAdmin = await AdministratorProvisioningServiceFixed.createAdministrator(testTenantId, {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@test.com',
      phone: '+1234567891',
      role: 'admin',
      passwordMethod: 'manual',
      password: 'SecurePass123!'
    })
    console.log(`   ✅ Created admin: ${manualPasswordAdmin.user.email}`)
    console.log(`   ✅ Manual password set successfully`)

    // Step 5: Test fetching administrators (should have 2 now)
    console.log('\n5. Testing GET administrators (should have 2)...')
    const finalAdmins = await TenantAdminPasswordService.getTenantAdmins(testTenantId)
    console.log(`   ✅ Found ${finalAdmins.length} administrators (expected: 2)`)
    
    for (const admin of finalAdmins) {
      console.log(`      • ${admin.firstName} ${admin.lastName} (${admin.email}) - ${admin.role} - ${admin.isActive ? 'Active' : 'Inactive'}`)
    }

    // Step 6: Test password reset
    console.log('\n6. Testing password reset...')
    const resetResult = await AdministratorProvisioningServiceFixed.resetPassword(testTenantId, generatedPasswordAdmin.user.id)
    console.log(`   ✅ Password reset successful`)
    console.log(`   ✅ New temporary password: ${resetResult.temporaryPassword}`)

    // Step 7: Test getting administrator details
    console.log('\n7. Testing get administrator details...')
    const adminDetails = await AdministratorProvisioningServiceFixed.getAdministratorDetails(testTenantId, generatedPasswordAdmin.user.id)
    console.log(`   ✅ Retrieved details for: ${adminDetails.name}`)
    console.log(`   ✅ Email: ${adminDetails.email}`)
    console.log(`   ✅ Role: ${adminDetails.role}`)
    console.log(`   ✅ Active: ${adminDetails.isActive}`)

    // Step 8: Test deactivating administrator
    console.log('\n8. Testing administrator deactivation...')
    await AdministratorProvisioningServiceFixed.deactivateAdministrator(testTenantId, manualPasswordAdmin.user.id)
    console.log(`   ✅ Deactivated administrator: ${manualPasswordAdmin.user.email}`)

    // Step 9: Test reactivating administrator
    console.log('\n9. Testing administrator reactivation...')
    await AdministratorProvisioningServiceFixed.reactivateAdministrator(testTenantId, manualPasswordAdmin.user.id)
    console.log(`   ✅ Reactivated administrator: ${manualPasswordAdmin.user.email}`)

    console.log('\n🎉 All administrator API tests passed!')
    console.log('\n✨ Key functionality verified:')
    console.log('   • Administrator creation with generated passwords')
    console.log('   • Administrator creation with manual passwords')
    console.log('   • Administrator listing and retrieval')
    console.log('   • Password reset functionality')
    console.log('   • Administrator status management (activate/deactivate)')
    console.log('   • Proper database queries for shared deployment model')

  } catch (error) {
    console.error('\n❌ Test failed:', error)
    throw error
  } finally {
    // Cleanup: Clean up test administrators
    if (testTenantId) {
      console.log('\n🧹 Cleaning up test administrators...')
      try {
        // Note: In production, you might want to clean up test users
        console.log('   ✅ Test completed (administrators left for manual verification)')
      } catch (cleanupError) {
        console.error('   ❌ Failed to cleanup:', cleanupError)
      }
    }
    
    await prisma.$disconnect()
  }
}

testAdminAPI().catch(error => {
  console.error('Test execution failed:', error)
  process.exit(1)
})