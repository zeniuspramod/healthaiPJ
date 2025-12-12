/**
 * Test Password API Endpoint
 * 
 * This script tests the password API endpoint to ensure it works correctly
 */

import { NextRequest } from 'next/server'

async function testPasswordApiEndpoint() {
  const testTenantId = 'cmj03fana001dqlnl4xc713uk'
  const testUserId = '0f9e47f1-42bd-40de-aebe-d5d994e5165a' // From previous test

  console.log('🔍 Testing Password API Endpoint')
  console.log('================================')
  console.log(`Tenant ID: ${testTenantId}`)
  console.log(`User ID: ${testUserId}`)
  console.log('')

  try {
    // Test the API endpoint directly
    const url = `http://localhost:3002/api/tenants/${testTenantId}/admins/${testUserId}/password`
    
    console.log('1. Testing GET request to password endpoint...')
    console.log(`URL: ${url}`)
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })

    console.log(`Response Status: ${response.status}`)
    console.log(`Response Status Text: ${response.statusText}`)

    if (response.ok) {
      const data = await response.json()
      console.log('✅ API Response:')
      console.log(JSON.stringify(data, null, 2))
      
      if (data.hasTemporaryPassword) {
        console.log('✅ Temporary password is available!')
        console.log(`Password: ${data.temporaryPassword}`)
        console.log(`Expires: ${data.passwordExpiresAt}`)
        console.log(`Is Expired: ${data.isExpired}`)
      } else {
        console.log('ℹ️  No temporary password available')
      }
    } else {
      const errorData = await response.json()
      console.log('❌ API Error:')
      console.log(JSON.stringify(errorData, null, 2))
    }

  } catch (error) {
    console.error('❌ Error testing API endpoint:', error)
    
    if (error instanceof Error) {
      console.error('Error details:', error.message)
    }
  }
}

// Run the test
testPasswordApiEndpoint().catch(console.error)