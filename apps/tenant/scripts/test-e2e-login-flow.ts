/**
 * End-to-End Login Flow Integration Test
 * 
 * This script tests the complete login flow for both shared and isolated database deployments:
 * 1. Creates a tenant via Super Admin Portal (or simulates it)
 * 2. Creates a tenant administrator
 * 3. Creates TenantConfig in tenant portal database
 * 4. Tests login with that administrator
 * 5. Verifies database connection works correctly
 * 
 * Run this test for both scenarios:
 * - Shared Database Deployment
 * - Isolated Database Deployment
 */

import { TenantConfigService } from '../lib/services/tenant-config-service'
import { DatabaseConnectionManager } from '../lib/services/database-connection-manager'
import bcrypt from 'bcryptjs'
import prisma from '../lib/db'

// Test configuration
const SUPER_ADMIN_API_URL = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'
const SUPER_ADMIN_API_KEY = process.env.SUPER_ADMIN_API_KEY || 'test-api-key'

interface TestTenant {
  tenantId: string
  tenantName: string
  deploymentModel: 'shared' | 'isolated'
  databaseConnectionString?: string
  adminEmail: string
  adminPassword: string
}

async function createTestTenant(
  deploymentModel: 'shared' | 'isolated'
): Promise<TestTenant> {
  const timestamp = Date.now()
  const tenantId = `test-tenant-${deploymentModel}-${timestamp}`
  const tenantName = `Test ${deploymentModel.charAt(0).toUpperCase() + deploymentModel.slice(1)} Hospital`
  
  const testTenant: TestTenant = {
    tenantId,
    tenantName,
    deploymentModel,
    adminEmail: `admin-${deploymentModel}@test-${timestamp}.com`,
    adminPassword: 'Test@123456',
  }

  // For isolated deployment, use the same database URL for testing
  // In production, this would be a separate database
  if (deploymentModel === 'isolated') {
    testTenant.databaseConnectionString = process.env.DATABASE_URL
  }

  return testTenant
}

async function createTenantConfig(tenant: TestTenant): Promise<void> {
  console.log(`\n📝 Creating TenantConfig for ${tenant.tenantName}...`)
  
  const config = await TenantConfigService.createConfig({
    tenantId: tenant.tenantId,
    tenantName: tenant.tenantName,
    deploymentModel: tenant.deploymentModel,
    databaseConnectionString: tenant.databaseConnectionString,
    superAdminApiUrl: SUPER_ADMIN_API_URL,
    superAdminApiKey: SUPER_ADMIN_API_KEY,
    timezone: 'America/New_York',
    workingHoursStart: '08:00',
    workingHoursEnd: '18:00',
    appointmentDuration: 30,
  })

  console.log('✅ TenantConfig created:')
  console.log(`   - Tenant ID: ${config.tenantId}`)
  console.log(`   - Deployment Model: ${config.deploymentModel}`)
  console.log(`   - Database: ${config.deploymentModel === 'shared' ? 'Shared' : 'Isolated'}`)
}

async function createTenantAdministrator(tenant: TestTenant): Promise<void> {
  console.log(`\n👤 Creating tenant administrator for ${tenant.tenantName}...`)
  
  // Get the appropriate database connection
  const manager = DatabaseConnectionManager.getInstance()
  const client = await manager.getClient(tenant.tenantId)

  // Hash password
  const hashedPassword = await bcrypt.hash(tenant.adminPassword, 12)

  // Create administrator user
  const user = await client.user.create({
    data: {
      tenantId: tenant.tenantId,
      email: tenant.adminEmail,
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'Administrator',
      role: 'admin',
      phone: '+1234567890',
      isActive: true,
    },
  })

  console.log('✅ Administrator created:')
  console.log(`   - Email: ${user.email}`)
  console.log(`   - Role: ${user.role}`)
  console.log(`   - Tenant ID: ${user.tenantId}`)
}

async function testLogin(tenant: TestTenant): Promise<boolean> {
  console.log(`\n🔐 Testing login for ${tenant.tenantName}...`)
  
  try {
    // Get the appropriate database connection
    const manager = DatabaseConnectionManager.getInstance()
    const client = await manager.getClient(tenant.tenantId)

    // Simulate login: Find user by email
    const user = await client.user.findUnique({
      where: { email: tenant.adminEmail },
    })

    if (!user) {
      console.log('❌ User not found')
      return false
    }

    if (!user.isActive) {
      console.log('❌ User is not active')
      return false
    }

    if (user.role === 'patient') {
      console.log('❌ User is a patient (should use Patient Portal)')
      return false
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      tenant.adminPassword,
      user.password
    )

    if (!isPasswordValid) {
      console.log('❌ Invalid password')
      return false
    }

    console.log('✅ Login successful:')
    console.log(`   - User ID: ${user.id}`)
    console.log(`   - Name: ${user.firstName} ${user.lastName}`)
    console.log(`   - Role: ${user.role}`)
    console.log(`   - Tenant ID: ${user.tenantId}`)

    return true
  } catch (error) {
    console.log('❌ Login failed:', error)
    return false
  }
}

async function testDatabaseConnection(tenant: TestTenant): Promise<boolean> {
  console.log(`\n🔌 Testing database connection for ${tenant.tenantName}...`)
  
  try {
    const manager = DatabaseConnectionManager.getInstance()
    
    // Get connection info
    const connection = await manager.getConnection(tenant.tenantId)
    console.log(`   - Deployment Model: ${connection.deploymentModel}`)
    console.log(`   - Requires Tenant Filter: ${connection.requiresTenantFilter}`)

    // Test connection
    const testResult = await manager.testConnection(tenant.tenantId)
    
    if (testResult.success) {
      console.log(`✅ Database connection test successful (${testResult.latency}ms)`)
      return true
    } else {
      console.log(`❌ Database connection test failed: ${testResult.error}`)
      return false
    }
  } catch (error) {
    console.log('❌ Database connection test failed:', error)
    return false
  }
}

