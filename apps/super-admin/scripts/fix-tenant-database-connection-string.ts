/**
 * Fix Tenant Database Connection String
 * 
 * This script fixes the incorrect connection string that points to the wrong database
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

async function fixTenantDatabaseConnectionString() {
  console.log('🔧 Fixing Tenant Database Connection String')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Step 1: Get current tenant and database instance info
    console.log('\n📋 Step 1: Getting current tenant info')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant || !tenant.databaseInstance) {
      throw new Error('Tenant or database instance not found')
    }

    const dbInstance = tenant.databaseInstance
    console.log(`   Current stored database name: ${tenant.databaseName}`)
    console.log(`   Current stored username: ${tenant.databaseUsername}`)
    console.log(`   Database instance database: ${dbInstance.database}`)
    console.log(`   Database instance username: ${dbInstance.username}`)

    // Step 2: Check what databases actually exist
    console.log('\n🔍 Step 2: Checking what databases actually exist')
    const adminClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await adminClient.connect()

    // Check for tenant database
    const tenantDbName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const dbCheckResult = await adminClient.query(`
      SELECT 1 FROM pg_database WHERE datname = $1
    `, [tenantDbName])

    console.log(`   Tenant database '${tenantDbName}' exists: ${dbCheckResult.rows.length > 0}`)

    // Check for tenant user
    const tenantUsername = `user_${tenantId.substring(0, 8)}`
    const userCheckResult = await adminClient.query(`
      SELECT 1 FROM pg_roles WHERE rolname = $1
    `, [tenantUsername])

    console.log(`   Tenant user '${tenantUsername}' exists: ${userCheckResult.rows.length > 0}`)

    await adminClient.end()

    // Step 3: Determine the correct connection details
    console.log('\n🎯 Step 3: Determining correct connection details')
    
    let correctDatabase: string
    let correctUsername: string
    let correctPassword: string

    if (dbCheckResult.rows.length > 0 && userCheckResult.rows.length > 0) {
      // Both tenant database and user exist - use them
      correctDatabase = tenantDbName
      correctUsername = tenantUsername
      
      // We need to get the password from the database instance
      // The password is stored encrypted, let's decrypt it using the same method as DatabaseIsolationService
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
      const keyBuffer = require('crypto').createHash('sha256').update(key).digest()
      const parts = dbInstance.password.split(':')
      const iv = Buffer.from(parts[0], 'hex')
      const encryptedText = parts[1]
      const decipher = require('crypto').createDecipheriv('aes-256-cbc', keyBuffer, iv)
      let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      correctPassword = decrypted
      
      console.log(`   ✅ Using tenant-specific database and user`)
      console.log(`   Database: ${correctDatabase}`)
      console.log(`   Username: ${correctUsername}`)
      
    } else if (dbCheckResult.rows.length > 0) {
      // Tenant database exists but not user - use postgres user
      correctDatabase = tenantDbName
      correctUsername = 'postgres'
      correctPassword = 'postgres'
      
      console.log(`   ⚠️  Using tenant database with postgres user`)
      console.log(`   Database: ${correctDatabase}`)
      console.log(`   Username: ${correctUsername}`)
      
    } else {
      throw new Error('Tenant database does not exist - cannot fix connection string')
    }

    // Step 4: Build the correct connection string
    console.log('\n🔗 Step 4: Building correct connection string')
    const correctConfig = {
      host: 'localhost',
      port: 5432,
      database: correctDatabase,
      username: correctUsername,
      password: correctPassword,
      ssl: false,
      connectionTimeout: 10000
    }

    const correctConnectionString = DatabaseEncryptionService.buildConnectionString(correctConfig)
    console.log(`   Correct connection string: ${correctConnectionString}`)

    // Step 5: Test the correct connection
    console.log('\n🧪 Step 5: Testing correct connection')
    try {
      const testClient = new Client({ connectionString: correctConnectionString })
      await testClient.connect()
      
      // Check if users table exists
      const tableCheck = await testClient.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'users'
        );
      `)
      
      console.log(`   ✅ Connection successful`)
      console.log(`   Users table exists: ${tableCheck.rows[0].exists}`)

      if (tableCheck.rows[0].exists) {
        // Check current users in the correct database
        const usersResult = await testClient.query(`
          SELECT COUNT(*) FROM users WHERE "tenantId" = $1
        `, [tenantId])
        
        console.log(`   Users in correct database: ${usersResult.rows[0].count}`)
      }

      await testClient.end()
    } catch (error) {
      console.log(`   ❌ Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      throw error
    }

    // Step 6: Update the tenant record with correct connection string
    console.log('\n💾 Step 6: Updating tenant record with correct connection string')
    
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

    console.log(`   ✅ Tenant record updated with correct connection string`)

    // Step 7: Verify the fix
    console.log('\n✅ Step 7: Verifying the fix')
    
    // Test the administrator service with the fixed connection
    const { AdministratorProvisioningService } = await import('../lib/services/administrator-provisioning-service')
    
    const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Administrators found with fixed connection: ${administrators.length}`)

    for (const admin of administrators) {
      console.log(`   📋 ${admin.name} (${admin.email})`)
    }

    console.log('\n🎉 Tenant Database Connection String Fixed Successfully!')
    console.log('============================================================')
    console.log('\n📊 SUMMARY:')
    console.log(`   ✅ Connection string now points to: ${correctDatabase}`)
    console.log(`   ✅ Using username: ${correctUsername}`)
    console.log(`   ✅ Administrator service now uses correct database`)
    console.log(`   ✅ New administrators will be stored in tenant database`)

  } catch (error) {
    console.error('❌ Fix failed:', error)
    throw error
  }
}

// Run the fix
fixTenantDatabaseConnectionString()
  .then(() => {
    console.log('\n✅ Fix completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Fix failed:', error)
    process.exit(1)
  })