/**
 * Script to create the administrator you originally intended to create
 * for tenant cmizyhb48000yqlnl8l96zlqn
 */

import { AdministratorProvisioningServiceFixed } from '../lib/services/administrator-provisioning-service-fixed'

async function createYourAdmin() {
  const tenantId = 'cmizyhb48000yqlnl8l96zlqn'
  
  console.log('👤 Creating your intended administrator...')
  console.log(`Tenant ID: ${tenantId}`)
  console.log('=' .repeat(60))
  
  try {
    // Create the administrator with your details
    // (Replace these with the actual details you used when creating the tenant)
    const adminData = {
      firstName: 'Raj',
      lastName: 'Kumar',
      email: 'raj.kumar@zen1iusit.com',
      phone: '+91-9876543210', // Replace with actual phone
      role: 'admin'
    }
    
    console.log('\n1. Creating administrator...')
    console.log(`Name: ${adminData.firstName} ${adminData.lastName}`)
    console.log(`Email: ${adminData.email}`)
    console.log(`Phone: ${adminData.phone}`)
    console.log(`Role: ${adminData.role}`)
    
    const result = await AdministratorProvisioningServiceFixed.createAdministrator(tenantId, adminData)
    
    console.log('\n✅ Administrator created successfully!')
    console.log(`  User ID: ${result.user.id}`)
    console.log(`  Name: ${result.user.name}`)
    console.log(`  Email: ${result.user.email}`)
    console.log(`  Role: ${result.user.role}`)
    console.log(`  Temporary Password: ${result.temporaryPassword}`)
    console.log(`  Password Expires: ${result.passwordExpiresAt}`)
    
    // List all administrators for this tenant
    console.log('\n2. Listing all administrators for this tenant...')
    const admins = await AdministratorProvisioningServiceFixed.listAdministrators(tenantId)
    console.log(`Found ${admins.length} administrators:`)
    admins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
    })
    
    console.log('\n🎉 Success! Your administrator has been created in the shared database.')
    console.log('\n📋 Next Steps:')
    console.log('1. You can now log in to the tenant portal using:')
    console.log(`   Email: ${result.user.email}`)
    console.log(`   Password: ${result.temporaryPassword}`)
    console.log('2. You will be prompted to change your password on first login')
    console.log('3. The tenant details tab should now show the correct administrator')
    
  } catch (error) {
    console.error('❌ Failed to create administrator:', error)
    
    if (error instanceof Error) {
      if (error.message.includes('already exists')) {
        console.log('\n💡 The administrator already exists. Let me list existing administrators:')
        
        try {
          const admins = await AdministratorProvisioningServiceFixed.listAdministrators(tenantId)
          console.log(`Found ${admins.length} administrators:`)
          admins.forEach(admin => {
            console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
          })
        } catch (listError) {
          console.error('Failed to list administrators:', listError)
        }
      }
    }
  }
}

// Run the script
createYourAdmin()
  .then(() => {
    console.log('\n🏁 Script complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Script failed:', error)
    process.exit(1)
  })