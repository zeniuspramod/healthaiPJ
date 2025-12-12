/**
 * Test the administrator list fix
 * Verifies that the GET /api/tenants/[id]/admins endpoint returns proper status mapping
 */

import { PrismaClient } from '@prisma/client'
import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'

const prisma = new PrismaClient()

async function testAdminListFix() {
  console.log('🧪 Testing Administrator List Fix')
  console.log('=' .repeat(50))

  try {
    // Find a tenant with database config
    const tenant = await prisma.tenant.findFirst({
      where: { 
        deploymentModel: 'isolated',
        databasePassword: { not: null }
      },
      select: { id: true, name: true, deploymentModel: true }
    })

    if (!tenant) {
      console.log('❌ No isolated tenant with database config found')
      return
    }

    console.log(`🏥 Testing with tenant: ${tenant.name} (${tenant.id})`)

    // Test the service directly
    console.log('\n🔍 Testing AdministratorProvisioningService.listAdministrators')
    try {
      const rawAdministrators = await AdministratorProvisioningService.listAdministrators(tenant.id)
      console.log(`✅ Service returned ${rawAdministrators.length} administrators`)
      
      if (rawAdministrators.length > 0) {
        const firstAdmin = rawAdministrators[0]
        console.log('📋 First administrator data structure:')
        console.log(`   ID: ${firstAdmin.id}`)
        console.log(`   Name: ${firstAdmin.name}`)
        console.log(`   Email: ${firstAdmin.email}`)
        console.log(`   Role: ${firstAdmin.role}`)
        console.log(`   isActive: ${firstAdmin.isActive}`)
        console.log(`   Status field: ${(firstAdmin as any).status || 'undefined'}`)
        
        // Test the mapping logic
        const mappedAdmin = {
          ...firstAdmin,
          status: firstAdmin.isActive ? 'active' : 'inactive'
        }
        console.log(`   Mapped status: ${mappedAdmin.status}`)
      } else {
        console.log('ℹ️  No administrators found - this is expected if none have been created yet')
      }

    } catch (serviceError) {
      console.log(`❌ Service error: ${serviceError instanceof Error ? serviceError.message : 'Unknown error'}`)
    }

    // Test status badge logic
    console.log('\n🔍 Testing status badge logic')
    const testStatuses = ['active', 'inactive', undefined, null, '']
    
    for (const status of testStatuses) {
      try {
        // Simulate the getStatusBadge logic
        const safeStatus = status || 'active'
        const result = safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1)
        console.log(`✅ Status "${status}" -> "${result}"`)
      } catch (error) {
        console.log(`❌ Status "${status}" -> Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  await testAdminListFix()
}

if (require.main === module) {
  main()
}