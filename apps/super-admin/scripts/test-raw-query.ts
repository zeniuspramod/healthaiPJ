/**
 * Test Raw Query
 * 
 * Tests raw queries to see what works
 */

import { prisma } from '../lib/db'

async function testRawQuery() {
  console.log('🧪 Testing Raw Query')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Test 1: Simple query
    console.log('\n📋 Test 1: Simple query for tenant name')
    const result1 = await prisma.$queryRaw`
      SELECT name FROM tenants WHERE id = ${tenantId}
    ` as any[]
    
    console.log(`✅ Result 1:`, result1)

    // Test 2: Query for deployment model
    console.log('\n📋 Test 2: Query for deployment model')
    const result2 = await prisma.$queryRaw`
      SELECT "deploymentModel" FROM tenants WHERE id = ${tenantId}
    ` as any[]
    
    console.log(`✅ Result 2:`, result2)

    // Test 3: Query for database password
    console.log('\n📋 Test 3: Query for database password')
    const result3 = await prisma.$queryRaw`
      SELECT "databasePassword" FROM tenants WHERE id = ${tenantId}
    ` as any[]
    
    console.log(`✅ Result 3:`, result3)

    // Test 4: Combined query
    console.log('\n📋 Test 4: Combined query')
    const result4 = await prisma.$queryRaw`
      SELECT "deploymentModel", "databasePassword" FROM tenants WHERE id = ${tenantId}
    ` as any[]
    
    console.log(`✅ Result 4:`, result4)

    console.log('\n🎉 Raw Query Test Completed!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Raw query test failed:', error)
    throw error
  }
}

// Run the test
testRawQuery()
  .then(() => {
    console.log('\n✅ Raw query test completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Raw query test failed:', error)
    process.exit(1)
  })