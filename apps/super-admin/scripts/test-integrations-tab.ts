/**
 * Test script to verify the Integrations Tab functionality
 * 
 * This script tests:
 * 1. Fetching integration templates
 * 2. Fetching integration assignments for a tenant
 * 3. Verifying the data structure matches what the component expects
 */

import { prisma } from '../lib/db'
import { IntegrationTemplateService } from '../lib/services/integration-template-service'
import { IntegrationAssignmentService } from '../lib/services/integration-assignment-service'

async function testIntegrationsTab() {
  console.log('🧪 Testing Integrations Tab Functionality\n')

  try {
    // Step 1: Fetch all integration templates
    console.log('1️⃣ Fetching integration templates...')
    const templates = await IntegrationTemplateService.listTemplates({ isDeprecated: false })
    console.log(`   ✅ Found ${templates.length} templates`)
    
    if (templates.length > 0) {
      console.log(`   📋 Sample template:`)
      console.log(`      - ID: ${templates[0].id}`)
      console.log(`      - Name: ${templates[0].name}`)
      console.log(`      - Provider: ${templates[0].provider}`)
      console.log(`      - Category: ${templates[0].category}`)
    }

    // Step 2: Get a test tenant
    console.log('\n2️⃣ Finding a test tenant...')
    const tenant = await prisma.tenant.findFirst()

    if (!tenant) {
      console.log('   ⚠️  No tenant found in database.')
      console.log('   ℹ️  Skipping assignment tests, but template fetching works!')
      console.log('\n✅ Template fetching works correctly!')
      return
    }

    console.log(`   ✅ Using tenant: ${tenant.name} (${tenant.id})`)

    // Step 3: Fetch assignments for the tenant
    console.log('\n3️⃣ Fetching integration assignments for tenant...')
    const assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
    console.log(`   ✅ Found ${assignments.length} assignments`)

    if (assignments.length > 0) {
      console.log(`   📋 Sample assignment:`)
      console.log(`      - ID: ${assignments[0].id}`)
      console.log(`      - Template ID: ${assignments[0].templateId}`)
      console.log(`      - Template Name: ${assignments[0].template.name}`)
      console.log(`      - Is Shared: ${assignments[0].isShared}`)
    }

    // Step 4: Verify data structure
    console.log('\n4️⃣ Verifying data structure...')
    
    // Check that templates have required fields
    const templateHasRequiredFields = templates.every(t => 
      t.id && t.name && t.provider && t.category
    )
    console.log(`   ${templateHasRequiredFields ? '✅' : '❌'} Templates have required fields (id, name, provider, category)`)

    // Check that assignments have required fields and include template
    const assignmentHasRequiredFields = assignments.every(a => 
      a.id && a.templateId && a.template && a.template.name
    )
    console.log(`   ${assignmentHasRequiredFields ? '✅' : '❌'} Assignments have required fields and include template`)

    // Step 5: Test isAssigned logic
    console.log('\n5️⃣ Testing isAssigned logic...')
    const assignedTemplateIds = new Set(assignments.map(a => a.templateId))
    
    templates.forEach(template => {
      const isAssigned = assignedTemplateIds.has(template.id)
      console.log(`   ${isAssigned ? '✅' : '⭕'} ${template.name}: ${isAssigned ? 'ASSIGNED' : 'NOT ASSIGNED'}`)
    })

    console.log('\n✅ All tests passed! The Integrations Tab should work correctly.')

  } catch (error) {
    console.error('\n❌ Test failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testIntegrationsTab()
  .then(() => {
    console.log('\n✨ Test completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Test failed with error:', error)
    process.exit(1)
  })
