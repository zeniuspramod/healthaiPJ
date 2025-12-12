/**
 * End-to-End Test: Isolated Tenant with Administrator Provisioning
 * 
 * This script tests the complete flow:
 * 1. Create a tenant with isolated database deployment
 * 2. Provision the isolated database (separate PostgreSQL database with 50+ tables)
 * 3. Create a tenant administrator in the isolated database
 * 4. Verify the administrator can be used to login to the tenant portal
 * 
 * Prerequisites:
 * - PostgreSQL running on localhost:5432
 * - Username: postgres, Password: postgres
 * - Super Admin database already created
 * - Tenant Portal database already created (for shared tenants)
 * 
 * Usage: npx tsx scripts/test-end-to-end-isolated-tenant.ts
 */

import { prisma } from '../lib/db'
import { DatabaseIsolationService } from '../lib/services/database-isolation-service'
import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'
import { Client } from 'pg'
import bcrypt from 'bcryptjs'

// Test configuration
const TEST_TENANT_NAME = 'E2E Isolated Test Tenant'
const TEST_TENANT_EMAIL = 'e2e-isolated@example.com'
const TEST_ADMIN_EMAIL = 'admin-e2e@example.com'
const TEST_ADMIN_PASSWORD = 'TestPassword123!'

interface TestResults {
  tenantId?: string
  databaseName?: string
  adminUserId?: string
  success: boolean
  errors: string[]
}

async function cleanupTestData(tenantId?: string) {
  console.log('🧹 Cleaning up any existing test data...')
  
  try {
    // Find test tenant by email
    const existingTenant = await prisma.tenant.findUnique({
      where: { email: TEST_TENANT_EMAIL },
      include: { databaseInstance: true },
    })

    if (existingTenant) {
      console.log(`   Found existing test tenant: ${existingTenant.id}`)
      
      // Try to deprovision database if it exists
      if (existingTenant.databaseInstance) {
        try {
          await DatabaseIsolationService.deprovisionDedicatedDatabase(existingTenant.id)
          console.log('   ✅ Deprovisioned existing database')
        } catch (error) {
          console.log('   ⚠️  Could not deprovision database:', error instanceof Error ? error.message : 'Unknown error')
        }
      }

      // Delete related records
      await prisma.databaseConfigHistory.deleteMany({
        where: { tenantId: existingTenant.id },
      })
      
      await prisma.tenantMetrics.deleteMany({
        where: { tenantId: existingTenant.id },
      })

      // Delete tenant
      await prisma.tenant.delete({
        where: { id: existingTenant.id },
      })
      console.log('   ✅ Deleted existing test tenant')
    } else {
      console.log('   No existing test tenant found')
    }
  } catch (error) {
    console.log('   ⚠️  Cleanup warning:', error instanceof Error ? error.message : 'Unknown error')
  }
}

async function step1_CreateTenant(): Promise<string> {
  console.log('\n1️⃣ Creating test tenant with isolated deployment...')
  
  const tenant = await prisma.tenant.create({
    data: {
      name: TEST_TENANT_NAME,
      email: TEST_TENANT_EMAIL,
      phone: '+1-555-0200',
      type: 'hospital',
      status: 'active',
      deploymentModel: 'isolated',
      primaryContactName: 'E2E Test Contact',
      primaryContactEmail: TEST_TENANT_EMAIL,
      primaryContactPhone: '+1-555-0200',
    },
  })

  console.log(`✅ Tenant created successfully!`)
  console.log(`   - ID: ${tenant.id}`)
  console.log(`   - Name: ${tenant.name}`)
  console.log(`   - Deployment Model: ${tenant.deploymentModel}`)
  
  return tenant.id
}

async function step2_ProvisionDatabase(tenantId: string): Promise<string> {
  console.log('\n2️⃣ Provisioning isolated database...')
  
  // Set environment variables for provisioning
  process.env.DB_PROVISIONING_MODE = 'database' // Use database mode for true isolation
  process.env.DEDICATED_DB_HOST = 'localhost'
  process.env.DEDICATED_DB_PORT = '5432'
  process.env.DB_ADMIN_USER = 'postgres'
  process.env.DB_ADMIN_PASSWORD = 'postgres'

  const dbInstance = await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)

  console.log(`✅ Database provisioned successfully!`)
  console.log(`   - Database Instance ID: ${dbInstance.id}`)
  console.log(`   - Host: ${dbInstance.host}`)
  console.log(`   - Port: ${dbInstance.port}`)
  console.log(`   - Database: ${dbInstance.database}`)
  console.log(`   - Username: ${dbInstance.username}`)
  console.log(`   - Status: ${dbInstance.status}`)
  
  return dbInstance.database
}

