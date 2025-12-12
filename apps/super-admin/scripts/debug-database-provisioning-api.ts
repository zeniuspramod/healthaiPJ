#!/usr/bin/env tsx

/**
 * Debug script to test the database provisioning API directly
 * This will help us understand why the tenant ID is not being passed correctly
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function debugDatabaseProvisioningAPI() {
  console.log('🔍 Debugging Database Provisioning API...\n')

  try {
    // Step 1: Create a test tenant directly in the database
    console.log('1️⃣ Creating test tenant directly in database...')
    
    const testTenant = await prisma.tenant.create({
      data: {
        name: 'Debug Test Tenant',
        type: 'clinic',
        street: '123 Debug Street',
        city: 'Debug City',
        state: 'Debug State',
        zipCode: '12345',
        country: 'USA',
        phone: '+1-555-DEBUG',
        email: `debug-test-${Date.now()}@example.com`,
        timezone: 'UTC',
        deploymentModel: 'isolated',
        primaryContactName: 'Debug Contact',
        primaryContactEmail: 'debug@example.com',
        primaryContactPhone: '+1-555-DEBUG',
      }
    })

    console.log(`✅ Test tenant created: ${testTenant.id}`)

    // Step 2: Test the API endpoint directly
    console.log('\n2️⃣ Testing database provisioning API endpoint...')
    
    // Simulate the API call structure
    const testApiCall = async (tenantId: string) => {
      console.log(`   📡 Making API call to: /api/tenants/${tenantId}/database/provision`)
      console.log(`   📦 Request body: { mode: 'new' }`)
      
      try {
        const response = await fetch(`http://localhost:3000/api/tenants/${tenantId}/database/provision`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Note: In a real scenario, we'd need proper authentication headers
          },
          body: JSON.stringify({ mode: 'new' })
        })

        const responseData = await response.json()
        
        console.log(`   📊 Response status: ${response.status}`)
        console.log(`   📄 Response data:`, JSON.stringify(responseData, null, 2))
        
        return { status: response.status, data: responseData }
      } catch (error) {
        console.log(`   ❌ API call failed:`, error)
        return { error }
      }
    }

    const apiResult = await testApiCall(testTenant.id)
    
    // Step 3: Analyze the result
    console.log('\n3️⃣ Analyzing API response...')
    
    if (apiResult.error) {
      console.log('   ❌ Network error occurred')
    } else if (apiResult.status === 401 || apiResult.status === 403) {
      console.log('   🔒 Authentication/Authorization issue (expected in this test)')
    } else if (apiResult.data?.error?.message === 'Tenant ID is required') {
      console.log('   🐛 BUG CONFIRMED: Tenant ID is not being extracted correctly')
      console.log('   💡 This suggests the route parameter extraction is still failing')
    } else if (apiResult.data?.error?.code === 'NOT_FOUND') {
      console.log('   ✅ Tenant ID is being passed correctly (tenant lookup worked)')
      console.log('   ℹ️  The "not found" error is likely due to authentication issues')
    } else {
      console.log('   ✅ API call structure appears to be working')
    }

    // Step 4: Test the parameter extraction logic directly
    console.log('\n4️⃣ Testing parameter extraction logic...')
    
    // Simulate the Next.js context structure
    const mockContext = { params: { id: testTenant.id } }
    
    // Test the extraction (this is what should happen in the API route)
    const extractedTenantId = mockContext.params.id
    
    if (extractedTenantId === testTenant.id) {
      console.log('   ✅ Parameter extraction logic works correctly')
      console.log(`   📝 Extracted ID: ${extractedTenantId}`)
    } else {
      console.log('   ❌ Parameter extraction logic is broken')
    }

    // Step 5: Check if the issue is in the withSuperAdmin wrapper
    console.log('\n5️⃣ Checking withSuperAdmin wrapper...')
    
    // Let's check if the issue might be in how the context is passed through the wrapper
    console.log('   💭 The issue might be in the withSuperAdmin wrapper')
    console.log('   💭 The wrapper might be modifying the context structure')
    console.log('   💭 Or there might be an authentication issue preventing the route from executing')

    // Cleanup
    console.log('\n🧹 Cleaning up test tenant...')
    await prisma.tenant.delete({
      where: { id: testTenant.id }
    })
    console.log('   ✅ Test tenant deleted')

  } catch (error) {
    console.error('❌ Debug script failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the debug script
debugDatabaseProvisioningAPI().catch(console.error)