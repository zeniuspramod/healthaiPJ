#!/usr/bin/env tsx

/**
 * Test API key generation UI functionality
 */

async function testAPIKeyGenerationUI() {
  console.log('🔧 Testing API Key Generation UI\n')
  
  // Test API key generation endpoint
  console.log('1️⃣ Testing API key generation endpoint...')
  try {
    const response = await fetch('http://localhost:3000/api/settings/api-keys', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        label: 'Test API Key',
      }),
    })
    
    if (!response.ok) {
      console.log(`   ❌ API returned status ${response.status}`)
      const error = await response.text()
      console.log(`   Error: ${error}`)
    } else {
      const data = await response.json()
      console.log('   ✅ API key generated successfully')
      console.log(`   Key ID: ${data.apiKey.keyId}`)
      console.log(`   Key length: ${data.apiKey.key.length} characters`)
      console.log(`   Key preview: ${data.apiKey.key.substring(0, 10)}...`)
      
      // Test if key is properly formatted
      if (data.apiKey.key && data.apiKey.key.length > 20) {
        console.log('   ✅ Key appears to be properly formatted')
      } else {
        console.log('   ❌ Key appears to be malformed')
      }
    }
  } catch (error) {
    console.log('   ❌ Failed to connect to API')
    console.log(`   Error: ${error.message}`)
    console.log('   💡 Make sure super-admin portal is running on port 3000')
  }
  
  console.log('')
  
  // Test API key listing endpoint
  console.log('2️⃣ Testing API key listing endpoint...')
  try {
    const response = await fetch('http://localhost:3000/api/settings/api-keys')
    
    if (!response.ok) {
      console.log(`   ❌ API returned status ${response.status}`)
    } else {
      const data = await response.json()
      console.log('   ✅ API keys listed successfully')
      console.log(`   Number of keys: ${data.apiKeys?.length || 0}`)
      
      if (data.apiKeys && data.apiKeys.length > 0) {
        const key = data.apiKeys[0]
        console.log(`   Sample key ID: ${key.id}`)
        console.log(`   Sample key label: ${key.label || 'No label'}`)
        console.log(`   Sample key status: ${key.isActive ? 'Active' : 'Inactive'}`)
      }
    }
  } catch (error) {
    console.log('   ❌ Failed to connect to API')
    console.log(`   Error: ${error.message}`)
  }
  
  console.log('')
  console.log('🔧 UI Issues to Check:')
  console.log('1. API key visibility in dialog - should show full key by default')
  console.log('2. Copy button functionality - should copy to clipboard')
  console.log('3. Button colors - should be orange (#FF6B35)')
  console.log('4. Key masking toggle - should work properly')
  console.log('')
  console.log('💡 If issues persist:')
  console.log('- Check browser console for JavaScript errors')
  console.log('- Verify clipboard API permissions')
  console.log('- Test in different browsers')
}

testAPIKeyGenerationUI().catch(console.error)