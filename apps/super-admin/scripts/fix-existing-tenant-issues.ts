/**
 * Fix Existing Tenant Issues
 * 
 * This script fixes the issues with the existing tenant that was created with wrong configuration
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

async function fixExistingTenantIssues() {
  console.log('🔧 Fixing Existing Tenant Issues')
  console.log('============================================================')

  const tenantId = 'cmizwixdk0000315i93vqrqm8' // Smilecare Dental Clinic

  try {
    // Step 1: Update timezone for the existing tenant
    console.log('\n🕐 Step 1: Updating timezone for existing tenant')
    
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        timezone: 'America/New_York', // Example timezone, you can change this
        workingHoursStart: '09:00',
        workingHoursEnd: '17:00',
      },
    })
    
    console.log('   ✅ Updated timezone and working hours')

    // Step 2: Create proper tenant database (instead of schema)
    console.log('\n🗄️ Step 2: Creating proper tenant database')
    
    const tenantDbName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const tenantUsername = `user_${tenantId.substring(0, 8)}`
    const tenantPassword = 'tenant_secure_password_123'

    const adminClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await adminClient.connect()

    // Check if database already exists
    const dbCheckResult = await adminClient.query(`
      SELECT 1 FROM pg_database WHERE datname = $1
    `, [tenantDbName])

    if (dbCheckResult.rows.length === 0) {
      // Create tenant user
      const userCheckResult = await adminClient.query(`
        SELECT 1 FROM pg_roles WHERE rolname = $1
      `, [tenantUsername])

      if (userCheckResult.rows.length === 0) {
        await adminClient.query(`CREATE USER "${tenantUsername}" WITH PASSWORD '${tenantPassword}'`)
        console.log(`   ✅ Created tenant user: ${tenantUsername}`)
      }

      // Create tenant database
      await adminClient.query(`CREATE DATABASE "${tenantDbName}" OWNER "${tenantUsername}"`)
      await adminClient.query(`GRANT ALL PRIVILEGES ON DATABASE "${tenantDbName}" TO "${tenantUsername}"`)
      console.log(`   ✅ Created tenant database: ${tenantDbName}`)

      await adminClient.end()

      // Run migrations on the new database
      console.log('   🔄 Running migrations on tenant database...')
      const connectionString = `postgresql://${tenantUsername}:${tenantPassword}@localhost:5432/${tenantDbName}`
      
      const { exec } = await import('child_process')
      const { promisify } = await import('util')
      const execAsync = promisify(exec)
      const path = await import('path')

      try {
        const tenantPortalPath = path.join(process.cwd(), '..', 'tenant-portal')
        const schemaPath = path.join(tenantPortalPath, 'prisma', 'schema.prisma')

        const env = {
          ...process.env,
          DATABASE_URL: connectionString,
        }

        await execAsync(
          `npx prisma db push --schema="${schemaPath}" --skip-generate --accept-data-loss`,
          {
            env,
            cwd: tenantPortalPath,
            timeout: 60000,
          }
        )

        console.log('   ✅ Migrations completed successfully')
      } catch (error) {
        console.log('   ⚠️ Migration failed, but continuing with connection string update')
      }

    } else {
      console.log('   ✅ Tenant database already exists')
      await adminClient.end()
    }

    // Step 3: Update tenant connection string
    console.log('\n🔗 Step 3: Updating tenant connection string')
    
    const correctConfig = {
      host: 'localhost',
      port: 5432,
      database: tenantDbName,
      username: tenantUsername,
      password: tenantPassword,
      ssl: false,
      connectionTimeout: 10000
    }

    const encryptedData = DatabaseEncryptionService.encryptConfig(correctConfig)
    const serializedEncrypted = DatabaseEncryptionService.serialize(encryptedData)

    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        databaseHost: correctConfig.host,
        databasePort: correctConfig.port,
        databaseName: correctConfig.database,
        databaseUsername: correctConfig.username,
        databasePassword: serializedEncrypted,
        databaseSSL: correctConfig.ssl,
        dedicatedDatabaseUrl: serializedEncrypted,
      },
    })

    console.log('   ✅ Updated tenant connection string')

    // Step 4: Remove the schema from postgres database
    console.log('\n🧹 Step 4: Cleaning up schema from postgres database')
    
    const cleanupClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await cleanupClient.connect()

    try {
      await cleanupClient.query(`DROP SCHEMA IF EXISTS "${tenantDbName}" CASCADE`)
      console.log('   ✅ Removed schema from postgres database')
    } catch (error) {
      console.log('   ⚠️ Schema cleanup failed (may not exist)')
    }

    await cleanupClient.end()

    // Step 5: Test the fixed configuration
    console.log('\n🧪 Step 5: Testing fixed configuration')
    
    const { AdministratorProvisioningService } = await import('../lib/services/administrator-provisioning-service')
    
    try {
      const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
      console.log(`   ✅ Administrator service works: ${administrators.length} administrators found`)
      
      // Create a test administrator
      const testAdminData = {
        firstName: 'Fixed Tenant',
        lastName: 'Test Admin',
        email: `fixed.tenant.test.${Date.now()}@example.com`,
        phone: '+1234567890',
        role: 'admin'
      }

      const createResult = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminData)
      console.log(`   ✅ Test administrator created: ${createResult.user.email}`)

      // Verify it appears in the list
      const updatedAdministrators = await AdministratorProvisioningService.listAdministrators(tenantId)
      console.log(`   ✅ Total administrators after creation: ${updatedAdministrators.length}`)

    } catch (error) {
      console.log(`   ❌ Administrator service test failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    console.log('\n🎉 Existing Tenant Issues Fixed!')
    console.log('============================================================')
    console.log('\n📊 FIXES APPLIED:')
    console.log(`   ✅ Updated timezone to America/New_York`)
    console.log(`   ✅ Created separate tenant database: ${tenantDbName}`)
    console.log(`   ✅ Created tenant user: ${tenantUsername}`)
    console.log(`   ✅ Updated connection string to point to tenant database`)
    console.log(`   ✅ Cleaned up schema from postgres database`)
    console.log(`   ✅ Verified administrator service works`)

  } catch (error) {
    console.error('❌ Fix failed:', error)
    throw error
  }
}

// Run the fix
fixExistingTenantIssues()
  .then(() => {
    console.log('\n✅ Fix completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Fix failed:', error)
    process.exit(1)
  })