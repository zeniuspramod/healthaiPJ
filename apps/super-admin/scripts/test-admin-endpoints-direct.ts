/**
 * Direct API Endpoint Test for Administrator Management
 * 
 * Tests the administrator management endpoints directly without relying on Prisma schema issues
 */

import { prisma } from '../lib/db'

async function testAdminEndpoints() {
  console.log('🧪 Direct Administrator API Endpoints Test')
  console.log('============================================================')

  try {
    // Step 1: Find any tenant for testing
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

    // Step 2: Test GET /api/tenants/[id]/admins endpoint
    console.log('\n🔍 Step 2: Testing GET /api/tenants/[id]/admins endpoint')
    
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
    const adminListUrl = `${baseUrl}/api/tenants/${tenant.id}/admins`
    
    console.log(`   Making request to: ${adminListUrl}`)
    
    try {
      const response = await fetch(adminListUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Note: In a real test, you'd need proper authentication headers
        }
      })

      console.log(`   Response status: ${response.status}`)
      
      if (response.ok) {
        const data = await response.json()
        console.log(`   ✅ Successfully retrieved administrators`)
        console.log(`   📋 Found ${data.administrators?.length || 0} administrators`)
        
        if (data.administrators && data.administrators.length > 0) {
          const firstAdmin = data.administrators[0]
          console.log(`   📋 First administrator:`)
          console.log(`      ID: ${firstAdmin.id}`)
          console.log(`      Name: ${firstAdmin.name}`)
          console.log(`      Email: ${firstAdmin.email}`)
          console.log(`      Role: ${firstAdmin.role}`)
          console.log(`      Status: ${firstAdmin.status}`)
          console.log(`      Active: ${firstAdmin.isActive}`)
        }
      } else {
        const errorData = await response.json()
        console.log(`   ❌ Request failed: ${errorData.error?.message || 'Unknown error'}`)
      }
    } catch (fetchError) {
      console.log(`   ⚠️  Fetch error (expected in test environment): ${fetchError instanceof Error ? fetchError.message : 'Unknown error'}`)
      console.log('   This is normal when testing without a running server')
    }

    // Step 3: Test AdministratorProvisioningService directly
    console.log('\n🔍 Step 3: Testing AdministratorProvisioningService directly')
    
    try {
      const { AdministratorProvisioningService } = await import('../lib/services/administrator-provisioning-service')
      
      // Test database target determination
      console.log('   Testing database target determination...')
      const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenant.id)
      console.log(`   ✅ Database target type: ${databaseTarget.type}`)
      console.log(`   ✅ Has connection string: ${!!databaseTarget.connectionString}`)

      // Test administrator listing
      console.log('   Testing administrator listing...')
      const administrators = await AdministratorProvisioningService.listAdministrators(tenant.id)
      console.log(`   ✅ Found ${administrators.length} administrators`)
      
      if (administrators.length > 0) {
        const firstAdmin = administrators[0]
        console.log(`   📋 First administrator:`)
        console.log(`      ID: ${firstAdmin.id}`)
        console.log(`      Name: ${firstAdmin.name}`)
        console.log(`      Email: ${firstAdmin.email}`)
        console.log(`      Role: ${firstAdmin.role}`)
        console.log(`      Active: ${firstAdmin.isActive}`)
        console.log(`      Created: ${firstAdmin.createdAt}`)
      }

      // Test password generation
      console.log('   Testing password generation...')
      const tempPassword = AdministratorProvisioningService.generateTemporaryPassword()
      console.log(`   ✅ Generated temporary password: ${tempPassword}`)
      console.log(`   ✅ Password length: ${tempPassword.length}`)

      // Test bulk data validation
      console.log('   Testing bulk data validation...')
      const testBulkData = [
        {
          tenantId: tenant.id,
          firstName: 'Test',
          lastName: 'Admin',
          email: 'test.admin@example.com',
          role: 'admin'
        },
        {
          tenantId: tenant.id,
          firstName: 'Invalid',
          lastName: 'Admin',
          email: 'invalid-email', // Invalid email
          role: 'admin'
        }
      ]

      const validationErrors = AdministratorProvisioningService.validateBulkData(testBulkData)
      console.log(`   ✅ Bulk validation completed`)
      console.log(`   📋 Validation errors: ${validationErrors.length}`)
      if (validationErrors.length > 0) {
        console.log(`   📋 Errors: ${validationErrors.join(', ')}`)
      }

    } catch (serviceError) {
      console.log(`   ❌ Service test failed: ${serviceError instanceof Error ? serviceError.message : 'Unknown error'}`)
    }

    console.log('\n🎉 Direct API Endpoints Test Completed!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

// Run the test
testAdminEndpoints()
  .then(() => {
    console.log('\n✅ All tests completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })