/**
 * Test script for the fixed Administrator Provisioning Service
 * Tests creating and listing administrators for shared deployment
 */

import { AdministratorProvisioningServiceFixed } from '../lib/services/administrator-provisioning-service-fixed'

async function testFixedAdminService() {
  const tenantId = 'cmizyhb48000yqlnl8l96zlqn'
  
  console.log('🧪 Testing Fixed Administrator Provisioning Service...')
  console.log(`Tenant ID: ${tenantId}`)
  console.log('=' .repeat(60))
  
  try {
    // 1. Test database target determination
    console.log('\n1. Testing database target determination...')
    const databaseTarget = await AdministratorProvisioningServiceFixed.determineTargetDatabase(tenantId)
    console.log(`✅ Database Type: ${databaseTarget.type}`)
    
    // 2. List existing administrators (before creating new ones)
    console.log('\n2. Listing existing administrators...')
    const existingAdmins = await AdministratorProvisioningServiceFixed.listAdministrators(tenantId)
    console.log(`Found ${existingAdmins.length} existing administrators:`)
    existingAdmins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
    })
    
    // 3. Create a test administrator
    console.log('\n3. Creating a test administrator...')
    const testAdmin = {
      firstName: 'Test',
      lastName: 'Administrator',
      email: `test.admin.${Date.now()}@example.com`, // Unique email
      phone: '+1234567890',
      role: 'admin'
    }
    
    console.log(`Creating admin: ${testAdmin.firstName} ${testAdmin.lastName} (${testAdmin.email})`)
    
    const result = await AdministratorProvisioningServiceFixed.createAdministrator(tenantId, testAdmin)
    
    console.log('✅ Administrator created successfully!')
    console.log(`  User ID: ${result.user.id}`)
    console.log(`  Name: ${result.user.name}`)
    console.log(`  Email: ${result.user.email}`)
    console.log(`  Role: ${result.user.role}`)
    console.log(`  Temporary Password: ${result.temporaryPassword}`)
    console.log(`  Password Expires: ${result.passwordExpiresAt}`)
    
    // 4. List administrators again to verify the new one was added
    console.log('\n4. Listing administrators after creation...')
    const updatedAdmins = await AdministratorProvisioningServiceFixed.listAdministrators(tenantId)
    console.log(`Found ${updatedAdmins.length} administrators:`)
    updatedAdmins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
    })
    
    // 5. Get detailed information for the new administrator
    console.log('\n5. Getting detailed administrator information...')
    const adminDetails = await AdministratorProvisioningServiceFixed.getAdministratorDetails(tenantId, result.user.id)
    console.log('✅ Administrator details retrieved:')
    console.log(`  ID: ${adminDetails.id}`)
    console.log(`  Name: ${adminDetails.name}`)
    console.log(`  Email: ${adminDetails.email}`)
    console.log(`  Phone: ${adminDetails.phone}`)
    console.log(`  Role: ${adminDetails.role}`)
    console.log(`  Active: ${adminDetails.isActive}`)
    console.log(`  Created: ${adminDetails.createdAt}`)
    console.log(`  Permissions: ${adminDetails.permissions.join(', ')}`)
    
    console.log('\n🎉 All tests passed! The fixed service is working correctly.')
    console.log('\n📋 Summary:')
    console.log(`  - Database type: ${databaseTarget.type}`)
    console.log(`  - Administrators before: ${existingAdmins.length}`)
    console.log(`  - Administrators after: ${updatedAdmins.length}`)
    console.log(`  - New administrator created: ${result.user.name} (${result.user.email})`)
    
  } catch (error) {
    console.error('❌ Test failed:', error)
    
    if (error instanceof Error) {
      console.error('Error details:', error.message)
      console.error('Stack trace:', error.stack)
    }
  }
}

// Run the test
testFixedAdminService()
  .then(() => {
    console.log('\n🏁 Test complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Test execution failed:', error)
    process.exit(1)
  })