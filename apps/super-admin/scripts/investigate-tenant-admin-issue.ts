/**
 * Script to investigate tenant administrator storage issue
 * Tenant ID: cmizyhb48000yqlnl8l96zlqn
 */

import { prisma } from '../lib/db'
import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'

async function investigateTenantAdminIssue() {
  const tenantId = 'cmizyhb48000yqlnl8l96zlqn'
  
  console.log('🔍 Investigating tenant administrator issue...')
  console.log(`Tenant ID: ${tenantId}`)
  console.log('=' .repeat(60))
  
  try {
    // 1. Check tenant details
    console.log('\n1. Checking tenant details...')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        email: true,
        deploymentModel: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true,
        databasePassword: true,
        status: true,
        createdAt: true
      }
    })
    
    if (!tenant) {
      console.log('❌ Tenant not found!')
      return
    }
    
    console.log('✅ Tenant found:')
    console.log(`  Name: ${tenant.name}`)
    console.log(`  Email: ${tenant.email}`)
    console.log(`  Deployment Model: ${tenant.deploymentModel}`)
    console.log(`  Status: ${tenant.status}`)
    console.log(`  Created: ${tenant.createdAt}`)
    console.log(`  Database Host: ${tenant.databaseHost || 'Not set'}`)
    console.log(`  Database Name: ${tenant.databaseName || 'Not set'}`)
    
    // 2. Determine target database
    console.log('\n2. Determining target database...')
    const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenantId)
    console.log(`  Database Type: ${databaseTarget.type}`)
    
    if (databaseTarget.type === 'shared') {
      console.log('  📋 Using shared database: healthai_tenant_patient')
      
      // For shared deployment, administrators should be stored in the shared database
      // But the current implementation is only logging, not actually storing
      console.log('\n3. Checking shared database implementation...')
      console.log('⚠️  ISSUE FOUND: The AdministratorProvisioningService is only logging for shared deployments!')
      console.log('   It\'s not actually creating users in the shared database.')
      console.log('   This explains why you\'re not seeing the administrators you created.')
      
      // 4. List administrators (will show mock data for shared)
      console.log('\n4. Listing administrators...')
      const admins = await AdministratorProvisioningService.listAdministrators(tenantId)
      console.log(`  Found ${admins.length} administrators:`)
      admins.forEach(admin => {
        console.log(`    - ${admin.name} (${admin.email}) - ${admin.role}`)
      })
      
    } else if (databaseTarget.type === 'isolated') {
      console.log(`  📋 Using isolated database`)
      console.log(`  Connection String: ${databaseTarget.connectionString ? 'Available' : 'Missing'}`)
      
      if (!databaseTarget.connectionString) {
        console.log('❌ No connection string available for isolated deployment!')
        return
      }
      
      // 4. List administrators from isolated database
      console.log('\n4. Listing administrators from isolated database...')
      try {
        const admins = await AdministratorProvisioningService.listAdministrators(tenantId)
        console.log(`  Found ${admins.length} administrators:`)
        admins.forEach(admin => {
          console.log(`    - ${admin.name} (${admin.email}) - ${admin.role}`)
        })
      } catch (error) {
        console.log(`❌ Error listing administrators: ${error}`)
      }
    }
    
    // 5. Check what database is actually being used
    console.log('\n5. Database configuration analysis...')
    if (tenant.deploymentModel === 'shared') {
      console.log('✅ Tenant is configured for shared deployment')
      console.log('📋 Expected behavior: Administrators should be stored in healthai_tenant_patient database')
      console.log('❌ Actual behavior: AdministratorProvisioningService only logs, doesn\'t store')
      console.log('')
      console.log('🔧 SOLUTION NEEDED:')
      console.log('   1. Implement actual database operations for shared deployments')
      console.log('   2. Connect to healthai_tenant_patient database')
      console.log('   3. Create users table records with proper tenantId')
      console.log('   4. Ensure proper authentication flow')
    }
    
  } catch (error) {
    console.error('❌ Error during investigation:', error)
  }
}

// Run the investigation
investigateTenantAdminIssue()
  .then(() => {
    console.log('\n🏁 Investigation complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Investigation failed:', error)
    process.exit(1)
  })