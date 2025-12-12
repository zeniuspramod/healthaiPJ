/**
 * Test the GET /api/tenants/[id]/admins endpoint directly
 * to see what error is being returned
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testGetAdminsEndpoint() {
  console.log('🧪 Testing GET /api/tenants/[id]/admins Endpoint')
  console.log('=' .repeat(60))

  try {
    // Find a tenant to test with
    const tenant = await prisma.tenant.findFirst({
      where: { status: 'active' },
      select: { id: true, name: true, deploymentModel: true }
    })

    if (!tenant) {
      console.log('❌ No active tenant found for testing')
      return
    }

    console.log(`🏥 Testing with tenant: ${tenant.name} (${tenant.id})`)
    console.log(`📋 Deployment model: ${tenant.deploymentModel}`)

    // Test the endpoint
    const baseUrl = 'http://localhost:3000'
    const url = `${baseUrl}/api/tenants/${tenant.id}/admins`
    
    console.log(`\n🔍 Making request to: ${url}`)

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Note: In a real test, you'd need proper authentication headers
        }
      })

      console.log(`📊 Response status: ${response.status} ${response.statusText}`)
      
      if (response.ok) {
        const data = await response.json()
        console.log('✅ Request successful')
        console.log('📋 Response data:')
        console.log(JSON.stringify(data, null, 2))
      } else {
        const errorData = await response.text()
        console.log('❌ Request failed')
        console.log('📋 Error response:')
        console.log(errorData)
      }

    } catch (fetchError) {
      console.log(`❌ Fetch error: ${fetchError instanceof Error ? fetchError.message : 'Unknown error'}`)
      
      // This might be because the server isn't running
      console.log('ℹ️  Make sure the development server is running on localhost:3000')
    }

  } catch (error) {
    console.error('❌ Test setup failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  await testGetAdminsEndpoint()
}

if (require.main === module) {
  main()
}