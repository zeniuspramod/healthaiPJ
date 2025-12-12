#!/usr/bin/env tsx

/**
 * Test script to verify enhanced email configuration API functionality
 */

async function testEnhancedEmailAPI() {
  console.log('🧪 Testing Enhanced Email Configuration API...\n')
  
  const baseUrl = 'http://localhost:3000'
  
  try {
    // Test 1: GET endpoint - retrieve current configuration
    console.log('1️⃣ Testing GET /api/settings/email-config...')
    
    const getResponse = await fetch(`${baseUrl}/api/settings/email-config`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
    if (getResponse.ok) {
      const getData = await getResponse.json()
      console.log(`   Status: ${getResponse.status}`)
      console.log(`   Success: ${getData.success}`)
      if (getData.config) {
        console.log(`   Config ID: ${getData.config.id}`)
        console.log(`   Provider: ${getData.config.provider}`)
        console.log(`   From email: ${getData.config.fromEmail}`)
      }
      if (getData.status) {
        console.log(`   Status - Configured: ${getData.status.configured}`)
        console.log(`   Status - Complete: ${getData.status.complete}`)
        console.log(`   Status - Tested: ${getData.status.tested}`)
      }
    } else {
      console.log(`   Error: ${getResponse.status} ${getResponse.statusText}`)
      const errorData = await getResponse.json().catch(() => ({}))
      console.log(`   Error details:`, errorData)
    }
    
    console.log('\n✅ Enhanced email API tests completed!')
    
  } catch (error) {
    console.error('❌ Enhanced email API test failed:', error)
  }
}

testEnhancedEmailAPI().catch(console.error)