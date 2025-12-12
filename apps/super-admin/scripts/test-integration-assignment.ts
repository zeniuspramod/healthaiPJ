/**
 * Test script to verify integration assignment functionality
 * 
 * This script tests:
 * 1. Assigning an integration template to a tenant
 * 2. Verifying the assignment appears in the list
 * 3. Unassigning the integration
 */

import { prisma } from '../lib/db'
import { IntegrationTemplateService } from '../lib/services/integration-template-service'
import { IntegrationAssignmentService } from '../lib/services/integration-assignment-service'

async function testIntegrationAssignment() {
  console.log('🧪 Testing Integration Assignment Functionality\n')

  let assignmentId: string | null = null

  try {
    // Step 1: Get a template and tenant
    console.log('1️⃣ Setting up test data...')
    const template = await prisma.integrationTemplate.findFirst({
      where: { isDeprecated: false }
    })
    
    const tenant = await prisma.tenant.findFirst()

    if (!template || !tenant) {
      throw new Error('Missing test data (template or tenant)')
    }

    console.log(`   ✅ Template: ${template.name}`)
    console.log(`   ✅ Tenant: ${tenant.name}`)

    // Get a super admin user
    const superAdmin = await prisma.superAdmin.findFirst()
    if (!superAdmin) {
      throw new Error('No super admin found')
    }

    // Step 2: Check if already assigned
    console.log('\n2️⃣ Checking existing assignments...')
    const existingAssignment = await prisma.integrationAssignment.findUnique({
      where: {
        templateId_tenantId: {
          templateId: template.id,
          tenantId: tenant.id
        }
      }
    })

    if (existingAssignment) {
      console.log('   ℹ️  Assignment already exists, will use it for testing')
      assignmentId = existingAssignment.id
    } else {
      // Step 3: Create assignment
      console.log('\n3️⃣ Creating assignment...')
      const assignment = await IntegrationAssignmentService.assignToTenant(
        template.id,
        tenant.id,
        superAdmin.id,
        { isShared: false }
      )
      assignmentId = assignment.id
      console.log(`   ✅ Assignment created: ${assignment.id}`)
    }

    // Step 4: Verify assignment appears in list
    console.log('\n4️⃣ Verifying assignment in list...')
    const assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
    const foundAssignment = assignments.find(a => a.id === assignmentId)
    
    if (foundAssignment) {
      console.log(`   ✅ Assignment found in list`)
      console.log(`      - Template: ${foundAssignment.template.name}`)
      console.log(`      - Is Shared: ${foundAssignment.isShared}`)
    } else {
      throw new Error('Assignment not found in list')
    }

    // Step 5: Test unassignment
    console.log('\n5️⃣ Testing unassignment...')
    await IntegrationAssignmentService.revokeAssignment(
      assignmentId,
      superAdmin.id,
      'Test cleanup'
    )
    console.log(`   ✅ Assignment revoked`)

    // Step 6: Verify assignment is removed
    console.log('\n6️⃣ Verifying assignment is removed...')
    const assignmentsAfter = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
    const stillExists = assignmentsAfter.find(a => a.id === assignmentId)
    
    if (!stillExists) {
      console.log(`   ✅ Assignment successfully removed from list`)
    } else {
      throw new Error('Assignment still exists after revocation')
    }

    console.log('\n✅ All assignment tests passed!')

  } catch (error) {
    console.error('\n❌ Test failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testIntegrationAssignment()
  .then(() => {
    console.log('\n✨ Test completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Test failed with error:', error)
    process.exit(1)
  })
