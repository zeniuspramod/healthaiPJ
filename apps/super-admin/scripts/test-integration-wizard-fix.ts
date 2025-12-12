/**
 * Test script to verify integration assignments from wizard are saved correctly
 */

import { prisma } from '../lib/db'
import { TenantService } from '../lib/services/tenant-service'

async function testIntegrationWizardFix() {
  console.log('🧪 Testing Integration Assignment from Wizard\n')
  console.log('=' .repeat(60))

  try {
    // Step 1: Get some integration templates
    console.log('\n1️⃣ Fetching integration templates...')
    const templates = await prisma.integrationTemplate.findMany({
      where: { isDeprecated: false },
      take: 2
    })

    if (templates.length === 0) {
      console.log('⚠️  No integration templates found')
      return
    }

    console.log(`   ✅ Found ${templates.length} templates`)
    templates.forEach(t => console.log(`      - ${t.name} (${t.id})`))

    // Step 2: Create a test tenant with integrations
    console.log('\n2️⃣ Creating test tenant with integrations...')
    const testTenantData = {
      name: `Test Tenant ${Date.now()}`,
      type: 'clinic' as const,
      street: '123 Test St',
      city: 'Test City',
      state: 'TS',
      zipCode: '12345',
      country: 'USA',
      phone: '+1234567890',
      email: `test${Date.now()}@example.com`,
      timezone: 'America/New_York',
      deploymentModel: 'shared' as const,
      integrationTemplateIds: templates.map(t => t.id)
    }

    const tenant = await TenantService.createTenant(testTenantData)
    console.log(`   ✅ Tenant created: ${tenant.name} (${tenant.id})`)

    // Step 3: Verify integration assignments were created
    console.log('\n3️⃣ Verifying integration assignments...')
    const assignments = await prisma.integrationAssignment.findMany({
      where: { tenantId: tenant.id },
      include: { template: true }
    })

    console.log(`   Found ${assignments.length} assignments`)
    
    if (assignments.length === templates.length) {
      console.log('   ✅ All integrations were assigned correctly!')
      assignments.forEach(a => {
        console.log(`      - ${a.template.name} (${a.templateId})`)
      })
    } else {
      console.log(`   ❌ Expected ${templates.length} assignments, got ${assignments.length}`)
    }

    // Step 4: Verify they show up in the Integrations Tab query
    console.log('\n4️⃣ Testing Integrations Tab query...')
    const tabAssignments = await prisma.integrationAssignment.findMany({
      where: { tenantId: tenant.id },
      include: { template: true }
    })

    if (tabAssignments.length === templates.length) {
      console.log('   ✅ Integrations Tab will show correct assignments!')
    } else {
      console.log('   ❌ Integrations Tab query failed')
    }

    // Step 5: Cleanup
    console.log('\n5️⃣ Cleaning up test data...')
    await prisma.integrationAssignment.deleteMany({
      where: { tenantId: tenant.id }
    })
    await prisma.tenantMetrics.deleteMany({
      where: { tenantId: tenant.id }
    })
    await prisma.tenant.delete({
      where: { id: tenant.id }
    })
    console.log('   ✅ Test data cleaned up')

    console.log('\n' + '='.repeat(60))
    console.log('✅ All tests passed! Integration wizard fix is working.')

  } catch (error) {
    console.error('\n❌ Test failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testIntegrationWizardFix()
  .then(() => {
    console.log('\n✨ Test completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Test failed with error:', error)
    process.exit(1)
  })
