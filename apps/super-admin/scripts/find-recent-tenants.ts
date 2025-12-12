/**
 * Find Recent Tenants
 * 
 * This script finds the most recently created tenants to identify the new one
 */

import { prisma } from '../lib/db'

async function findRecentTenants() {
  console.log('🔍 Finding Recent Tenants')
  console.log('============================================================')

  try {
    // Get the 5 most recent tenants
    const tenants = await prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        databaseInstance: true,
      },
    })

    console.log(`\n📋 Found ${tenants.length} recent tenants:`)
    
    for (const tenant of tenants) {
      console.log(`\n   📋 Tenant: ${tenant.name}`)
      console.log(`      ID: ${tenant.id}`)
      console.log(`      Deployment Model: ${tenant.deploymentModel}`)
      console.log(`      Timezone: ${tenant.timezone || 'Not set'}`)
      console.log(`      Database Name: ${tenant.databaseName || 'Not set'}`)
      console.log(`      Database Username: ${tenant.databaseUsername || 'Not set'}`)
      console.log(`      Has Database Instance: ${tenant.databaseInstance ? 'Yes' : 'No'}`)
      console.log(`      Created: ${tenant.createdAt}`)
    }

    console.log('\n🎉 Recent Tenants Found!')

  } catch (error) {
    console.error('❌ Search failed:', error)
    throw error
  }
}

// Run the search
findRecentTenants()
  .then(() => {
    console.log('\n✅ Search completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Search failed:', error)
    process.exit(1)
  })