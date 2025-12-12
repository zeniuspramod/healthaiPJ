#!/usr/bin/env tsx

/**
 * Test the parameter extraction fix
 */

// Simulate the context structure that withSuperAdmin creates
const mockContext = {
  params: Promise.resolve({ id: 'test-tenant-123' }),
  session: { user: { id: 'admin-123', role: 'super_admin' } }
}

async function testParameterExtraction() {
  console.log('🧪 Testing Parameter Extraction Fix...\n')

  // Test the old way (broken)
  console.log('❌ Old way (destructuring { params }):')
  try {
    // This would fail because params is a Promise
    const { params } = mockContext
    console.log('   params:', params)
    console.log('   This would fail because params is a Promise, not an object')
  } catch (error) {
    console.log('   Error:', error)
  }

  // Test the new way (fixed)
  console.log('\n✅ New way (await context.params):')
  try {
    const params = await mockContext.params
    const tenantId = params.id
    console.log('   params:', params)
    console.log('   tenantId:', tenantId)
    console.log('   ✅ Parameter extraction works correctly!')
  } catch (error) {
    console.log('   Error:', error)
  }

  // Validation test
  console.log('\n🔍 Validation Test:')
  const params = await mockContext.params
  const tenantId = params.id

  if (!tenantId) {
    console.log('   ❌ Tenant ID validation would fail')
  } else {
    console.log('   ✅ Tenant ID validation would pass')
    console.log(`   📝 Tenant ID: ${tenantId}`)
  }
}

testParameterExtraction().catch(console.error)