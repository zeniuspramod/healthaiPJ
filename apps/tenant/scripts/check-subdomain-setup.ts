#!/usr/bin/env tsx

/**
 * Simple check for subdomain authentication setup
 */

async function checkSubdomainSetup() {
  console.log('🔍 Checking Subdomain Authentication Setup\n')
  
  // 1. Check environment variables
  console.log('1️⃣ Environment Variables:')
  console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? '✅ Set' : '❌ Missing'}`)
  console.log(`   SUPER_ADMIN_API_BASE_URL: ${process.env.SUPER_ADMIN_API_BASE_URL || '❌ Missing'}`)
  console.log(`   SUPER_ADMIN_API_KEY: ${process.env.SUPER_ADMIN_API_KEY ? '✅ Set' : '❌ Missing'}`)
  console.log('')

  // 2. Check super-admin API connectivity
  console.log('2️⃣ Super Admin API Connectivity:')
  try {
    const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/by-subdomain/appollo`, {
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
      }
    })
    
    console.log(`   Status: ${response.status}`)
    
    if (response.status === 404) {
      console.log('   ❌ Tenant "appollo" not found')
      console.log('   💡 You need to create this tenant in the super-admin portal')
    } else if (response.status === 200) {
      const tenant = await response.json()
      console.log('   ✅ Tenant "appollo" found!')
      console.log(`   Tenant ID: ${tenant.tenantId}`)
      console.log(`   Tenant Name: ${tenant.tenantName}`)
      console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    } else if (response.status === 500) {
      console.log('   ❌ Super-admin API error (500)')
      console.log('   💡 Check if super-admin portal is running properly')
    } else {
      console.log(`   ❌ Unexpected status: ${response.status}`)
    }
  } catch (error) {
    console.log('   ❌ Cannot connect to super-admin API')
    console.log(`   Error: ${error.message}`)
    console.log('   💡 Make sure super-admin portal is running on port 3000')
  }
  console.log('')

  // 3. Provide solution
  console.log('🔧 SOLUTION:')
  console.log('')
  console.log('To fix the "appollo" subdomain authentication:')
  console.log('')
  console.log('Option 1: Create the tenant (Recommended)')
  console.log('   1. Start super-admin portal:')
  console.log('      cd super-admin-portal')
  console.log('      npm run dev')
  console.log('   2. Visit: http://localhost:3000')
  console.log('   3. Create a new tenant with subdomain "appollo"')
  console.log('   4. Create a tenant administrator')
  console.log('   5. Then login at: http://appollo.localhost:3001')
  console.log('')
  console.log('Option 2: Use fallback authentication (Quick test)')
  console.log('   1. Visit: http://localhost:3001/login')
  console.log('   2. Try demo credentials:')
  console.log('      - admin@healthai.com / admin123')
  console.log('      - drsmith@healthai.com / doctor123')
  console.log('')
  console.log('Option 3: Use different subdomain')
  console.log('   1. Check what tenants exist in super-admin portal')
  console.log('   2. Use existing tenant subdomain: http://{subdomain}.localhost:3001')
  console.log('')
  
  console.log('📋 URLs:')
  console.log(`   Super Admin Portal: ${process.env.SUPER_ADMIN_API_BASE_URL}`)
  console.log(`   Tenant Portal: http://localhost:3001`)
  console.log(`   Subdomain Test: http://appollo.localhost:3001`)
}

checkSubdomainSetup().catch(console.error)