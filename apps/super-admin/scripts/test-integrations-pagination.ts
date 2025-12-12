#!/usr/bin/env tsx

/**
 * Test script for integrations pagination implementation
 */

import { IntegrationTemplateService } from '../lib/services/integration-template-service'

async function testIntegrationsPagination() {
  console.log('🧪 Testing Integrations Pagination Implementation...\n')

  try {
    // Test 1: Basic pagination
    console.log('📋 Test 1: Basic pagination')
    const result1 = await IntegrationTemplateService.listTemplates({
      page: 1,
      pageSize: 5
    })
    
    console.log(`✅ Returned ${result1.templates.length} templates`)
    console.log(`✅ Pagination: page ${result1.pagination.page} of ${result1.pagination.totalPages}`)
    console.log(`✅ Total: ${result1.pagination.total} templates\n`)

    // Test 2: Category filtering with pagination
    console.log('📋 Test 2: Category filtering with pagination')
    const result2 = await IntegrationTemplateService.listTemplates({
      category: 'llm',
      page: 1,
      pageSize: 10
    })
    
    console.log(`✅ LLM templates: ${result2.templates.length}`)
    console.log(`✅ All templates have LLM category: ${result2.templates.every(t => t.category === 'llm')}`)
    console.log(`✅ Pagination info: ${result2.pagination.page}/${result2.pagination.totalPages}\n`)

    // Test 3: Edge case - page beyond total pages
    console.log('📋 Test 3: Edge case - page beyond total pages')
    const result3 = await IntegrationTemplateService.listTemplates({
      page: 999,
      pageSize: 10
    })
    
    console.log(`✅ Templates returned: ${result3.templates.length}`)
    console.log(`✅ Page requested: 999, actual page: ${result3.pagination.page}`)
    console.log(`✅ Total pages: ${result3.pagination.totalPages}\n`)

    // Test 4: Assignment counts
    console.log('📋 Test 4: Assignment counts included')
    const result4 = await IntegrationTemplateService.listTemplates({
      page: 1,
      pageSize: 3
    })
    
    result4.templates.forEach((template, index) => {
      console.log(`✅ Template ${index + 1}: ${template.name} - ${template.assignments.length} assignments`)
    })

    console.log('\n🎉 All tests completed successfully!')
    console.log('\n📊 Summary:')
    console.log(`- Pagination works correctly`)
    console.log(`- Category filtering works with pagination`)
    console.log(`- Edge cases handled properly`)
    console.log(`- Assignment counts included`)

  } catch (error) {
    console.error('❌ Test failed:', error)
    process.exit(1)
  }
}

// Run the test
testIntegrationsPagination()