#!/usr/bin/env tsx

/**
 * Test script to verify license HTTP API endpoints
 * Tests the actual HTTP endpoints that the dialog will use
 */

async function testLicenseHttpApi() {
  console.log('🧪 Testing License HTTP API Endpoints...\n')

  try {
    // Test 1: Test GET /api/licenses endpoint
    console.log('1. Testing GET /api/licenses endpoint...')
    
    // Import the route handler
    const { GET } = await import('../app/api/licenses/route')
    
    // Create a mock request
    const mockRequest = new Request('http://localhost:3000/api/licenses')
    const mockContext = {
      session: {
        user: {
          id: 'test-admin-id',
          role: 'super_admin'
        }
      }
    }
    
    const response = await GET(mockRequest, mockContext)
    const data = await response.json()
    
    if (response.status !== 200) {
      throw new Error(`GET request failed with status ${response.status}: ${JSON.stringify(data)}`)
    }
    
    if (!data.licenses || !Array.isArray(data.licenses)) {
      throw new Error('GET response does not contain licenses array')
    }
    
    console.log('✅ GET /api/licenses works')
    console.log(`   Retrieved ${data.licenses.length} licenses`)

    // Test 2: Test POST /api/licenses/catalog endpoint
    console.log('\n2. Testing POST /api/licenses/catalog endpoint...')
    
    const { POST } = await import('../app/api/licenses/catalog/route')
    
    const testLicenseData = {
      key: `test-http-license-${Date.now()}`,
      name: 'Test HTTP License',
      description: 'A test license created via HTTP API',
      category: 'feature',
      hasQuantity: false
    }
    
    const postRequest = new Request('http://localhost:3000/api/licenses/catalog', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testLicenseData)
    })
    
    const postResponse = await POST(postRequest, mockContext)
    const postData = await postResponse.json()
    
    if (postResponse.status !== 201) {
      throw new Error(`POST request failed with status ${postResponse.status}: ${JSON.stringify(postData)}`)
    }
    
    if (!postData.id || !postData.key || !postData.name) {
      throw new Error('POST response does not contain expected license data')
    }
    
    console.log('✅ POST /api/licenses/catalog works')
    console.log(`   Created license: ${postData.name} (${postData.key})`)

    // Test 3: Test validation errors
    console.log('\n3. Testing validation errors...')
    
    const invalidData = {
      key: '', // Empty key should fail
      name: 'Invalid License',
      category: 'feature'
    }
    
    const invalidRequest = new Request('http://localhost:3000/api/licenses/catalog', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(invalidData)
    })
    
    const invalidResponse = await POST(invalidRequest, mockContext)
    
    if (invalidResponse.status !== 400) {
      throw new Error(`Expected validation error (400), got ${invalidResponse.status}`)
    }
    
    console.log('✅ Validation errors work correctly')

    // Test 4: Test duplicate key error
    console.log('\n4. Testing duplicate key error...')
    
    const duplicateRequest = new Request('http://localhost:3000/api/licenses/catalog', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testLicenseData) // Same data as before
    })
    
    const duplicateResponse = await POST(duplicateRequest, mockContext)
    
    if (duplicateResponse.status !== 400) {
      throw new Error(`Expected duplicate key error (400), got ${duplicateResponse.status}`)
    }
    
    console.log('✅ Duplicate key errors work correctly')

    // Cleanup: Remove test license
    console.log('\n5. Cleaning up test data...')
    const { PrismaClient } = await import('@prisma/client')
    const prisma = new PrismaClient()
    
    await prisma.licenseType.delete({
      where: { key: testLicenseData.key }
    })
    
    await prisma.$disconnect()
    console.log('✅ Test data cleaned up')

    console.log('\n🎉 All license HTTP API tests passed!')
    console.log('\n📋 Summary:')
    console.log('- GET /api/licenses: ✅')
    console.log('- POST /api/licenses/catalog: ✅')
    console.log('- Validation errors: ✅')
    console.log('- Duplicate key errors: ✅')
    console.log('- Data cleanup: ✅')
    
    console.log('\n🔧 The license management dialog API is fully functional!')

  } catch (error) {
    console.error('❌ Test failed:', error.message)
    console.error('Stack trace:', error.stack)
    process.exit(1)
  }
}

// Run the test
testLicenseHttpApi()