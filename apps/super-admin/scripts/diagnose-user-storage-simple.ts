/**
 * Simple User Storage Diagnosis
 * 
 * This script investigates where tenant administrators are being stored
 * without relying on Prisma schema fields that might not be generated yet.
 */

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { Client } from 'pg'

async function diagnoseUserStorageSimple() {
  console.log('🔍 Simple User Storage Diagnosis')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064' // From your screenshot

  try {
    // Step 1: Check administrators from service
    console.log('\n👥 Step 1: Checking administrators from service')
    const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Found ${administrators.length} administrators`)

    for (const admin of administrators) {
      console.log(`   📋 Administrator: ${admin.name} (${admin.email})`)
      console.log(`      ID: ${admin.id}`)
      console.log(`      Role: ${admin.role}`)
      console.log(`      Active: ${admin.isActive}`)
      console.log(`      Created: ${admin.createdAt}`)
    }

    // Step 2: Test database target determination
    console.log('\n🎯 Step 2: Testing database target determination')
    try {
      const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenantId)
      console.log(`   Database Type: ${databaseTarget.type}`)
      console.log(`   Has Connection String: ${!!databaseTarget.connectionString}`)

      if (databaseTarget.connectionString) {
        console.log(`   Connection String Preview: ${databaseTarget.connectionString.substring(0, 50)}...`)
        
        // Step 3: Check isolated database directly
        console.log('\n🔍 Step 3: Checking isolated database directly')
        
        let client: Client | null = null
        try {
          client = new Client({ connectionString: databaseTarget.connectionString })
          await client.connect()
          console.log('   ✅ Connected to isolated database')

          // Check if users table exists
          const tableCheck = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_schema = 'public' 
              AND table_name = 'users'
            );
          `)
          
          const usersTableExists = tableCheck.rows[0].exists
          console.log(`   Users table exists: ${usersTableExists ? '✅' : '❌'}`)

          if (usersTableExists) {
            // Count users
            const userCount = await client.query('SELECT COUNT(*) FROM users')
            console.log(`   Total users in isolated DB: ${userCount.rows[0].count}`)

            // Get all users
            const users = await client.query(`
              SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
              FROM users
              ORDER BY "createdAt" DESC
            `)

            console.log(`   📋 Users in isolated database:`)
            for (const user of users.rows) {
              console.log(`      - ${user.firstName} ${user.lastName} (${user.email})`)
              console.log(`        ID: ${user.id}`)
              console.log(`        Role: ${user.role}`)
              console.log(`        Active: ${user.isActive}`)
              console.log(`        Created: ${user.createdAt}`)
            }

            // Check if the administrators from the service match the database
            console.log('\n🔄 Step 4: Comparing service results with database')
            for (const admin of administrators) {
              const dbUser = users.rows.find(u => u.email === admin.email)
              if (dbUser) {
                console.log(`   ✅ ${admin.email} found in database`)
              } else {
                console.log(`   ❌ ${admin.email} NOT found in database`)
              }
            }
          }

        } catch (dbError) {
          console.log(`   ❌ Error connecting to isolated database: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`)
        } finally {
          if (client) {
            await client.end()
          }
        }
      }
    } catch (targetError) {
      console.log(`   ❌ Error determining database target: ${targetError instanceof Error ? targetError.message : 'Unknown error'}`)
    }

    // Step 5: Check environment variables
    console.log('\n🔧 Step 5: Checking environment variables')
    console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? 'Set' : 'Not set'}`)
    console.log(`   TENANT_DATABASE_URL: ${process.env.TENANT_DATABASE_URL ? 'Set' : 'Not set'}`)

    // Step 6: Check if there's a shared tenant database
    console.log('\n🏥 Step 6: Checking for shared tenant database')
    
    const sharedTenantDbUrl = process.env.TENANT_DATABASE_URL
    
    if (sharedTenantDbUrl && sharedTenantDbUrl !== process.env.DATABASE_URL) {
      console.log(`   Trying shared tenant database...`)
      
      let tenantClient: Client | null = null
      try {
        tenantClient = new Client({ connectionString: sharedTenantDbUrl })
        await tenantClient.connect()
        console.log('   ✅ Connected to shared tenant database')

        // Check for users table
        const tenantTableCheck = await tenantClient.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'users'
          );
        `)
        
        const tenantUsersTableExists = tenantTableCheck.rows[0].exists
        console.log(`   Users table exists in shared tenant DB: ${tenantUsersTableExists ? '✅' : '❌'}`)

        if (tenantUsersTableExists) {
          const tenantUsers = await tenantClient.query(`
            SELECT id, email, "firstName", "lastName", role, "isActive", "tenantId", "createdAt"
            FROM users
            WHERE "tenantId" = $1
            ORDER BY "createdAt" DESC
          `, [tenantId])

          console.log(`   📋 Users for tenant ${tenantId} in shared DB: ${tenantUsers.rows.length}`)
          for (const user of tenantUsers.rows) {
            console.log(`      - ${user.firstName} ${user.lastName} (${user.email})`)
            console.log(`        ID: ${user.id}`)
            console.log(`        Role: ${user.role}`)
            console.log(`        Active: ${user.isActive}`)
            console.log(`        Created: ${user.createdAt}`)
          }

          // Check if the administrators from the service match the shared database
          console.log('\n🔄 Step 7: Comparing service results with shared database')
          for (const admin of administrators) {
            const dbUser = tenantUsers.rows.find(u => u.email === admin.email)
            if (dbUser) {
              console.log(`   ✅ ${admin.email} found in shared database`)
            } else {
              console.log(`   ❌ ${admin.email} NOT found in shared database`)
            }
          }
        }

      } catch (tenantDbError) {
        console.log(`   ❌ Error connecting to shared tenant database: ${tenantDbError instanceof Error ? tenantDbError.message : 'Unknown error'}`)
      } finally {
        if (tenantClient) {
          await tenantClient.end()
        }
      }
    } else {
      console.log(`   No separate tenant database URL configured`)
    }

    console.log('\n🎉 Diagnosis Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
    throw error
  }
}

// Run the diagnosis
diagnoseUserStorageSimple()
  .then(() => {
    console.log('\n✅ Diagnosis completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Diagnosis failed:', error)
    process.exit(1)
  })