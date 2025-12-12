/**
 * Test script for Super Admin API Keys endpoints
 * Tests the complete API key management flow
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface TestResult {
  success: boolean
  message: string
  data?: any
  error?: any
}

async function testSuperAdminAPIKeysEndpoints(): Promise<void> {
  console.log('🧪 Testing Super Admin API Keys Endpoints...\n')

  const results: TestResult[] = []
  let testApiKeyId: string | null = null

  try {
    // Test 1: POST /api/settings/api-keys - Generate new API key
    console.log('1️⃣ Testing POST /api/settings/api-keys (Generate API key)...')
    try {
      const response = await fetch('http://localhost:3000/api/settings/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          label: 'Test API Key for Automated Testing',
        }),
      })

      const data = await response.json()
      
      if (response.ok && data.success) {
        testApiKeyId = data.data.keyId
        results.push({
          success: true,
          message: 'API key generated successfully',
          data: {
            keyId: data.data.keyId,
            hasKey: !!data.data.key,
            keyLength: data.data.key?.length,
            label: data.data.label,
          },
        })
        console.log('✅ API key generated:', {
          keyId: data.data.keyId,
          label: data.data.label,
          keyPreview: data.data.key?.substring(0, 8) + '...',
        })
      } else {
        results.push({
          success: false,
          message: 'Failed to generate API key',
          error: data,
        })
        console.log('❌ Failed to generate API key:', data)
      }
    } catch (error) {
      results.push({
        success: false,
        message: 'Error calling POST /api/settings/api-keys',
        error: error instanceof Error ? error.message : String(error),
      })
      console.log('❌ Error:', error)
    }

    // Test 2: GET /api/settings/api-keys - List API keys
    console.log('\n2️⃣ Testing GET /api/settings/api-keys (List API keys)...')
    try {
      const response = await fetch('http://localhost:3000/api/settings/api-keys', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()
      
      if (response.ok && data.success) {
        const apiKeys = data.data
        const testKey = apiKeys.find((key: any) => key.id === testApiKeyId)
        
        results.push({
          success: true,
          message: 'API keys listed successfully',
          data: {
            totalKeys: apiKeys.length,
            testKeyFound: !!testKey,
            testKeyData: testKey ? {
              id: testKey.id,
              label: testKey.label,
              isActive: testKey.isActive,
              usageCount: testKey.usageCount,
            } : null,
          },
        })
        console.log('✅ API keys listed:', {
          totalKeys: apiKeys.length,
          testKeyFound: !!testKey,
        })
      } else {
        results.push({
          success: false,
          message: 'Failed to list API keys',
          error: data,
        })
        console.log('❌ Failed to list API keys:', data)
      }
    } catch (error) {
      results.push({
        success: false,
        message: 'Error calling GET /api/settings/api-keys',
        error: error instanceof Error ? error.message : String(error),
      })
      console.log('❌ Error:', error)
    }

    // Test 3: PATCH /api/settings/api-keys/[id] - Update API key label
    if (testApiKeyId) {
      console.log('\n3️⃣ Testing PATCH /api/settings/api-keys/[id] (Update label)...')
      try {
        const response = await fetch(`http://localhost:3000/api/settings/api-keys/${testApiKeyId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            label: 'Updated Test API Key Label',
          }),
        })

        const data = await response.json()
        
        if (response.ok && data.success) {
          results.push({
            success: true,
            message: 'API key label updated successfully',
            data: data.data,
          })
          console.log('✅ API key label updated:', data.data)
        } else {
          results.push({
            success: false,
            message: 'Failed to update API key label',
            error: data,
          })
          console.log('❌ Failed to update API key label:', data)
        }
      } catch (error) {
        results.push({
          success: false,
          message: 'Error calling PATCH /api/settings/api-keys/[id]',
          error: error instanceof Error ? error.message : String(error),
        })
        console.log('❌ Error:', error)
      }
    }

    // Test 4: DELETE /api/settings/api-keys/[id] - Revoke API key
    if (testApiKeyId) {
      console.log('\n4️⃣ Testing DELETE /api/settings/api-keys/[id] (Revoke API key)...')
      try {
        const response = await fetch(`http://localhost:3000/api/settings/api-keys/${testApiKeyId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        const data = await response.json()
        
        if (response.ok && data.success) {
          results.push({
            success: true,
            message: 'API key revoked successfully',
            data: data,
          })
          console.log('✅ API key revoked successfully')
        } else {
          results.push({
            success: false,
            message: 'Failed to revoke API key',
            error: data,
          })
          console.log('❌ Failed to revoke API key:', data)
        }
      } catch (error) {
        results.push({
          success: false,
          message: 'Error calling DELETE /api/settings/api-keys/[id]',
          error: error instanceof Error ? error.message : String(error),
        })
        console.log('❌ Error:', error)
      }
    }

    // Test 5: Verify revoked key is not in active list
    console.log('\n5️⃣ Testing GET /api/settings/api-keys (Verify revoked key not listed)...')
    try {
      const response = await fetch('http://localhost:3000/api/settings/api-keys', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()
      
      if (response.ok && data.success) {
        const apiKeys = data.data
        const revokedKey = apiKeys.find((key: any) => key.id === testApiKeyId)
        
        results.push({
          success: !revokedKey, // Success if revoked key is NOT found
          message: revokedKey ? 'Revoked key still appears in active list' : 'Revoked key correctly removed from active list',
          data: {
            totalKeys: apiKeys.length,
            revokedKeyFound: !!revokedKey,
          },
        })
        
        if (!revokedKey) {
          console.log('✅ Revoked key correctly removed from active list')
        } else {
          console.log('❌ Revoked key still appears in active list')
        }
      } else {
        results.push({
          success: false,
          message: 'Failed to verify revoked key removal',
          error: data,
        })
        console.log('❌ Failed to verify revoked key removal:', data)
      }
    } catch (error) {
      results.push({
        success: false,
        message: 'Error verifying revoked key removal',
        error: error instanceof Error ? error.message : String(error),
      })
      console.log('❌ Error:', error)
    }

    // Summary
    console.log('\n📊 Test Summary:')
    console.log('================')
    
    const successCount = results.filter(r => r.success).length
    const totalTests = results.length
    
    console.log(`✅ Passed: ${successCount}/${totalTests}`)
    console.log(`❌ Failed: ${totalTests - successCount}/${totalTests}`)
    
    if (successCount === totalTests) {
      console.log('\n🎉 All Super Admin API Keys endpoint tests passed!')
    } else {
      console.log('\n⚠️  Some tests failed. Check the details above.')
      
      // Show failed tests
      const failedTests = results.filter(r => !r.success)
      failedTests.forEach((test, index) => {
        console.log(`\nFailed Test ${index + 1}: ${test.message}`)
        if (test.error) {
          console.log('Error:', test.error)
        }
      })
    }

  } catch (error) {
    console.error('❌ Unexpected error during testing:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
if (require.main === module) {
  testSuperAdminAPIKeysEndpoints().catch(console.error)
}

export { testSuperAdminAPIKeysEndpoints }