import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function clearTestTenants() {
  console.log('🧹 Starting to clear test tenant data...\n')

  try {
    // Get all tenants
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    if (tenants.length === 0) {
      console.log('✅ No tenants found in the database.')
      return
    }

    console.log(`Found ${tenants.length} tenant(s):\n`)
    tenants.forEach((tenant, index) => {
      console.log(`${index + 1}. ${tenant.name} (${tenant.email})`)
      console.log(`   ID: ${tenant.id}`)
      console.log(`   Created: ${tenant.createdAt.toLocaleString()}\n`)
    })

    // Delete all tenants (cascade will handle related data)
    console.log('🗑️  Deleting all tenants and their related data...')
    
    const deleteResult = await prisma.tenant.deleteMany({})
    
    console.log(`✅ Successfully deleted ${deleteResult.count} tenant(s)`)
    console.log('\n📊 Related data automatically deleted (via cascade):')
    console.log('   - Subscriptions')
    console.log('   - Integration Assignments')
    console.log('   - Tenant Specialties')
    console.log('   - Tenant Activity Logs')
    console.log('   - Tenant Metrics')
    console.log('   - Database Instances')
    console.log('   - Database Backup Schedules')
    
    console.log('\n✨ Database cleanup completed successfully!')
    
  } catch (error) {
    console.error('❌ Error clearing test tenants:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
clearTestTenants()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
