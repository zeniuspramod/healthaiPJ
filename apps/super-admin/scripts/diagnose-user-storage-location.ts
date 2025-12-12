/**
 * Diagnose User Storage Location
 * 
 * This script investigates where tenant administrators are actually being stored
 * when created through the UI, since they're not appearing in expected databases.
 */

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { prisma } from '../lib/db'
import { Client } from 'pg'

async function diagnoseUserStorageLocation() {
  console.log('🔍 Diagnosing User Storage Location')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064' // From your screenshot

  try {
    // Step 1: Get tenant information
    console.log('\n📋 Step 1: Getting tenant information')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true,
        databasePassword: true,
        databaseSSL: true
      }
    })

    if (!tenant) {
      console.log('❌ Tenant not found')
      return
    }

    console.log(`✅ Tenant: ${tenant.name}`)
    console.log(`   ID: ${tenant.id}`)
    console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    console.log(`   Has Database Config: ${!!tenant.databasePassword}`)

    // Step 2: Test database target determination
    console.log('\n🎯 Step 2: Testing database target determination')
    const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenantId)
    console.log(`   Database Type: ${databaseTarget.type}`)
    console.log(`   Has Connection String: ${!!databaseTarget.connectionString}`)

    if (databaseTarget.connectionString) {
      console.log(`   Connection String Preview: ${databaseTarget.connectionString.substring(0, 50)}...`)
    }

    // Step 3: Check administrators from service
    console.log('\n👥 Step 3: Checking administrators from service')
    const administrators = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Found ${administrators.length} administrators`)

    for (const admin of administrators) {
      console.log(`   📋 Administrator: ${admin.name} (${admin.email})`)
      console.log(`      ID: ${admin.id}`)
      console.log(`      Role: ${admin.role}`)
      console.log(`      Active: ${admin.isActive}`)
      console.log(`      Created: ${admin.createdAt}`)
    }

    // Step 4: Check isolated database directly
    if (databaseTarget.type === 'isolated' && databaseTarget.connectionString) {
      console.log('\n🔍 Step 4: Checking isolated database directly')
      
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
        }

      } catch (dbError) {
        console.log(`   ❌ Error connecting to isolated database: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`)
      } finally {
        if (client) {
          await client.end()
        }
      }
    }

    // Step 5: Check super admin portal database
    console.log('\n🏢 Step 5: Checking super admin portal database')
    try {
      // Check if there's a users table in the super admin database
      const superAdminUsers = await prisma.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name LIKE '%user%'
      `
      console.log(`   Tables with 'user' in name:`, superAdminUsers)

      // Check super_admins table
      const superAdmins = await prisma.superAdmin.findMany({
        select: { id: true, email: true, firstName: true, lastName: true }
      })
      console.log(`   Super Admins: ${superAdmins.length}`)

    } catch (error) {
      console.log(`   ❌ Error checking super admin database: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // Step 6: Check if there's a separate tenant portal database
    console.log('\n🏥 Step 6: Checking for tenant portal database')
    
    // Try to connect to a potential shared tenant database
    const sharedTenantDbUrl = process.env.TENANT_DATABASE_URL || process.env.DATABASE_URL?.replace('super_admin', 'tenant_portal')
    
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

    // Step 7: Check environment variables
    console.log('\n🔧 Step 7: Checking environment variables')
    console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? 'Set' : 'Not set'}`)
    console.log(`   TENANT_DATABASE_URL: ${process.env.TENANT_DATABASE_URL ? 'Set' : 'Not set'}`)
    console.log(`   NEXTAUTH_URL: ${process.env.NEXTAUTH_URL || 'Not set'}`)

    console.log('\n🎉 Diagnosis Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
    throw error
  }
}

// Run the diagnosis
diagnoseUserStorageLocation()
  .then(() => {
    console.log('\n✅ Diagnosis completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Diagnosis failed:', error)
    process.exit(1)
  })