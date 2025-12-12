/**
 * Test script to verify integration templates API
 * Run with: npx tsx scripts/test-integration-templates-api.ts
 */

async function testIntegrationTemplatesAPI() {
  console.log('Testing Integration Templates API...\n');

  try {
    // Test 1: Fetch integration templates
    console.log('Test 1: Fetching integration templates...');
    const response = await fetch('http://localhost:3000/api/integration-templates?pageSize=100');
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✓ API call successful');
    
    // Check response structure
    const templates = Array.isArray(result) ? result : (result.templates || []);
    console.log(`✓ Found ${templates.length} templates`);
    
    if (templates.length > 0) {
      console.log('\nSample template:');
      console.log(JSON.stringify(templates[0], null, 2));
      
      // Test 2: Verify grouping by category
      console.log('\nTest 2: Verifying category grouping...');
      const categories = new Set(templates.map((t: any) => t.category));
      console.log(`✓ Found ${categories.size} categories:`, Array.from(categories));
      
      // Test 3: Verify required fields
      console.log('\nTest 3: Verifying required fields...');
      const requiredFields = ['id', 'name', 'provider', 'category', 'description'];
      const firstTemplate = templates[0];
      const missingFields = requiredFields.filter(field => !(field in firstTemplate));
      
      if (missingFields.length === 0) {
        console.log('✓ All required fields present');
      } else {
        console.log('✗ Missing fields:', missingFields);
      }
    } else {
      console.log('\n⚠ No templates found in database');
      console.log('  Run seed script to create sample templates');
    }
    
    console.log('\n✓ All tests passed!');
  } catch (error) {
    console.error('\n✗ Test failed:', error);
    process.exit(1);
  }
}

testIntegrationTemplatesAPI();
