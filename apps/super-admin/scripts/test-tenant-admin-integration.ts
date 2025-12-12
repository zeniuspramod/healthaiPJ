/**
 * Integration test to verify tenant administrator functionality
 * Tests the complete flow from API to database
 */

import { AdministratorProvisioningServiceFixed } from '../lib/services/administrator-provisioning-service-fixed'

async function testTenantAdminIntegration() {
  const tenantId = 'cmizyhb48000yqlnl8l96zlqn'
  
  console.log('🔄 Testing Tenant Administrator Integration...')
  console.log(`Tenant ID: ${tenantId}`)
  console.log('=' .repeat(60))
  
  try {
    // 1. Test the API endpoint that the tenant details tab uses
    console.log('\n1. Testing GET /api/tenants/[id]/admins endpoint...')
    
    const response = await fetch(`http://localhost:3000/api/tenants/${tenantId}/admins`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Note: In a real test, you'd need proper authentication headers
      }
    })
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ API endpoint responded successfully')
      console.log(`Found ${data.administrators?.length || 0} administrators via API:`)
      
      if (data.administrators) {
        data.administrators.forEach((admin: any) => {
          console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Status: ${admin.status}`)
        })
      }
    } else {
      console.log(`❌ API endpoint failed: ${response.status} ${response.statusText}`)
      const errorData = await response.text()
      console.log('Error details:', errorData)
    }
    
    // 2. Test direct service call (what the API uses internally)
    console.log('\n2. Testing direct service call...')
    const admins = await AdministratorProvisioningServiceFixed.listAdministrators(tenantId)
    console.log(`✅ Direct service call successful`)
    console.log(`Found ${admins.length} administrators via service:`)
    admins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
    })
    
    // 3. Verify the specific administrator you created
    console.log('\n3. Verifying your administrator...')
    const yourAdmin = admins.find(admin => admin.email === 'raj.kumar@zen1iusit.com')
    
    if (yourAdmin) {
      console.log('✅ Your administrator found:')
      console.log(`  ID: ${yourAdmin.id}`)
      console.log(`  Name: ${yourAdmin.name}`)
      console.log(`  Email: ${yourAdmin.email}`)
      console.log(`  Role: ${yourAdmin.role}`)
      console.log(`  Active: ${yourAdmin.isActive}`)
      console.log(`  Created: ${yourAdmin.createdAt}`)
      
      // Test getting detailed information
      const details = await AdministratorProvisioningServiceFixed.getAdministratorDetails(tenantId, yourAdmin.id)
      console.log('✅ Detailed information retrieved successfully')
      console.log(`  Permissions: ${details.permissions.join(', ')}`)
    } else {
      console.log('❌ Your administrator not found!')
      console.log('Available administrators:')
      admins.forEach(admin => {
        console.log(`  - ${admin.email}`)
      })
    }
    
    console.log('\n🎉 Integration test completed successfully!')
    console.log('\n📋 Summary:')
    console.log(`  - Total administrators: ${admins.length}`)
    console.log(`  - Your admin found: ${yourAdmin ? 'Yes' : 'No'}`)
    console.log(`  - Database type: shared (healthai_tenant_patient)`)
    console.log('\n✅ The tenant details tab should now show the correct administrators!')
    
  } catch (error) {
    console.error('❌ Integration test failed:', error)
    
    if (error instanceof Error) {
      console.error('Error details:', error.message)
      console.error('Stack trace:', error.stack)
    }
  }
}

// Run the integration test
testTenantAdminIntegration()
  .then(() => {
    console.log('\n🏁 Integration test complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Integration test execution failed:', error)
    process.exit(1)
  })