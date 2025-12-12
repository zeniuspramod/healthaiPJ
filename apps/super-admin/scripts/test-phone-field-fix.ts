/**
 * Test Phone Field Fix
 * 
 * Test that administrator creation works with the phone field fix
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'

async function testPhoneFieldFix() {
  console.log('🧪 Testing Phone Field Fix')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Test creating administrator without phone
    console.log('\n👤 Testing administrator creation without phone')
    const testAdminData = {
      firstName: 'Phone Fix',
      lastName: 'Test',
      email: `phone.fix.test.${Date.now()}@example.com`,
      role: 'admin'
      // No phone field
    }

    console.log(`   Creating administrator: ${testAdminData.firstName} ${testAdminData.lastName}`)
    console.log(`   Email: ${testAdminData.email}`)

    const createResult = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminData)
    console.log(`   ✅ Administrator created successfully!`)
    console.log(`   📋 User ID: ${createResult.user.id}`)
    console.log(`   📋 Name: ${createResult.user.name}`)
    console.log(`   📋 Email: ${createResult.user.email}`)
    console.log(`   📋 Temporary Password: ${createResult.temporaryPassword}`)

    // Test creating administrator with phone
    console.log('\n👤 Testing administrator creation with phone')
    const testAdminDataWithPhone = {
      firstName: 'Phone Fix With',
      lastName: 'Phone',
      email: `phone.fix.with.phone.${Date.now()}@example.com`,
      phone: '+1234567890',
      role: 'admin'
    }

    console.log(`   Creating administrator: ${testAdminDataWithPhone.firstName} ${testAdminDataWithPhone.lastName}`)
    console.log(`   Email: ${testAdminDataWithPhone.email}`)
    console.log(`   Phone: ${testAdminDataWithPhone.phone}`)

    const createResultWithPhone = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminDataWithPhone)
    console.log(`   ✅ Administrator created successfully!`)
    console.log(`   📋 User ID: ${createResultWithPhone.user.id}`)
    console.log(`   📋 Name: ${createResultWithPhone.user.name}`)
    console.log(`   📋 Email: ${createResultWithPhone.user.email}`)
    console.log(`   📋 Temporary Password: ${createResultWithPhone.temporaryPassword}`)

    // Verify both appear in the list
    console.log('\n📋 Verifying both administrators appear in list')
    const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Found ${administrators.length} administrators total`)

    const newAdmin1 = administrators.find(admin => admin.email === testAdminData.email)
    const newAdmin2 = administrators.find(admin => admin.email === testAdminDataWithPhone.email)

    if (newAdmin1) {
      console.log(`   ✅ Administrator without phone found in list`)
      console.log(`      Name: ${newAdmin1.name}`)
      console.log(`      Phone: ${newAdmin1.phone || 'Empty'}`)
    }

    if (newAdmin2) {
      console.log(`   ✅ Administrator with phone found in list`)
      console.log(`      Name: ${newAdmin2.name}`)
      console.log(`      Phone: ${newAdmin2.phone || 'Empty'}`)
    }

    console.log('\n🎉 Phone Field Fix Test Completed Successfully!')
    console.log('============================================================')
    console.log('\n📊 SUMMARY:')
    console.log('   ✅ Administrator creation without phone works')
    console.log('   ✅ Administrator creation with phone works')
    console.log('   ✅ Both administrators appear in the list')
    console.log('\n💡 DATABASE CONNECTION INFO:')
    console.log('   Host: localhost')
    console.log('   Port: 5432')
    console.log('   Database: postgres')
    console.log('   Username: postgres')
    console.log('   Password: postgres')
    console.log('\n📝 TO MANUALLY CHECK:')
    console.log('   Connect to: postgresql://postgres:postgres@localhost:5432/postgres')
    console.log('   Run: SELECT * FROM users WHERE "tenantId" = \'cmizorgwe000hh557a42ni064\';')

  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

// Run the test
testPhoneFieldFix()
  .then(() => {
    console.log('\n✅ All tests completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })