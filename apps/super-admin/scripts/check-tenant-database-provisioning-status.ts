/**
 * Check Tenant Database Provisioning Status
 * 
 * This script checks if the tenant actually has proper database provisioning completed
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

async function checkTenantDatabaseProvisioningStatus() {
  console.log('🔍 Checking Tenant Database Provisioning Status')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Step 1: Check tenant record
    console.log('\n📋 Step 1: Checking tenant record')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      throw new Error(`Tenant not found: ${tenantId}`)
    }

    console.log(`   Tenant Name: ${tenant.name}`)
    console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    console.log(`   Database Host: ${tenant.databaseHost || 'Not set'}`)
    console.log(`   Database Port: ${tenant.databasePort || 'Not set'}`)
    console.log(`   Database Name: ${tenant.databaseName || 'Not set'}`)
    console.log(`   Database Username: ${tenant.databaseUsername || 'Not set'}`)
    console.log(`   Has Database Password: ${!!tenant.databasePassword}`)
    console.log(`   Has Dedicated Database URL: ${!!tenant.dedicatedDatabaseUrl}`)
    console.log(`   Database Instance: ${tenant.databaseInstance ? 'Yes' : 'No'}`)

    // Step 2: Check what the stored connection string actually points to
    console.log('\n🔗 Step 2: Checking stored connection string')
    if (tenant.databasePassword) {
      try {
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
        const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        
        console.log(`   Stored Connection String: ${connectionString}`)
        
        // Parse the connection string
        const url = new URL(connectionString)
        console.log(`   Host: ${url.hostname}`)
        console.log(`   Port: ${url.port}`)
        console.log(`   Database: ${url.pathname.substring(1)}`)
        console.log(`   Username: ${url.username}`)
        console.log(`   Password: ${url.password ? '[HIDDEN]' : 'None'}`)

        // Step 3: Check if this database actually exists
        console.log('\n🔍 Step 3: Checking if the database actually exists')
        
        // First, connect to postgres database to check if tenant database exists
        const adminClient = new Client({
          host: url.hostname,
          port: parseInt(url.port),
          user: 'postgres', // Use admin user to check
          password: 'postgres',
          database: 'postgres'
        })

        await adminClient.connect()

        // Check if the tenant database exists
        const dbCheckResult = await adminClient.query(`
          SELECT 1 FROM pg_database WHERE datname = $1
        `, [url.pathname.substring(1)])

        console.log(`   Tenant database exists: ${dbCheckResult.rows.length > 0}`)

        // Check if the tenant user exists
        const userCheckResult = await adminClient.query(`
          SELECT 1 FROM pg_roles WHERE rolname = $1
        `, [url.username])

        console.log(`   Tenant user exists: ${userCheckResult.rows.length > 0}`)

        await adminClient.end()

        // Step 4: Try to connect using the tenant credentials
        console.log('\n🔐 Step 4: Testing tenant database connection')
        
        if (dbCheckResult.rows.length > 0 && userCheckResult.rows.length > 0) {
          try {
            const tenantClient = new Client({ connectionString })
            await tenantClient.connect()
            
            // Check if users table exists in tenant database
            const tableCheck = await tenantClient.query(`
              SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'users'
              );
            `)
            
            console.log(`   Can connect to tenant database: ✅`)
            console.log(`   Users table exists in tenant database: ${tableCheck.rows[0].exists}`)

            if (tableCheck.rows[0].exists) {
              // Check users in tenant database
              const usersResult = await tenantClient.query(`
                SELECT COUNT(*) FROM users WHERE "tenantId" = $1
              `, [tenantId])
              
              console.log(`   Users in tenant database: ${usersResult.rows[0].count}`)
            }

            await tenantClient.end()
          } catch (error) {
            console.log(`   Cannot connect to tenant database: ❌`)
            console.log(`   Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
          }
        } else {
          console.log(`   Cannot test connection - database or user doesn't exist`)
        }

      } catch (error) {
        console.log(`   Error decrypting connection string: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    } else {
      console.log(`   No database password stored`)
    }

    // Step 5: Check database instance record
    console.log('\n🏗️ Step 5: Checking database instance record')
    if (tenant.databaseInstance) {
      const dbInstance = tenant.databaseInstance
      console.log(`   Database Instance ID: ${dbInstance.id}`)
      console.log(`   Status: ${dbInstance.status}`)
      console.log(`   Host: ${dbInstance.host}`)
      console.log(`   Port: ${dbInstance.port}`)
      console.log(`   Database: ${dbInstance.database}`)
      console.log(`   Username: ${dbInstance.username}`)
      console.log(`   Version: ${dbInstance.version}`)
      console.log(`   Created: ${dbInstance.createdAt}`)
      console.log(`   Updated: ${dbInstance.updatedAt}`)
    } else {
      console.log(`   No database instance record found`)
    }

    // Step 6: Check database configuration history
    console.log('\n📜 Step 6: Checking database configuration history')
    const configHistory = await prisma.databaseConfigHistory.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 5
    })

    console.log(`   Configuration history entries: ${configHistory.length}`)
    for (const entry of configHistory) {
      console.log(`   - ${entry.action} by ${entry.changedBy} at ${entry.createdAt}`)
      if (entry.changes) {
        console.log(`     Changes: ${JSON.stringify(entry.changes, null, 2)}`)
      }
    }

    console.log('\n🎉 Database Provisioning Status Check Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Check failed:', error)
    throw error
  }
}

// Run the check
checkTenantDatabaseProvisioningStatus()
  .then(() => {
    console.log('\n✅ Check completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Check failed:', error)
    process.exit(1)
  })