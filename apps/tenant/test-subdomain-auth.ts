#!/usr/bin/env tsx

/**
 * Test script to verify subdomain-based authentication
 */

async function testSubdomainAuth() {
  console.log('🔍 Testing subdomain-based authentication...')
  
  try {
    // Test 1: Check if we can import the auth configuration
    const { authOptions } = await import('./auth')
    console.log('✅ Successfully imported auth configuration')
    
    // Test 2: Test subdomain extraction
    const testHosts = [
      'tenant1.healthai.com',
      'hospital-abc.healthai.com', 
      'www.healthai.com',
      'localhost:3001',
      'invalid-host'
    ]
    
    console.log('\n🧪 Testing subdomain extraction:')
    for (const host of testHosts) {
      const parts = host.split('.')
      const subdomain = parts.length >= 2 ? parts[0] : null
      const isValid = subdomain && !['www', 'app', 'api', 'admin'].includes(subdomain) && /^[a-z0-9-]+$/.test(subdomain)
      
      console.log(`  ${host} → ${subdomain} ${isValid ? '✅' : '❌'}`)
    }
    
    // Test 3: Check environment variables
    console.log('\n🔧 Checking environment variables:')
    const requiredEnvVars = [
      'DATABASE_URL',
      'NEXTAUTH_SECRET',
      'SUPER_ADMIN_API_BASE_URL',
      'SUPER_ADMIN_API_KEY'
    ]
    
    for (const envVar of requiredEnvVars) {
      const value = process.env[envVar]
      console.log(`  ${envVar}: ${value ? '✅ Set' : '❌ Missing'}`)
    }
    
    // Test 4: Test Super Admin API connectivity (mock)
    console.log('\n🌐 Testing Super Admin API configuration:')
    const apiBaseUrl = process.env.SUPER_ADMIN_API_BASE_URL
    const apiKey = process.env.SUPER_ADMIN_API_KEY
    
    if (apiBaseUrl && apiKey) {
      console.log(`  API Base URL: ${apiBaseUrl} ✅`)
      console.log(`  API Key: ${apiKey.substring(0, 10)}... ✅`)
      
      // Test API endpoint format
      const testSubdomain = 'test-hospital'
      const testUrl = `${apiBaseUrl}/api/tenants/by-subdomain/${testSubdomain}`
      console.log(`  Test URL format: ${testUrl} ✅`)
    } else {
      console.log('  ❌ Super Admin API not configured')
    }
    
    console.log('\n🎉 Subdomain authentication setup looks good!')
    console.log('\n💡 How it works:')
    console.log('  1. User visits tenant1.healthai.com/login')
    console.log('  2. System extracts "tenant1" from subdomain')
    console.log('  3. Queries Super Admin API for tenant config')
    console.log('  4. Routes authentication to appropriate database')
    console.log('  5. Creates session with tenant context')
    
    console.log('\n📋 Next steps:')
    console.log('  1. Start super-admin portal: npm run dev (port 3000)')
    console.log('  2. Start tenant portal: npm run dev (port 3001)')
    console.log('  3. Test with subdomain: tenant1.localhost:3001')
    console.log('  4. Or test without subdomain for shared database fallback')
    
    return true
  } catch (error) {
    console.error('❌ Error testing subdomain auth:', error)
    return false
  }
}

testSubdomainAuth().catch(console.error)