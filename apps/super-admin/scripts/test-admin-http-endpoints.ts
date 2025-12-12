#!/usr/bin/env tsx

/**
 * Test HTTP API endpoints for administrator management
 */

import { prisma } from '../lib/db'

async function testHTTPEndpoints() {
  console.log('🧪 Testing Administrator HTTP API Endpoints...\n')
  
  try {
    // Find a tenant to test with
    const tenant = await prisma.tenant.findFirst({
      where: {
        deploymentModel: 'shared'
      }
    })
    
    if (!tenant) {
      throw new Error('No shared tenant found for testing')
    }
    
    console.log(`Using tenant: ${tenant.id} (${tenant.name})`)
    
    const baseUrl = 'http://localhost:3000'
    
    // Test 1: GET administrators
    console.log('\n1. Testing GET /api/tenants/[id]/admins...')
    try {
      const response = await fetch(`${baseUrl}/api/tenants/${tenant.id}/admins`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Note: In production, this would need proper authentication headers
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log(`   ✅ GET request successful`)
        console.log(`   ✅ Found ${data.administrators?.length || 0} administrators`)
        
        if (data.administrators && data.administrators.length > 0) {
          console.log('   Administrators:')
          for (const admin of data.administrators.slice(0, 3)) {
            console.log(`      • ${admin.name} (${admin.email}) - ${admin.status}`)
          }
        }
      } else {
        const errorData = await response.text()
        console.log(`   ❌ GET request failed: ${response.status} ${response.statusText}`)
        console.log(`   Error: ${errorData}`)
      }
    } catch (error) {
      console.log(`   ❌ GET request error: ${error.message}`)
    }
    
    // Test 2: POST create administrator with generated password
    console.log('\n2. Testing POST /api/tenants/[id]/admins (generated password)...')
    try {
      const createData = {
        firstName: 'Test',
        lastName: 'Administrator',
        email: `test.admin.${Date.now()}@example.com`,
        phone: '+1234567890',
        role: 'admin',
        passwordMethod: 'generate'
      }
      
      const response = await fetch(`${baseUrl}/api/tenants/${tenant.id}/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createData)
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log(`   ✅ POST request successful`)
        console.log(`   ✅ Created administrator: ${data.administrator?.email}`)
        console.log(`   ✅ Generated password: ${data.administrator?.temporaryPassword ? '[HIDDEN]' : 'Not returned'}`)
      } else {
        const errorData = await response.text()
        console.log(`   ❌ POST request failed: ${response.status} ${response.statusText}`)
        console.log(`   Error: ${errorData}`)
      }
    } catch (error) {
      console.log(`   ❌ POST request error: ${error.message}`)
    }
    
    // Test 3: POST create administrator with manual password
    console.log('\n3. Testing POST /api/tenants/[id]/admins (manual password)...')
    try {
      const createData = {
        firstName: 'Manual',
        lastName: 'Password',
        email: `manual.admin.${Date.now()}@example.com`,
        phone: '+1234567891',
        role: 'admin',
        passwordMethod: 'manual',
        password: 'SecurePass123!'
      }
      
      const response = await fetch(`${baseUrl}/api/tenants/${tenant.id}/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createData)
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log(`   ✅ POST request successful`)
        console.log(`   ✅ Created administrator: ${data.administrator?.email}`)
        console.log(`   ✅ Manual password set successfully`)
      } else {
        const errorData = await response.text()
        console.log(`   ❌ POST request failed: ${response.status} ${response.statusText}`)
        console.log(`   Error: ${errorData}`)
      }
    } catch (error) {
      console.log(`   ❌ POST request error: ${error.message}`)
    }
    
    // Test 4: Test validation errors
    console.log('\n4. Testing validation errors...')
    try {
      const invalidData = {
        firstName: '',
        lastName: 'Test',
        email: 'invalid-email',
        passwordMethod: 'manual'
        // Missing password for manual method
      }
      
      const response = await fetch(`${baseUrl}/api/tenants/${tenant.id}/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData)
      })
      
      if (response.status === 400) {
        const errorData = await response.json()
        console.log(`   ✅ Validation error correctly returned: ${errorData.error?.message}`)
      } else {
        console.log(`   ❌ Expected validation error, got: ${response.status}`)
      }
    } catch (error) {
      console.log(`   ❌ Validation test error: ${error.message}`)
    }
    
    console.log('\n🎉 HTTP API endpoint tests completed!')
    console.log('\n✨ Key findings:')
    console.log('   • GET /api/tenants/[id]/admins endpoint functionality')
    console.log('   • POST /api/tenants/[id]/admins with generated passwords')
    console.log('   • POST /api/tenants/[id]/admins with manual passwords')
    console.log('   • Proper validation error handling')
    
  } catch (error) {
    console.error('\n❌ Test failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

testHTTPEndpoints().catch(error => {
  console.error('Test execution failed:', error)
  process.exit(1)
})