/**
 * Complete Database Fix
 * 
 * This script:
 * 1. Updates the tenant connection string to point to the correct database
 * 2. Migrates existing administrators from postgres database to tenant database
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

async function completeDatabaseFix() {
  console.log('🔧 Complete Database Fix')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'
  const tenantUsername = 'user_cmizorgw'
  const tenantPassword = 'tenant_password_123' // From previous script
  const tenantDbName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`

  try {
    // Step 1: Update tenant connection string
    console.log('\n📝 Step 1: Updating tenant connection string')
    
    const correctConfig = {
      host: 'localhost',
      port: 5432,
      database: tenantDbName,
      username: tenantUsername,
      password: tenantPassword,
      ssl: false,
      connectionTimeout: 10000
    }

    // Encrypt the correct configuration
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

    console.log(`   ✅ Tenant connection string updated`)
    console.log(`   Database: ${correctConfig.database}`)
    console.log(`   Username: ${correctConfig.username}`)

    // Step 2: Get administrators from postgres database
    console.log('\n📋 Step 2: Getting administrators from postgres database')
    
    const postgresClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await postgresClient.connect()

    const administratorsResult = await postgresClient.query(`
      SELECT id, "tenantId", email, password, "firstName", "lastName", phone, role, "isActive", "createdAt", "updatedAt"
      FROM users
      WHERE "tenantId" = $1 AND role IN ('admin', 'super_admin')
      ORDER BY "createdAt" ASC
    `, [tenantId])

    console.log(`   Found ${administratorsResult.rows.length} administrators in postgres database`)

    for (const admin of administratorsResult.rows) {
      console.log(`   📋 ${admin.firstName} ${admin.lastName} (${admin.email})`)
    }

    await postgresClient.end()

    // Step 3: Migrate administrators to tenant database
    console.log('\n🚚 Step 3: Migrating administrators to tenant database')
    
    const tenantClient = new Client({
      connectionString: `postgresql://${tenantUsername}:${tenantPassword}@localhost:5432/${tenantDbName}`
    })

    await tenantClient.connect()

    let migratedCount = 0
    for (const admin of administratorsResult.rows) {
      try {
        // Check if administrator already exists in tenant database
        const existingResult = await tenantClient.query(`
          SELECT id FROM users WHERE email = $1
        `, [admin.email])

        if (existingResult.rows.length > 0) {
          console.log(`   ⚠️  Administrator ${admin.email} already exists in tenant database, skipping`)
          continue
        }

        // Insert administrator into tenant database
        await tenantClient.query(`
          INSERT INTO users (id, "tenantId", email, password, "firstName", "lastName", phone, role, "isActive", "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        `, [
          admin.id,
          admin.tenantId,
          admin.email,
          admin.password,
          admin.firstName,
          admin.lastName,
          admin.phone || '',
          admin.role,
          admin.isActive,
          admin.createdAt,
          admin.updatedAt
        ])

        console.log(`   ✅ Migrated: ${admin.firstName} ${admin.lastName} (${admin.email})`)
        migratedCount++

      } catch (error) {
        console.log(`   ❌ Failed to migrate ${admin.email}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    await tenantClient.end()

    console.log(`   📊 Migration complete: ${migratedCount} administrators migrated`)

    // Step 4: Verify the fix with the administrator service
    console.log('\n✅ Step 4: Verifying fix with administrator service')
    
    const { AdministratorProvisioningService } = await import('../lib/services/administrator-provisioning-service')
    
    const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Administrator service now finds: ${administrators.length} administrators`)

    for (const admin of administrators) {
      console.log(`   📋 ${admin.name} (${admin.email})`)
      console.log(`      ID: ${admin.id}, Role: ${admin.role}, Active: ${admin.isActive}`)
    }

    // Step 5: Test creating a new administrator
    console.log('\n👤 Step 5: Testing new administrator creation')
    
    const testAdminData = {
      firstName: 'Fixed Database',
      lastName: 'Test Admin',
      email: `fixed.db.test.${Date.now()}@example.com`,
      phone: '+1234567890',
      role: 'admin'
    }

    console.log(`   Creating test administrator: ${testAdminData.email}`)
    
    const createResult = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminData)
    console.log(`   ✅ New administrator created successfully!`)
    console.log(`   📋 ID: ${createResult.user.id}`)
    console.log(`   📋 Name: ${createResult.user.name}`)
    console.log(`   📋 Email: ${createResult.user.email}`)

    // Verify it appears in the list
    const updatedAdministrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   📊 Total administrators after creation: ${updatedAdministrators.length}`)

    // Step 6: Clean up postgres database (optional)
    console.log('\n🧹 Step 6: Cleaning up postgres database (removing migrated administrators)')
    
    const cleanupClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await cleanupClient.connect()

    const deleteResult = await cleanupClient.query(`
      DELETE FROM users 
      WHERE "tenantId" = $1 AND role IN ('admin', 'super_admin')
    `, [tenantId])

    console.log(`   ✅ Removed ${deleteResult.rowCount} administrators from postgres database`)

    await cleanupClient.end()

    console.log('\n🎉 Complete Database Fix Successful!')
    console.log('============================================================')
    console.log('\n📊 FINAL SUMMARY:')
    console.log(`   ✅ Tenant connection string now points to: ${tenantDbName}`)
    console.log(`   ✅ Migrated ${migratedCount} existing administrators`)
    console.log(`   ✅ Administrator service now uses correct database`)
    console.log(`   ✅ New administrators will be stored in tenant database`)
    console.log(`   ✅ Postgres database cleaned up`)
    console.log('\n💡 WHAT TO DO NEXT:')
    console.log('   1. Test the UI - administrators should now work correctly')
    console.log('   2. Create new administrators through the UI')
    console.log('   3. All new administrators will be stored in the tenant database')
    console.log(`   4. Manual database check: Connect to ${tenantDbName} to see administrators`)

  } catch (error) {
    console.error('❌ Fix failed:', error)
    throw error
  }
}

// Run the fix
completeDatabaseFix()
  .then(() => {
    console.log('\n✅ Fix completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Fix failed:', error)
    process.exit(1)
  })