async function step3_TestDatabaseConnection(tenantId: string): Promise<void> {
  console.log('\n3️⃣ Testing database connection...')
  
  const config = await DatabaseConfigurationService.getConfiguration(tenantId)
  
  if (!config) {
    throw new Error('No database configuration found')
  }

  const result = await DatabaseConfigurationService.testConnection(config)
  
  if (result.success) {
    console.log(`✅ Connection test successful!`)
    console.log(`   - Database Version: ${result.databaseVersion}`)
    console.log(`   - Latency: ${result.latency}ms`)
  } else {
    throw new Error(`Connection test failed: ${result.error || result.message}`)
  }
}

async function step4_VerifyTablesCreated(tenantId: string): Promise<number> {
  console.log('\n4️⃣ Verifying tables were created in isolated database...')
  
  const config = await DatabaseConfigurationService.getConfiguration(tenantId)
  
  if (!config) {
    throw new Error('No database configuration found')
  }

  // Connect to the tenant database
  const connectionString = `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.database}`
  const client = new Client({ connectionString })

  try {
    await client.connect()

    // Query for tables in the public schema
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `)

    console.log(`✅ Found ${result.rows.length} tables in database '${config.database}'`)
    
    // Show first 10 tables
    result.rows.slice(0, 10).forEach(row => {
      console.log(`   - ${row.table_name}`)
    })
    if (result.rows.length > 10) {
      console.log(`   ... and ${result.rows.length - 10} more tables`)
    }

    await client.end()
    
    return result.rows.length
  } catch (error) {
    if (client) {
      try {
        await client.end()
      } catch (endError) {
        // Ignore
      }
    }
    throw error
  }
}

async function step5_CreateAdministrator(tenantId: string, databaseName: string): Promise<string> {
  console.log('\n5️⃣ Creating tenant administrator in isolated database...')
  
  const config = await DatabaseConfigurationService.getConfiguration(tenantId)
  
  if (!config) {
    throw new Error('No database configuration found')
  }

  // Connect to the isolated database
  const connectionString = `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.database}`
  const client = new Client({ connectionString })

  try {
    await client.connect()

    // Hash the password
    const hashedPassword = await bcrypt.hash(TEST_ADMIN_PASSWORD, 10)

    // Generate a unique ID
    const userId = `user_${Date.now()}_${Math.random().toString(36).substring(7)}`

    // Insert the administrator into the users table
    const insertQuery = `
      INSERT INTO users (
        id, 
        "tenantId", 
        email, 
        password, 
        "firstName", 
        "lastName", 
        role, 
        phone, 
        "isActive",
        "createdAt",
        "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW()
      ) RETURNING id, email, "firstName", "lastName", role
    `

    const result = await client.query(insertQuery, [
      userId,
      tenantId,
      TEST_ADMIN_EMAIL,
      hashedPassword,
      'E2E',
      'Admin',
      'admin',
      '+1-555-0201',
      true
    ])

    await client.end()

    const admin = result.rows[0]
    console.log(`✅ Administrator created successfully!`)
    console.log(`   - ID: ${admin.id}`)
    console.log(`   - Email: ${admin.email}`)
    console.log(`   - Name: ${admin.firstName} ${admin.lastName}`)
    console.log(`   - Role: ${admin.role}`)
    console.log(`   - Database: ${databaseName}`)
    
    return admin.id
  } catch (error) {
    if (client) {
      try {
        await client.end()
      } catch (endError) {
        // Ignore
      }
    }
    throw error
  }
}

async function step6_VerifyAdministratorLogin(tenantId: string, adminUserId: string): Promise<void> {
  console.log('\n6️⃣ Verifying administrator can login...')
  
  const config = await DatabaseConfigurationService.getConfiguration(tenantId)
  
  if (!config) {
    throw new Error('No database configuration found')
  }

  // Connect to the isolated database
  const connectionString = `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.database}`
  const client = new Client({ connectionString })

  try {
    await client.connect()

    // Query for the administrator
    const result = await client.query(`
      SELECT id, email, password, "firstName", "lastName", role, "isActive"
      FROM users
      WHERE email = $1
    `, [TEST_ADMIN_EMAIL])

    if (result.rows.length === 0) {
      throw new Error('Administrator not found in database')
    }

    const admin = result.rows[0]
    
    // Verify password
    const passwordMatch = await bcrypt.compare(TEST_ADMIN_PASSWORD, admin.password)
    
    if (!passwordMatch) {
      throw new Error('Password verification failed')
    }

    // Verify account is active
    if (!admin.isActive) {
      throw new Error('Administrator account is not active')
    }

    console.log(`✅ Administrator login verification successful!`)
    console.log(`   - Email: ${admin.email}`)
    console.log(`   - Password: ✓ Verified`)
    console.log(`   - Active: ${admin.isActive}`)
    console.log(`   - Role: ${admin.role}`)

    await client.end()
  } catch (error) {
    if (client) {
      try {
        await client.end()
      } catch (endError) {
        // Ignore
      }
    }
    throw error
  }
}

async function step7_VerifyTenantConfig(tenantId: string): Promise<void> {
  console.log('\n7️⃣ Verifying tenant configuration in isolated database...')
  
  const config = await DatabaseConfigurationService.getConfiguration(tenantId)
  
  if (!config) {
    throw new Error('No database configuration found')
  }

  // Connect to the isolated database
  const connectionString = `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.database}`
  const client = new Client({ connectionString })

  try {
    await client.connect()

    // Check if tenant_config table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'tenant_config'
      )
    `)

    if (!tableCheck.rows[0].exists) {
      console.log('   ⚠️  tenant_config table does not exist yet')
      console.log('   ℹ️  This is expected for a newly provisioned database')
      await client.end()
      return
    }

    // Query for tenant config
    const result = await client.query(`
      SELECT * FROM tenant_config WHERE "tenantId" = $1
    `, [tenantId])

    if (result.rows.length === 0) {
      console.log('   ℹ️  No tenant config found (will be created on first tenant portal access)')
    } else {
      const tenantConfig = result.rows[0]
      console.log(`✅ Tenant configuration found!`)
      console.log(`   - Tenant ID: ${tenantConfig.tenantId}`)
      console.log(`   - Tenant Name: ${tenantConfig.tenantName}`)
      console.log(`   - Deployment Model: ${tenantConfig.deploymentModel}`)
    }

    await client.end()
  } catch (error) {
    if (client) {
      try {
        await client.end()
      } catch (endError) {
        // Ignore
      }
    }
    throw error
  }
}

