/**
 * Check Tenant Schema
 * 
 * This script checks what fields are actually available in the current Tenant model
 */

import { prisma } from '../lib/db'

async function checkTenantSchema() {
  console.log('🔍 Checking Tenant Schema')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064' // From your screenshot

  try {
    // Try to get a tenant with minimal fields first
    console.log('\n📋 Step 1: Getting tenant with basic fields')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true
      }
    })

    if (!tenant) {
      console.log('❌ Tenant not found')
      return
    }

    console.log(`✅ Tenant: ${tenant.name}`)
    console.log(`   ID: ${tenant.id}`)

    // Try to get all fields to see what's available
    console.log('\n📋 Step 2: Getting tenant with all available fields')
    const fullTenant = await prisma.tenant.findUnique({
      where: { id: tenantId }
    })

    if (fullTenant) {
      console.log('✅ Available fields in tenant:')
      Object.keys(fullTenant).forEach(key => {
        const value = (fullTenant as any)[key]
        console.log(`   ${key}: ${typeof value} ${value !== null && value !== undefined ? `(${String(value).substring(0, 50)}${String(value).length > 50 ? '...' : ''})` : '(null/undefined)'}`)
      })
    }

    console.log('\n🎉 Schema Check Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Schema check failed:', error)
    throw error
  }
}

// Run the check
checkTenantSchema()
  .then(() => {
    console.log('\n✅ Schema check completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Schema check failed:', error)
    process.exit(1)
  })