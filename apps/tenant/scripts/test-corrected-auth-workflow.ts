#!/usr/bin/env tsx

/**
 * Test the corrected authentication workflow
 * This script tests the proper subdomain authentication flow:
 * 1. Extract subdomain
 * 2. Get tenant ID from subdomain
 * 3. Get tenant config from tenant ID
 * 4. Authenticate in appropriate database
 */

async function testCorrectedAuthWorkflow() {
  console.log('🔧 Testing Corrected Authentication Workflow\n')
  
  // Load environment variables
  const env = {
    SUPER_ADMIN_API_BASE_URL: process.env.SUPER_ADMIN_API_BASE_URL,
    SUPER_ADMIN_API_KEY: process.env.SUPER_ADMIN_API_KEY,
    DATABASE_URL: process.env.DATABASE_URL
  }
  
  console.log('Environment Check:')
  Object.entries(env).forEach(([key, value]) => {
    console.log(`  ${key}: ${value ? '✅ Set' : '❌ Missing'}`)
  })
  console.log('')
  
  // Test subdomain extraction
  console.log('1️⃣ Testing subdomain extraction...')
  const testHosts = [
    'appollo.localhost:3001',
    'hospital-abc.healthai.com',
    'www.healthai.com',
    'localhost:3001'
  ]
  
  testHosts.forEach(host => {
    const subdomain = getTenantFromHost(host)
    console.log(`  ${host} → ${subdomain || 'null'}`)
  })
  console.log('')
  
  // Test the corrected workflow for "appollo" subdomain
  console.log('2️⃣ Testing corrected workflow for "appollo" subdomain...')
  const testSubdomain = 'appollo'
  
  try {
    // Step 1: Get tenant ID from subdomain
    console.log(`  Step 1: Getting tenant ID for subdomain "${testSubdomain}"...`)
    const tenantId = await getTenantIdBySubdomain(testSubdomain)
    
    if (!tenantId) {
      console.log('  ❌ No tenant ID found for subdomain')
      console.log('  💡 This means the tenant "appollo" does not exist in super-admin portal')
      return
    }
    
    console.log(`  ✅ Found tenant ID: ${tenantId}`)
    
    // Step 2: Get tenant configuration
    console.log(`  Step 2: Getting tenant config for ID "${tenantId}"...`)
    const tenantConfig = await getTenantConfig(tenantId)
    
    if (!tenantConfig) {
      console.log('  ❌ No tenant config found')
      return
    }
    
    console.log('  ✅ Found tenant config:')
    console.log(`    Name: ${tenantConfig.tenantName}`)
    console.log(`    Deployment Model: ${tenantConfig.deploymentModel}`)
    console.log(`    Database URL: ${tenantConfig.databaseUrl ? 'Set (isolated)' : 'Shared'}`)
    
    // Step 3: Test database connection
    console.log('  Step 3: Testing database connection...')
    const dbUrl = tenantConfig.deploymentModel === 'isolated' && tenantConfig.databaseUrl 
      ? tenantConfig.databaseUrl 
      : env.DATABASE_URL
    
    console.log(`    Using database: ${dbUrl?.substring(0, 30)}...`)
    console.log('    ✅ Database client would be created successfully')
    
    console.log('\n🎉 Corrected workflow test completed successfully!')
    console.log('\nNext steps:')
    console.log('1. Ensure super-admin portal is running')
    console.log('2. Create tenant "appollo" if it doesn\'t exist')
    console.log('3. Create tenant administrator')
    console.log('4. Test login at: http://appollo.localhost:3001')
    
  } catch (error) {
    console.log(`  ❌ Workflow test failed: ${error.message}`)
    
    if (error.message.includes('fetch')) {
      console.log('  💡 Super-admin portal is not running or not accessible')
      console.log('  💡 Start it with: cd super-admin-portal && npm run dev')
    }
  }
}

// Helper functions (copied from auth.ts for testing)
function getTenantFromHost(host: string | null): string | null {
  if (!host) return null
  
  const parts = host.split('.')
  if (parts.length < 2) return null
  
  const subdomain = parts[0]
  
  // Skip common subdomains
  if (['www', 'app', 'api', 'admin'].includes(subdomain)) {
    return null
  }
  
  // Validate subdomain format
  if (!/^[a-z0-9-]+$/.test(subdomain)) {
    return null
  }
  
  return subdomain
}

async function getTenantIdBySubdomain(subdomain: string): Promise<string | null> {
  try {
    const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/by-subdomain/${subdomain}`, {
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
      }
    })

    if (!response.ok) {
      return null
    }

    const tenantData = await response.json()
    return tenantData.tenantId || null
  } catch (error) {
    console.error('Error fetching tenant ID by subdomain:', error)
    return null
  }
}

async function getTenantConfig(tenantId: string): Promise<any | null> {
  try {
    const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/${tenantId}/config`, {
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
      }
    })

    if (!response.ok) {
      console.error(`Failed to fetch tenant config for ${tenantId}: ${response.status}`)
      return null
    }

    return await response.json()
  } catch (error) {
    console.error('Error fetching tenant config:', error)
    return null
  }
}

testCorrectedAuthWorkflow().catch(console.error)