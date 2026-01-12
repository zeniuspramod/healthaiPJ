/**
 * Test Auth Gateway Callback Simulation
 * Creates a session and tests the callback URL
 */

import fetch from 'node-fetch'

async function testCallback() {
    console.log('=== Testing Auth Gateway Callback ===\n')

    // Create a test session token (this would normally be done by Auth Gateway)
    const testToken = 'test-token-' + Date.now()
    
    console.log(`1. Testing callback with token: ${testToken}`)
    
    try {
        // Test the callback endpoint
        const callbackUrl = `http://localhost:3001/api/auth/callback?token=${testToken}`
        console.log(`2. Making request to: ${callbackUrl}`)
        
        const response = await fetch(callbackUrl, {
            method: 'GET',
            redirect: 'manual' // Don't follow redirects automatically
        })
        
        console.log(`3. Response status: ${response.status}`)
        console.log(`4. Response headers:`)
        for (const [key, value] of response.headers.entries()) {
            console.log(`   ${key}: ${value}`)
        }
        
        if (response.status === 307 || response.status === 302) {
            const location = response.headers.get('location')
            console.log(`5. Redirect location: ${location}`)
        }
        
        const body = await response.text()
        console.log(`6. Response body: ${body}`)
        
    } catch (error) {
        console.error('Error testing callback:', error)
    }
}

testCallback()