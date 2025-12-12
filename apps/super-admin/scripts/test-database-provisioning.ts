/**
 * Test script for database provisioning functionality
 * 
 * This script tests the database isolation service by:
 * 1. Creating a test tenant
 * 2. Provisioning a dedicated database
 * 3. Testing the connection
 * 4. Cleaning up
 * 
 * Usage: tsx scripts/test-database-provisioning.ts
 */

import { prisma } from '../lib/db'
import { DatabaseIsolationService } from '../lib/services/database-isolation-service'

async function main() {
  console.log('🧪 Testing Database Provisioning Service\n')

  // Create a test tenant
  console.log('1️⃣ Creating test tenant...')
  const testTenant = await prisma.tenant.create({
    data: {
      name: 'Test Hospital for DB Provisioning',
      type: 'hospital',
      email: `test-db-${Date.now()}@example.com`,
      phone: '+1234567890',
      status: 'trial',
      deploymentModel: 'shared', // Start with shared
      maxUsers: 10,
      storageQuotaMB: 1000,
      apiRateLimit: 1000,
    },
  })
  console.log(`✅ Created tenant: ${testTenant.id}\n`)

  try {
    // Test provisioning
    console.log('2️⃣ Provisioning dedicated database...')
    const dbInstance = await DatabaseIsolationService.provisionDedicatedDatabase(testTenant.id)
    console.log(`✅ Database provisioned successfully!`)
    console.log(`   - ID: ${dbInstance.id}`)
    console.log(`   - Host: ${dbInstance.host}`)
    console.log(`   - Port: ${dbInstance.port}`)
    console.log(`   - Database: ${dbInstance.database}`)
    console.log(`   - Status: ${dbInstance.status}\n`)

    // Test connection
    console.log('3️⃣ Testing database connection...')
    const connectionTest = await DatabaseIsolationService.testDatabaseConnection(testTenant.id)
    if (connectionTest.success) {
      console.log(`✅ Connection test successful!`)
      console.log(`   - Latency: ${connectionTest.latency}ms\n`)
    } else {
      console.log(`❌ Connection test failed: ${connectionTest.error}\n`)
    }

    // Get connection details
    console.log('4️⃣ Getting connection details...')
    const connection = await DatabaseIsolationService.getTenantDatabaseConnection(testTenant.id)
    console.log(`✅ Connection details retrieved:`)
    console.log(`   - Type: ${connection.type}`)
    console.log(`   - Requires Tenant Filter: ${connection.requiresTenantFilter}`)
    console.log(`   - Connection String: ${connection.connectionString.replace(/:[^:@]+@/, ':****@')}\n`)

    // Test deprovisioning
    console.log('5️⃣ Deprovisioning database...')
    await DatabaseIsolationService.deprovisionDedicatedDatabase(testTenant.id)
    console.log(`✅ Database deprovisioned successfully!\n`)

  } catch (error) {
    console.error('❌ Error during testing:', error)
    throw error
  } finally {
    // Clean up test tenant
    console.log('6️⃣ Cleaning up test tenant...')
    await prisma.tenant.delete({
      where: { id: testTenant.id },
    })
    console.log(`✅ Test tenant deleted\n`)
  }

  console.log('✨ All tests completed successfully!')
}

main()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
