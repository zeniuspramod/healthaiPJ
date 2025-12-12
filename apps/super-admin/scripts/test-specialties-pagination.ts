/**
 * Test script to verify specialties pagination API
 */

async function testSpecialtiesPagination() {
  const baseUrl = 'http://localhost:3000'
  
  console.log('🧪 Testing Specialties Pagination API...\n')

  try {
    // Test 1: Basic pagination
    console.log('1. Testing basic pagination...')
    const response1 = await fetch(`${baseUrl}/api/specialties?page=1&pageSize=5`)
    
    if (!response1.ok) {
      console.log(`❌ Basic pagination failed: ${response1.status}`)
      return
    }
    
    const data1 = await response1.json()
    console.log(`✅ Basic pagination successful`)
    console.log(`   - Returned ${data1.specialties?.length || data1.length} specialties`)
    
    if (data1.pagination) {
      console.log(`   - Page: ${data1.pagination.page}`)
      console.log(`   - Total: ${data1.pagination.total}`)
      console.log(`   - Total Pages: ${data1.pagination.totalPages}`)
    }

    // Test 2: Search functionality
    console.log('\n2. Testing search functionality...')
    const response2 = await fetch(`${baseUrl}/api/specialties?search=cardio&page=1&pageSize=10`)
    
    if (!response2.ok) {
      console.log(`❌ Search failed: ${response2.status}`)
      return
    }
    
    const data2 = await response2.json()
    console.log(`✅ Search successful`)
    console.log(`   - Found ${data2.specialties?.length || data2.length} specialties matching 'cardio'`)

    // Test 3: Non-paginated (backward compatibility)
    console.log('\n3. Testing backward compatibility (no pagination params)...')
    const response3 = await fetch(`${baseUrl}/api/specialties`)
    
    if (!response3.ok) {
      console.log(`❌ Backward compatibility failed: ${response3.status}`)
      return
    }
    
    const data3 = await response3.json()
    console.log(`✅ Backward compatibility successful`)
    console.log(`   - Returned ${data3.length} specialties (array format)`)

    console.log('\n🎉 All tests passed!')

  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

// Run the test
testSpecialtiesPagination()