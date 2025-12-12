#!/usr/bin/env tsx

/**
 * Check available tenants for testing
 */

import { prisma } from '../lib/db'

async function checkTenants() {
  console.log('🔍 Checking available tenants...\n')
  
  try {
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        status: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    })

    console.log(`Found ${tenants.length} tenants:`)
    
    if (tenants.length === 0) {
      console.log('❌ No tenants found. Creating a test tenant...')
      
      // Create a test tenant
      const testTenant = await prisma.tenant.create({
        data: {
          id: 'test-tenant-' + Date.now(),
          name: 'Test Tenant for Admin API',
          deploymentModel: 'shared',
          status: 'active',
          subdomain: 'test-admin-api',
          tenantPortalUrl: 'http://localhost:3001'
        }
      })
      
      console.log(`✅ Created test tenant: ${testTenant.id} (${testTenant.name})`)
      return testTenant.id
    }
    
    for (const tenant of tenants) {
      console.log(`  • ${tenant.id} - ${tenant.name} (${tenant.deploymentModel}) - ${tenant.status}`)
    }
    
    // Return the first active tenant
    const activeTenant = tenants.find(t => t.status === 'active')
    if (activeTenant) {
      console.log(`\n✅ Using tenant for testing: ${activeTenant.id}`)
      return activeTenant.id
    } else {
      console.log('\n❌ No active tenants found')
      return null
    }
    
  } catch (error) {
    console.error('Error checking tenants:', error)
    return null
  } finally {
    await prisma.$disconnect()
  }
}

checkTenants().then(tenantId => {
  if (tenantId) {
    console.log(`\nTenant ID for testing: ${tenantId}`)
  }
})