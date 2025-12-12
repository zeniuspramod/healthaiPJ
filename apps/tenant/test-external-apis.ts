/**
 * Integration test for external API endpoints
 * 
 * This script tests the external API endpoints to ensure they work correctly
 * with proper authentication and return expected data structures.
 */

import { createHash } from 'crypto'

const BASE_URL = 'http://localhost:3001'
const TEST_API_KEY = 'test-super-admin-key'

/**
 * Test the usage metrics endpoint
 */
async function testUsageMetrics() {
  console.log('Testing /api/external/metrics/usage...')
  
  try {
    const response = await fetch(`${BASE_URL}/api/external/metrics/usage`, {
      headers: {
        'Authorization': `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json',
      }
    })

    console.log(`Status: ${response.status}`)
    
    if (response.ok) {
      const data = await response.json()
      console.log('Response:', JSON.stringify(data, null, 2))
      
      // Validate response structure
      if (data.success && data.data) {
        const metrics = data.data
        const requiredFields = ['activeUsers', 'totalUsers', 'storageUsedMB', 'apiCallsToday', 'lastActivityAt']
        const hasAllFields = requiredFields.every(field => field in metrics)
        
        if (hasAllFields) {
          console.log('✅ Usage metrics endpoint working correctly')
        } else {
          console.log('❌ Missing required fields in response')
        }
      } else {
        console.log('❌ Invalid response structure')
      }
    } else {
      const error = await response.json()
      console.log('Error:', error)
    }
  } catch (error) {
    console.log('❌ Request failed:', error)
  }
  
  console.log('')
}

/**
 * Test the analytics endpoint
 */
async function testAnalytics() {
  console.log('Testing /api/external/metrics/analytics...')
  
  try {
    const response = await fetch(`${BASE_URL}/api/external/metrics/analytics`, {
      headers: {
        'Authorization': `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json',
      }
    })

    console.log(`Status: ${response.status}`)
    
    if (response.ok) {
      const data = await response.json()
      console.log('Response structure:', Object.keys(data))
      
      // Validate response structure
      if (data.success && data.data) {
        const analytics = data.data
        const requiredSections = ['appointments', 'patients', 'admissions', 'prescriptions', 'labOrders', 'surgeries']
        const hasAllSections = requiredSections.every(section => section in analytics)
        
        if (hasAllSections) {
          console.log('✅ Analytics endpoint working correctly')
          console.log('Sample data:', {
            appointments: analytics.appointments,
            patients: analytics.patients
          })
        } else {
          console.log('❌ Missing required sections in response')
        }
      } else {
        console.log('❌ Invalid response structure')
      }
    } else {
      const error = await response.json()
      console.log('Error:', error)
    }
  } catch (error) {
    console.log('❌ Request failed:', error)
  }
  
  console.log('')
}

/**
 * Test the health endpoint
 */
async function testHealth() {
  console.log('Testing /api/external/metrics/health...')
  
  try {
    const response = await fetch(`${BASE_URL}/api/external/metrics/health`, {
      headers: {
        'Authorization': `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json',
      }
    })

    console.log(`Status: ${response.status}`)
    
    if (response.ok || response.status === 503) { // 503 is acceptable for degraded health
      const data = await response.json()
      console.log('Health status:', data.data?.status)
      
      // Validate response structure
      if (data.success !== false && data.data) {
        const health = data.data
        const requiredFields = ['status', 'lastActivity', 'errors', 'performance', 'services', 'metadata']
        const hasAllFields = requiredFields.every(field => field in health)
        
        if (hasAllFields) {
          console.log('✅ Health endpoint working correctly')
          console.log('Services status:', health.services)
        } else {
          console.log('❌ Missing required fields in response')
        }
      } else {
        console.log('❌ Invalid response structure')
      }
    } else {
      const error = await response.json()
      console.log('Error:', error)
    }
  } catch (error) {
    console.log('❌ Request failed:', error)
  }
  
  console.log('')
}

/**
 * Test authentication failure
 */
async function testAuthFailure() {
  console.log('Testing authentication failure...')
  
  try {
    const response = await fetch(`${BASE_URL}/api/external/metrics/usage`, {
      headers: {
        'Content-Type': 'application/json',
      }
    })

    console.log(`Status: ${response.status}`)
    
    if (response.status === 401) {
      const error = await response.json()
      console.log('✅ Authentication properly rejected')
      console.log('Error code:', error.error?.code)
    } else {
      console.log('❌ Expected 401 status for unauthenticated request')
    }
  } catch (error) {
    console.log('❌ Request failed:', error)
  }
  
  console.log('')
}

/**
 * Main test function
 */
async function runTests() {
  console.log('🧪 Testing External API Endpoints')
  console.log('================================\n')
  
  // Test authentication failure first
  await testAuthFailure()
  
  // Test all endpoints with valid authentication
  await testUsageMetrics()
  await testAnalytics()
  await testHealth()
  
  console.log('✅ All tests completed!')
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(console.error)
}

export { runTests }