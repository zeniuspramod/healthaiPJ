#!/usr/bin/env tsx

/**
 * Diagnose subdomain authentication issue
 * This script helps identify and resolve the "appollo" subdomain authentication problem
 */

async function diagnoseSubdomainAuthIssue() {
  console.log('🔍 Diagnosing Subdomain Authentication Issue\n')
  
  // Import Prisma dynamically to avoid module issues
  const { PrismaClient } = await import('@prisma/client')
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  })

  try {
    // 1. Check if super-admin portal is running and accessible
    console.log('1️⃣ Checking Super Admin API connectivity...')
    try {
      const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/by-subdomain/appollo`, {
        headers: {
          'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
        }
      })
      
      if (response.status === 404) {
        console.log('   ❌ Tenant "appollo" not found in super-admin portal')
      } else if (response.status === 200) {
        const tenant = await response.json()
        console.log('   ✅ Tenant "appollo" found:', tenant)
      } else {
        console.log(`   ❌ API returned status ${response.status}`)
      }
    } catch (error) {
      console.log('   ❌ Cannot connect to super-admin API:', error.message)
      console.log('   💡 Make sure super-admin portal is running on port 3000')
    }

    // 2. Check existing tenants in database
    console.log('\n2️⃣ Checking existing tenants in database...')
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        subdomain: true,
        deploymentModel: true,
        status: true
      }
    })
    
    if (tenants.length === 0) {
      console.log('   ❌ No tenants found in database')
    } else {
      console.log('   ✅ Found tenants:')
      tenants.forEach(tenant => {
        console.log(`      - ${tenant.name} (${tenant.id})`)
        console.log(`        Subdomain: ${tenant.subdomain || 'none'}`)
        console.log(`        Model: ${tenant.deploymentModel}`)
        console.log(`        Status: ${tenant.status}`)
        console.log('')
      })
    }

    // 3. Check for users that could be tenant administrators
    console.log('3️⃣ Checking for potential tenant administrators...')
    const users = await prisma.user.findMany({
      where: {
        role: {
          in: ['tenant_admin', 'admin', 'super_admin']
        }
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        tenantId: true,
        isActive: true
      }
    })
    
    if (users.length === 0) {
      console.log('   ❌ No admin users found')
    } else {
      console.log('   ✅ Found admin users:')
      users.forEach(user => {
        console.log(`      - ${user.email} (${user.firstName} ${user.lastName})`)
        console.log(`        Role: ${user.role}`)
        console.log(`        Tenant: ${user.tenantId || 'none'}`)
        console.log(`        Active: ${user.isActive}`)
        console.log('')
      })
    }

    // 4. Provide solution steps
    console.log('🔧 SOLUTION STEPS:')
    console.log('')
    
    const apolloTenant = tenants.find(t => t.subdomain === 'appollo')
    if (!apolloTenant) {
      console.log('Step 1: Create "appollo" tenant in super-admin portal')
      console.log('   1. Start super-admin portal: npm run dev (in super-admin-portal directory)')
      console.log('   2. Visit: http://localhost:3000')
      console.log('   3. Go to Tenants page')
      console.log('   4. Click "Create Tenant"')
      console.log('   5. Fill in:')
      console.log('      - Name: Apollo Hospital (or your preferred name)')
      console.log('      - Subdomain: appollo')
      console.log('      - Deployment Model: shared (recommended for testing)')
      console.log('   6. Click "Create Tenant"')
      console.log('')
    } else {
      console.log('✅ Step 1: Tenant "appollo" already exists')
      console.log('')
    }
    
    const apolloAdmin = users.find(u => u.tenantId === apolloTenant?.id && u.role === 'tenant_admin')
    if (!apolloAdmin) {
      console.log('Step 2: Create tenant administrator for "appollo" tenant')
      console.log('   1. In super-admin portal, go to tenant details for "appollo"')
      console.log('   2. Go to "Administrators" tab')
      console.log('   3. Click "Create Administrator"')
      console.log('   4. Fill in administrator details:')
      console.log('      - Email: admin@appollo.com (or your preferred email)')
      console.log('      - First Name: Admin')
      console.log('      - Last Name: User')
      console.log('      - Password: admin123 (or your preferred password)')
      console.log('   5. Click "Create Administrator"')
      console.log('')
    } else {
      console.log('✅ Step 2: Tenant administrator already exists')
      console.log(`   Email: ${apolloAdmin.email}`)
      console.log('')
    }
    
    console.log('Step 3: Test login')
    console.log('   1. Visit: http://appollo.localhost:3001/login')
    console.log('   2. Use the administrator credentials you created')
    console.log('   3. Login should work!')
    console.log('')
    
    console.log('Alternative: Test without subdomain')
    console.log('   1. Visit: http://localhost:3001/login')
    console.log('   2. Use any admin user credentials from the list above')
    console.log('   3. This bypasses subdomain authentication')
    console.log('')
    
    console.log('📋 Current Environment:')
    console.log(`   Super Admin API: ${process.env.SUPER_ADMIN_API_BASE_URL}`)
    console.log(`   Database: ${process.env.DATABASE_URL}`)
    console.log(`   Tenant Portal: http://localhost:3001`)
    console.log(`   Subdomain URL: http://appollo.localhost:3001`)

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

diagnoseSubdomainAuthIssue().catch(console.error)