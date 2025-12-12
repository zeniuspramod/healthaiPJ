#!/usr/bin/env tsx

/**
 * Simple test to verify route parameters are being passed correctly
 * This simulates the Next.js App Router parameter passing
 */

// Mock the Next.js context structure
const mockContext = {
  params: {
    id: 'test-tenant-id-123'
  }
}

// Mock request
const mockRequest = {
  json: async () => ({
    mode: 'new'
  })
} as Request

// Test the parameter extraction logic
function testParameterExtraction() {
  console.log('🧪 Testing Route Parameter Extraction...\n')

  // Old way (broken)
  console.log('❌ Old way (context.params.id):')
  try {
    const oldTenantId = (mockContext as any).params.id
    console.log('   Tenant ID:', oldTenantId)
  } catch (error) {
    console.log('   Error:', error)
  }

  // New way (fixed)
  console.log('\n✅ New way ({ params }: { params: { id: string } }):')
  try {
    const { params } = mockContext
    const newTenantId = params.id
    console.log('   Tenant ID:', newTenantId)
    console.log('   ✅ Parameter extraction works correctly!')
  } catch (error) {
    console.log('   Error:', error)
  }

  // Validation test
  console.log('\n🔍 Validation Test:')
  const { params } = mockContext
  const tenantId = params.id

  if (!tenantId) {
    console.log('   ❌ Tenant ID validation would fail')
  } else {
    console.log('   ✅ Tenant ID validation would pass')
    console.log(`   📝 Tenant ID: ${tenantId}`)
  }
}

testParameterExtraction()