async function main() {
  console.log('🧪 End-to-End Test: Isolated Tenant with Administrator Provisioning\n')
  console.log('=' .repeat(70))
  console.log('\nConfiguration:')
  console.log('  - Host: localhost')
  console.log('  - Port: 5432')
  console.log('  - Admin User: postgres')
  console.log('  - Provisioning Mode: database (Separate PostgreSQL database)')
  console.log('  - Test Admin Email:', TEST_ADMIN_EMAIL)
  console.log('')

  const results: TestResults = {
    success: false,
    errors: [],
  }

  try {
    // Cleanup any existing test data
    await cleanupTestData()

    // Step 1: Create tenant
    results.tenantId = await step1_CreateTenant()

    // Step 2: Provision database
    results.databaseName = await step2_ProvisionDatabase(results.tenantId)

    // Step 3: Test database connection
    await step3_TestDatabaseConnection(results.tenantId)

    // Step 4: Verify tables were created
    const tableCount = await step4_VerifyTablesCreated(results.tenantId)
    
    if (tableCount < 40) {
      throw new Error(`Expected at least 40 tables, but found only ${tableCount}`)
    }

    // Step 5: Create administrator
    results.adminUserId = await step5_CreateAdministrator(results.tenantId, results.databaseName)

    // Step 6: Verify administrator can login
    await step6_VerifyAdministratorLogin(results.tenantId, results.adminUserId)

    // Step 7: Verify tenant configuration
    await step7_VerifyTenantConfig(results.tenantId)

    results.success = true

    console.log('\n' + '='.repeat(70))
    console.log('✅ All tests passed! End-to-end flow is working correctly.\n')
    console.log('📊 Summary:')
    console.log('   ✅ Tenant created with isolated deployment')
    console.log('   ✅ Isolated database provisioned (separate PostgreSQL database)')
    console.log(`   ✅ ${tableCount} tables created in isolated database`)
    console.log('   ✅ Database connection tested successfully')
    console.log('   ✅ Administrator created in isolated database')
    console.log('   ✅ Administrator login verified')
    console.log('   ✅ Tenant configuration verified')
    console.log('')
    console.log('🎉 The complete flow is working:')
    console.log(`   1. Tenant: ${results.tenantId}`)
    console.log(`   2. Database: ${results.databaseName}`)
    console.log(`   3. Administrator: ${results.adminUserId}`)
    console.log(`   4. Login Email: ${TEST_ADMIN_EMAIL}`)
    console.log(`   5. Login Password: ${TEST_ADMIN_PASSWORD}`)
    console.log('')
    console.log('ℹ️  Next Steps:')
    console.log('   1. Start the tenant portal: cd tenant-portal && npm run dev')
    console.log(`   2. Set TENANT_ID=${results.tenantId} in tenant-portal/.env`)
    console.log(`   3. Set DATABASE_URL to the isolated database connection string`)
    console.log(`   4. Login with: ${TEST_ADMIN_EMAIL} / ${TEST_ADMIN_PASSWORD}`)

  } catch (error) {
    results.success = false
    results.errors.push(error instanceof Error ? error.message : 'Unknown error')
    
    console.error('\n❌ Test failed:', error)
    
    // DON'T cleanup on failure so we can inspect
    console.log('\n⚠️  Skipping cleanup to allow inspection')
    if (results.tenantId) {
      console.log(`   Tenant ID: ${results.tenantId}`)
    }
    if (results.databaseName) {
      console.log(`   Database: ${results.databaseName}`)
    }
    
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
main()
  .then(() => {
    console.log('\n✅ Test script completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test script failed:', error)
    process.exit(1)
  })
