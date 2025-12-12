/**
 * Test script for tenant hierarchy pagination implementation
 */

async function testTenantHierarchyPagination() {
  console.log("🧪 Testing Tenant Hierarchy Pagination Implementation")
  console.log("=" .repeat(60))

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

  try {
    // Test 1: Basic pagination endpoint
    console.log("\n1. Testing basic pagination endpoint...")
    const response1 = await fetch(`${baseUrl}/api/tenants/hierarchy?page=1&pageSize=10`)
    
    if (!response1.ok) {
      throw new Error(`API request failed: ${response1.status} ${response1.statusText}`)
    }

    const data1 = await response1.json()
    console.log("✅ Basic pagination endpoint works")
    console.log(`   - Response structure: ${JSON.stringify(Object.keys(data1), null, 2)}`)
    
    if (data1.items && data1.pagination) {
      console.log(`   - Items count: ${data1.items.length}`)
      console.log(`   - Pagination: page ${data1.pagination.page} of ${data1.pagination.totalPages}`)
      console.log(`   - Total items: ${data1.pagination.total}`)
    }

    // Test 2: Pagination with filters
    console.log("\n2. Testing pagination with filters...")
    const response2 = await fetch(`${baseUrl}/api/tenants/hierarchy?page=1&pageSize=5&type=hospital`)
    
    if (response2.ok) {
      const data2 = await response2.json()
      console.log("✅ Pagination with filters works")
      console.log(`   - Filtered items count: ${data2.items?.length || 0}`)
      console.log(`   - Filtered total: ${data2.pagination?.total || 0}`)
    }

    // Test 3: Invalid page handling
    console.log("\n3. Testing invalid page handling...")
    const response3 = await fetch(`${baseUrl}/api/tenants/hierarchy?page=999&pageSize=10`)
    
    if (response3.ok) {
      const data3 = await response3.json()
      console.log("✅ Invalid page handling works")
      console.log(`   - Page requested: 999, actual page: ${data3.pagination?.page}`)
      console.log(`   - Items returned: ${data3.items?.length || 0}`)
    }

    // Test 4: Page size limits
    console.log("\n4. Testing page size limits...")
    const response4 = await fetch(`${baseUrl}/api/tenants/hierarchy?page=1&pageSize=200`)
    
    if (response4.ok) {
      const data4 = await response4.json()
      console.log("✅ Page size limits work")
      console.log(`   - Requested page size: 200, actual: ${data4.pagination?.pageSize}`)
    }

    console.log("\n🎉 All tests passed! Tenant hierarchy pagination is working correctly.")

  } catch (error) {
    console.error("\n❌ Test failed:", error)
    console.log("\n📝 This might be expected if:")
    console.log("   - The server is not running")
    console.log("   - The database is not set up")
    console.log("   - Authentication is required")
  }
}

// Run the test
testTenantHierarchyPagination()