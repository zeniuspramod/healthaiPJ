/**
 * Diagnose Database Connection Mismatch
 * 
 * This script investigates where administrators are actually being stored
 * vs where you're manually checking, to identify the connection mismatch.
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'
import { prisma } from '../lib/db'

async function diagnoseDatabaseConnectionMismatch() {
  console.log('🔍 Diagnosing Database Connection Mismatch')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Step 1: Get the exact connection string the service is using
    console.log('\n🎯 Step 1: Getting exact connection string used by service')
    
    const result = await prisma.$queryRaw`
      SELECT "deploymentModel", "databasePassword"
      FROM tenants 
      WHERE id = ${tenantId}
    ` as any[]

    if (!result || result.length === 0) {
      throw new Error(`Tenant not found: ${tenantId}`)
    }

    const tenant = result[0]
    console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    console.log(`   Has Database Password: ${!!tenant.databasePassword}`)

    if (tenant.deploymentModel === 'isolated' && tenant.databasePassword) {
      // Decrypt the connection string
      const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
      const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
      
      console.log(`   🔗 Decrypted Connection String:`)
      console.log(`   ${connectionString}`)
      
      // Parse the connection string to show components
      const url = new URL(connectionString)
      console.log(`   📋 Host: ${url.hostname}`)
      console.log(`   📋 Port: ${url.port}`)
      console.log(`   📋 Database: ${url.pathname.substring(1)}`)
      console.log(`   📋 Username: ${url.username}`)
      console.log(`   📋 Password: ${url.password ? '[HIDDEN]' : 'None'}`)

      // Step 2: Connect using the exact same connection string and check data
      console.log('\n🔍 Step 2: Connecting with exact service connection string')
      const client = new Client({ connectionString })
      await client.connect()

      try {
        // Check database name
        const dbNameResult = await client.query('SELECT current_database()')
        console.log(`   📋 Connected to database: ${dbNameResult.rows[0].current_database}`)

        // Check if users table exists
        const tableCheck = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'users'
          );
        `)
        
        console.log(`   📋 Users table exists: ${tableCheck.rows[0].exists}`)

        if (tableCheck.rows[0].exists) {
          // Get table schema
          const schemaResult = await client.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public' 
            AND table_name = 'users'
            ORDER BY ordinal_position
          `)
          
          console.log(`   📋 Users table schema:`)
          for (const column of schemaResult.rows) {
            console.log(`      ${column.column_name}: ${column.data_type} (nullable: ${column.is_nullable})`)
          }

          // Count total users
          const countResult = await client.query('SELECT COUNT(*) FROM users')
          console.log(`   📋 Total users in table: ${countResult.rows[0].count}`)

          // Get all users
          const usersResult = await client.query(`
            SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt", "tenantId"
            FROM users
            ORDER BY "createdAt" DESC
          `)
          
          console.log(`   📋 All users found:`)
          for (const user of usersResult.rows) {
            console.log(`      ${user.firstName} ${user.lastName} (${user.email})`)
            console.log(`         ID: ${user.id}`)
            console.log(`         Role: ${user.role}`)
            console.log(`         Tenant: ${user.tenantId}`)
            console.log(`         Created: ${user.createdAt}`)
          }

          // Check for users with our specific tenant ID
          const tenantUsersResult = await client.query(`
            SELECT COUNT(*) FROM users WHERE "tenantId" = $1
          `, [tenantId])
          console.log(`   📋 Users for tenant ${tenantId}: ${tenantUsersResult.rows[0].count}`)

        } else {
          console.log(`   ❌ Users table does not exist in this database`)
        }

        // Step 3: Show all tables in this database
        console.log('\n📋 Step 3: All tables in this database')
        const tablesResult = await client.query(`
          SELECT table_name 
          FROM information_schema.tables 
          WHERE table_schema = 'public'
          ORDER BY table_name
        `)
        
        console.log(`   Found ${tablesResult.rows.length} tables:`)
        for (const table of tablesResult.rows) {
          console.log(`      ${table.table_name}`)
        }

      } finally {
        await client.end()
      }

      // Step 4: Test what the service actually returns
      console.log('\n🧪 Step 4: Testing what the service returns')
      const serviceAdmins = await AdministratorProvisioningService.listAdministrators(tenantId)
      console.log(`   Service returns ${serviceAdmins.length} administrators:`)
      
      for (const admin of serviceAdmins) {
        console.log(`   📋 ${admin.name} (${admin.email})`)
        console.log(`      ID: ${admin.id}`)
        console.log(`      Role: ${admin.role}`)
        console.log(`      Active: ${admin.isActive}`)
        console.log(`      Created: ${admin.createdAt}`)
      }

      // Step 5: Create a test administrator and track exactly where it goes
      console.log('\n👤 Step 5: Creating test administrator and tracking storage')
      const testAdminData = {
        firstName: 'Debug',
        lastName: 'Test',
        email: `debug.test.${Date.now()}@example.com`,
        role: 'admin'
      }

      console.log(`   Creating administrator: ${testAdminData.email}`)
      const createResult = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminData)
      console.log(`   ✅ Service says administrator created with ID: ${createResult.user.id}`)

      // Immediately check if it appears in the database
      const verifyClient = new Client({ connectionString })
      await verifyClient.connect()

      try {
        const verifyResult = await verifyClient.query(`
          SELECT id, email, "firstName", "lastName", role, "createdAt"
          FROM users
          WHERE email = $1
        `, [testAdminData.email])

        if (verifyResult.rows.length > 0) {
          console.log(`   ✅ Administrator found in database immediately after creation!`)
          const user = verifyResult.rows[0]
          console.log(`      ID: ${user.id}`)
          console.log(`      Name: ${user.firstName} ${user.lastName}`)
          console.log(`      Email: ${user.email}`)
          console.log(`      Created: ${user.createdAt}`)
        } else {
          console.log(`   ❌ Administrator NOT found in database after creation`)
          console.log(`   🚨 This indicates a serious issue with the storage logic`)
        }

        // Check total count again
        const newCountResult = await verifyClient.query('SELECT COUNT(*) FROM users')
        console.log(`   📋 Total users after creation: ${newCountResult.rows[0].count}`)

      } finally {
        await verifyClient.end()
      }

    } else {
      console.log(`   ❌ Tenant is not isolated or has no database configuration`)
    }

    // Step 6: Manual connection instructions
    console.log('\n📋 Step 6: Manual Connection Instructions')
    console.log('   To manually check this database, use these connection details:')
    
    if (tenant.deploymentModel === 'isolated' && tenant.databasePassword) {
      const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
      const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
      const url = new URL(connectionString)
      
      console.log(`   Host: ${url.hostname}`)
      console.log(`   Port: ${url.port}`)
      console.log(`   Database: ${url.pathname.substring(1)}`)
      console.log(`   Username: ${url.username}`)
      console.log(`   Password: ${url.password}`)
      console.log(`   `)
      console.log(`   Full connection string: ${connectionString}`)
      console.log(`   `)
      console.log(`   SQL to run: SELECT * FROM users;`)
    }

    console.log('\n🎉 Database Connection Mismatch Diagnosis Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
    throw error
  }
}

// Run the diagnosis
diagnoseDatabaseConnectionMismatch()
  .then(() => {
    console.log('\n✅ Diagnosis completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Diagnosis failed:', error)
    process.exit(1)
  })