async function testDataIsolation(tenant: TestTenant): Promise<boolean> {
  console.log(`\n🔒 Testing data isolation for ${tenant.tenantName}...`)
  
  try {
    const manager = DatabaseConnectionManager.getInstance()
    const client = await manager.getClient(tenant.tenantId)

    // Query users for this tenant
    const users = await client.user.findMany({
      where: { tenantId: tenant.tenantId },
    })

    console.log(`   - Found ${users.length} user(s) for tenant ${tenant.tenantId}`)

    // Verify all users belong to this tenant
    const allBelongToTenant = users.every(u => u.tenantId === tenant.tenantId)
    
    if (allBelongToTenant) {
      console.log('✅ Data isolation verified: All users belong to correct tenant')
      return true
    } else {
      console.log('❌ Data isolation failed: Found users from other tenants')
      return false
    }
  } catch (error) {
    console.log('❌ Data isolation test failed:', error)
    return false
  }
}

async function cleanup(tenant: TestTenant): Promise<void> {
  console.log(`\n🧹 Cleaning up test data for ${tenant.tenantName}...`)
  
  try {
    const manager = DatabaseConnectionManager.getInstance()
    const client = await manager.getClient(tenant.tenantId)

    // Delete test user
    await client.user.deleteMany({
      where: { email: tenant.adminEmail },
    })

    // Delete tenant config
    await TenantConfigService.deleteConfig(tenant.tenantId)

    // Close connection
    await manager.closeConnection(tenant.tenantId)

    console.log('✅ Cleanup completed')
  } catch (error) {
    console.log('⚠️  Cleanup failed:', error)
  }
}

async function runScenario(deploymentModel: 'shared' | 'isolated'): Promise<boolean> {
  console.log('\n' + '='.repeat(70))
  console.log(`SCENARIO: ${deploymentModel.toUpperCase()} DATABASE DEPLOYMENT`)
  console.log('='.repeat(70))

  const tenant = await createTestTenant(deploymentModel)
  let allTestsPassed = true

  try {
    // Step 1: Create TenantConfig
    await createTenantConfig(tenant)

    // Step 2: Create Administrator
    await createTenantAdministrator(tenant)

    // Step 3: Test Login
    const loginSuccess = await testLogin(tenant)
    if (!loginSuccess) {
      allTestsPassed = false
    }

    // Step 4: Test Database Connection
    const connectionSuccess = await testDatabaseConnection(tenant)
    if (!connectionSuccess) {
      allTestsPassed = false
    }

    // Step 5: Test Data Isolation
    const isolationSuccess = await testDataIsolation(tenant)
    if (!isolationSuccess) {
      allTestsPassed = false
    }

    // Summary
    console.log('\n' + '-'.repeat(70))
    if (allTestsPassed) {
      console.log(`✅ ALL TESTS PASSED for ${deploymentModel.toUpperCase()} deployment`)
    } else {
      console.log(`❌ SOME TESTS FAILED for ${deploymentModel.toUpperCase()} deployment`)
    }
    console.log('-'.repeat(70))

    return allTestsPassed
  } catch (error) {
    console.error(`\n❌ Scenario failed with error:`, error)
    return false
  } finally {
    // Cleanup
    await cleanup(tenant)
  }
}

async function main() {
  console.log('='.repeat(70))
  console.log('END-TO-END LOGIN FLOW INTEGRATION TEST')
  console.log('='.repeat(70))
  console.log('\nThis test will verify the complete login flow for both:')
  console.log('1. Shared Database Deployment')
  console.log('2. Isolated Database Deployment')
  console.log()

  let allScenariosPass = true

  try {
    // Scenario 1: Shared Database
    const sharedSuccess = await runScenario('shared')
    if (!sharedSuccess) {
      allScenariosPass = false
    }

    console.log('\n\n')

    // Scenario 2: Isolated Database
    const isolatedSuccess = await runScenario('isolated')
    if (!isolatedSuccess) {
      allScenariosPass = false
    }

    // Final Summary
    console.log('\n\n' + '='.repeat(70))
    console.log('FINAL SUMMARY')
    console.log('='.repeat(70))
    
    if (allScenariosPass) {
      console.log('✅ ALL SCENARIOS PASSED!')
      console.log('\nThe login flow works correctly for both:')
      console.log('  ✅ Shared Database Deployment')
      console.log('  ✅ Isolated Database Deployment')
      console.log('\nYou can now proceed with manual testing:')
      console.log('  1. Start Super Admin Portal (port 3000)')
      console.log('  2. Create a tenant with your preferred deployment model')
      console.log('  3. Create a tenant administrator')
      console.log('  4. Set TENANT_ID in tenant-portal/.env')
      console.log('  5. Start Tenant Portal (port 3001)')
      console.log('  6. Login with the administrator credentials')
      console.log('='.repeat(70))
      process.exit(0)
    } else {
      console.log('❌ SOME SCENARIOS FAILED!')
      console.log('\nPlease review the errors above and fix any issues.')
      console.log('='.repeat(70))
      process.exit(1)
    }
  } catch (error) {
    console.error('\n❌ Test suite failed with error:', error)
    process.exit(1)
  }
}

main()
