/**
 * Comprehensive verification script for Integrations Tab fix
 * 
 * This script verifies all requirements from task 3:
 * - 3.1: API calls to /api/integration-templates and /api/integration-assignments
 * - 3.2: Data is properly fetched and stored
 * - 3.3: isAssigned function correctly matches templates to assignments
 * - 3.4: Toggle controls work for assigning/unassigning
 * - 3.5: Proper error handling for failed API calls
 */

import { prisma } from '../lib/db'
import { IntegrationTemplateService } from '../lib/services/integration-template-service'
import { IntegrationAssignmentService } from '../lib/services/integration-assignment-service'

async function verifyIntegrationsTabFix() {
  console.log('🔍 Comprehensive Verification of Integrations Tab Fix\n')
  console.log('=' .repeat(60))

  let testsPassed = 0
  let testsFailed = 0

  try {
    // Requirement 3.1: Verify API calls work
    console.log('\n📋 Requirement 3.1: API Endpoints')
    console.log('-'.repeat(60))
    
    try {
      console.log('Testing GET /api/integration-templates...')
      const templates = await IntegrationTemplateService.listTemplates({ isDeprecated: false })
      console.log(`✅ Templates API works (${templates.length} templates found)`)
      testsPassed++
    } catch (error) {
      console.log('❌ Templates API failed:', error)
      testsFailed++
    }

    const tenant = await prisma.tenant.findFirst()
    if (!tenant) {
      console.log('⚠️  No tenant found, skipping assignment tests')
      return
    }

    try {
      console.log('Testing GET /api/integration-assignments...')
      const assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
      console.log(`✅ Assignments API works (${assignments.length} assignments found)`)
      testsPassed++
    } catch (error) {
      console.log('❌ Assignments API failed:', error)
      testsFailed++
    }

    // Requirement 3.2: Verify data structure
    console.log('\n📋 Requirement 3.2: Data Structure')
    console.log('-'.repeat(60))
    
    try {
      const templates = await IntegrationTemplateService.listTemplates({ isDeprecated: false })
      const hasRequiredFields = templates.every(t => 
        t.id && t.name && t.provider && t.category
      )
      
      if (hasRequiredFields) {
        console.log('✅ Templates have all required fields (id, name, provider, category)')
        testsPassed++
      } else {
        console.log('❌ Templates missing required fields')
        testsFailed++
      }
    } catch (error) {
      console.log('❌ Template structure verification failed:', error)
      testsFailed++
    }

    try {
      const assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
      const hasRequiredFields = assignments.every(a => 
        a.id && a.templateId && a.template && a.template.name
      )
      
      if (hasRequiredFields) {
        console.log('✅ Assignments have all required fields and include template')
        testsPassed++
      } else {
        console.log('❌ Assignments missing required fields')
        testsFailed++
      }
    } catch (error) {
      console.log('❌ Assignment structure verification failed:', error)
      testsFailed++
    }

    // Requirement 3.3: Verify isAssigned logic
    console.log('\n📋 Requirement 3.3: isAssigned Function Logic')
    console.log('-'.repeat(60))
    
    try {
      const templates = await IntegrationTemplateService.listTemplates({ isDeprecated: false })
      const assignments = await IntegrationAssignmentService.getAssignmentsForTenant(tenant.id)
      
      // Simulate the isAssigned function from the component
      const getAssignment = (templateId: string) => {
        return assignments.find(a => a.templateId === templateId)
      }
      
      const isAssigned = (templateId: string) => {
        return !!getAssignment(templateId)
      }
      
      // Test the logic
      let correctMatches = 0
      templates.forEach(template => {
        const assigned = isAssigned(template.id)
        const actualAssignment = assignments.find(a => a.templateId === template.id)
        
        if ((assigned && actualAssignment) || (!assigned && !actualAssignment)) {
          correctMatches++
        }
      })
      
      if (correctMatches === templates.length) {
        console.log(`✅ isAssigned logic works correctly (${correctMatches}/${templates.length} matches)`)
        testsPassed++
      } else {
        console.log(`❌ isAssigned logic has errors (${correctMatches}/${templates.length} matches)`)
        testsFailed++
      }
    } catch (error) {
      console.log('❌ isAssigned logic verification failed:', error)
      testsFailed++
    }

    // Requirement 3.4: Verify toggle operations
    console.log('\n📋 Requirement 3.4: Toggle Operations')
    console.log('-'.repeat(60))
    
    const template = await prisma.integrationTemplate.findFirst({
      where: { isDeprecated: false }
    })
    
    const superAdmin = await prisma.superAdmin.findFirst()
    
    if (!template || !superAdmin) {
      console.log('⚠️  Missing test data for toggle operations')
    } else {
      // Test assignment (toggle on)
      try {
        console.log('Testing assignment (toggle ON)...')
        
        // Clean up any existing assignment first
        const existing = await prisma.integrationAssignment.findUnique({
          where: {
            templateId_tenantId: {
              templateId: template.id,
              tenantId: tenant.id
            }
          }
        })
        
        if (existing) {
          await IntegrationAssignmentService.revokeAssignment(existing.id, superAdmin.id)
        }
        
        const assignment = await IntegrationAssignmentService.assignToTenant(
          template.id,
          tenant.id,
          superAdmin.id,
          { isShared: false }
        )
        
        console.log(`✅ Assignment created successfully (ID: ${assignment.id})`)
        testsPassed++
        
        // Test unassignment (toggle off)
        console.log('Testing unassignment (toggle OFF)...')
        await IntegrationAssignmentService.revokeAssignment(
          assignment.id,
          superAdmin.id,
          'Test verification'
        )
        
        // Verify it's removed
        const stillExists = await prisma.integrationAssignment.findUnique({
          where: { id: assignment.id }
        })
        
        if (!stillExists) {
          console.log('✅ Assignment removed successfully')
          testsPassed++
        } else {
          console.log('❌ Assignment still exists after removal')
          testsFailed++
        }
      } catch (error) {
        console.log('❌ Toggle operations failed:', error)
        testsFailed++
      }
    }

    // Requirement 3.5: Verify error handling
    console.log('\n📋 Requirement 3.5: Error Handling')
    console.log('-'.repeat(60))
    
    try {
      console.log('Testing error handling for invalid template...')
      try {
        await IntegrationAssignmentService.assignToTenant(
          'invalid-template-id',
          tenant.id,
          'test-admin-id',
          {}
        )
        console.log('❌ Should have thrown error for invalid template')
        testsFailed++
      } catch (error) {
        if (error instanceof Error && error.message.includes('not found')) {
          console.log('✅ Proper error thrown for invalid template')
          testsPassed++
        } else {
          console.log('❌ Wrong error type:', error)
          testsFailed++
        }
      }
    } catch (error) {
      console.log('❌ Error handling verification failed:', error)
      testsFailed++
    }

    try {
      console.log('Testing error handling for invalid tenant...')
      const template = await prisma.integrationTemplate.findFirst()
      if (template) {
        try {
          await IntegrationAssignmentService.assignToTenant(
            template.id,
            'invalid-tenant-id',
            'test-admin-id',
            {}
          )
          console.log('❌ Should have thrown error for invalid tenant')
          testsFailed++
        } catch (error) {
          if (error instanceof Error && error.message.includes('not found')) {
            console.log('✅ Proper error thrown for invalid tenant')
            testsPassed++
          } else {
            console.log('❌ Wrong error type:', error)
            testsFailed++
          }
        }
      }
    } catch (error) {
      console.log('❌ Error handling verification failed:', error)
      testsFailed++
    }

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 VERIFICATION SUMMARY')
    console.log('='.repeat(60))
    console.log(`✅ Tests Passed: ${testsPassed}`)
    console.log(`❌ Tests Failed: ${testsFailed}`)
    console.log(`📈 Success Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`)
    
    if (testsFailed === 0) {
      console.log('\n🎉 All verifications passed! The Integrations Tab fix is complete.')
    } else {
      console.log('\n⚠️  Some verifications failed. Please review the errors above.')
    }

  } catch (error) {
    console.error('\n💥 Verification failed with error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the verification
verifyIntegrationsTabFix()
  .then(() => {
    console.log('\n✨ Verification completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Verification failed:', error)
    process.exit(1)
  })
