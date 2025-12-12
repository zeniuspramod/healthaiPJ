/**
 * Test UI Administrator Creation Flow
 * 
 * This script tests the complete administrator creation flow from the UI perspective
 * and investigates where the administrators are actually being stored.
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { Client } from 'pg'
import { prisma } from '../lib/db'

async function testUIAdminCreationFlow() {
  console.log('🧪 Testing UI Administrator Creation Flow')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Step 1: Check current state - what administrators are shown in UI
    console.log('\n📋 Step 1: Checking current administrators shown in UI')
    const currentAdmins = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Found ${currentAdmins.length} administrators in UI:`)
    
    for (const admin of currentAdmins) {
      console.log(`   📋 ${admin.name} (${admin.email}) - ID: ${admin.id}`)
      console.log(`      Role: ${admin.role}, Active: ${admin.isActive}`)
      console.log(`      Created: ${admin.createdAt}`)
    }

    // Step 2: Determine database target for this tenant
    console.log('\n🎯 Step 2: Determining database target for tenant')
    const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenantId)
    console.log(`   Database Type: ${databaseTarget.type}`)
    console.log(`   Has Connection String: ${!!databaseTarget.connectionString}`)

    // Step 3: Check what's actually in the tenant's isolated database
    console.log('\n🔍 Step 3: Checking tenant isolated database directly')
    if (databaseTarget.type === 'isolated' && databaseTarget.connectionString) {
      const client = new Client({ connectionString: databaseTarget.connectionString })
      await client.connect()

      try {
        // Check if users table exists
        const tableCheck = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'users'
          );
        `)
        
        console.log(`   Users table exists: ${tableCheck.rows[0].exists}`)

        if (tableCheck.rows[0].exists) {
          // Check users in the database
          const usersResult = await client.query(`
            SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
            FROM users
            ORDER BY "createdAt" DESC
          `)
          
          console.log(`   Found ${usersResult.rows.length} users in isolated database:`)
          for (const user of usersResult.rows) {
            console.log(`   📋 ${user.firstName} ${user.lastName} (${user.email})`)
            console.log(`      ID: ${user.id}, Role: ${user.role}, Active: ${user.isActive}`)
            console.log(`      Created: ${user.createdAt}`)
          }
        }
      } finally {
        await client.end()
      }
    }

    // Step 4: Check super admin database
    console.log('\n🔍 Step 4: Checking super admin database')
    try {
      // Check if there's a users table in super admin database
      const superAdminUsers = await prisma.$queryRaw`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'users'
        );
      ` as any[]
      
      console.log(`   Users table exists in super admin DB: ${superAdminUsers[0]?.exists || false}`)
      
      if (superAdminUsers[0]?.exists) {
        const users = await prisma.$queryRaw`
          SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
          FROM users
          ORDER BY "createdAt" DESC
        ` as any[]
        
        console.log(`   Found ${users.length} users in super admin database:`)
        for (const user of users) {
          console.log(`   📋 ${user.firstName} ${user.lastName} (${user.email})`)
          console.log(`      ID: ${user.id}, Role: ${user.role}, Active: ${user.isActive}`)
        }
      }
    } catch (error) {
      console.log(`   No users table in super admin database (expected)`)
    }

    // Step 5: Check shared tenant database (if configured)
    console.log('\n🔍 Step 5: Checking shared tenant database')
    const sharedDbUrl = process.env.TENANT_DATABASE_URL
    if (sharedDbUrl) {
      console.log(`   Shared DB URL configured: ${sharedDbUrl.substring(0, 50)}...`)
      
      const sharedClient = new Client({ connectionString: sharedDbUrl })
      try {
        await sharedClient.connect()
        
        // Check if users table exists
        const tableCheck = await sharedClient.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'users'
          );
        `)
        
        console.log(`   Users table exists in shared DB: ${tableCheck.rows[0].exists}`)

        if (tableCheck.rows[0].exists) {
          // Check users for this tenant
          const usersResult = await sharedClient.query(`
            SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt", "tenantId"
            FROM users
            WHERE "tenantId" = $1
            ORDER BY "createdAt" DESC
          `, [tenantId])
          
          console.log(`   Found ${usersResult.rows.length} users for tenant ${tenantId} in shared database:`)
          for (const user of usersResult.rows) {
            console.log(`   📋 ${user.firstName} ${user.lastName} (${user.email})`)
            console.log(`      ID: ${user.id}, Role: ${user.role}, Active: ${user.isActive}`)
            console.log(`      Tenant: ${user.tenantId}`)
          }

          // Also check all users to see if they're stored without tenantId filter
          const allUsersResult = await sharedClient.query(`
            SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt", "tenantId"
            FROM users
            ORDER BY "createdAt" DESC
            LIMIT 10
          `)
          
          console.log(`   Found ${allUsersResult.rows.length} total users in shared database (showing first 10):`)
          for (const user of allUsersResult.rows) {
            console.log(`   📋 ${user.firstName} ${user.lastName} (${user.email})`)
            console.log(`      ID: ${user.id}, Tenant: ${user.tenantId || 'NULL'}`)
          }
        }
      } catch (error) {
        console.log(`   Error connecting to shared database: ${error}`)
      } finally {
        await sharedClient.end()
      }
    } else {
      console.log(`   No shared database URL configured`)
    }

    // Step 6: Test creating a new administrator through the service
    console.log('\n👤 Step 6: Testing administrator creation through service')
    const testAdminData = {
      firstName: 'UI Test',
      lastName: 'Administrator',
      email: `ui.test.admin.${Date.now()}@example.com`,
      phone: '+1234567890',
      role: 'admin'
    }

    console.log(`   Creating administrator: ${testAdminData.firstName} ${testAdminData.lastName}`)
    console.log(`   Email: ${testAdminData.email}`)

    const createResult = await AdministratorProvisioningService.createAdministrator(tenantId, testAdminData)
    console.log(`   ✅ Administrator created successfully!`)
    console.log(`   📋 User ID: ${createResult.user.id}`)
    console.log(`   📋 Name: ${createResult.user.name}`)
    console.log(`   📋 Email: ${createResult.user.email}`)
    console.log(`   📋 Temporary Password: ${createResult.temporaryPassword}`)

    // Step 7: Verify where the new administrator was actually stored
    console.log('\n🔍 Step 7: Verifying where the new administrator was stored')
    
    // Check isolated database again
    if (databaseTarget.type === 'isolated' && databaseTarget.connectionString) {
      const client = new Client({ connectionString: databaseTarget.connectionString })
      await client.connect()

      try {
        const usersResult = await client.query(`
          SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
          FROM users
          WHERE email = $1
        `, [testAdminData.email])
        
        if (usersResult.rows.length > 0) {
          console.log(`   ✅ Found new administrator in isolated database!`)
          const user = usersResult.rows[0]
          console.log(`   📋 ID: ${user.id}`)
          console.log(`   📋 Name: ${user.firstName} ${user.lastName}`)
          console.log(`   📋 Email: ${user.email}`)
          console.log(`   📋 Role: ${user.role}`)
        } else {
          console.log(`   ❌ New administrator NOT found in isolated database`)
        }
      } finally {
        await client.end()
      }
    }

    // Check shared database for the new admin
    if (sharedDbUrl) {
      const sharedClient = new Client({ connectionString: sharedDbUrl })
      try {
        await sharedClient.connect()
        
        const usersResult = await sharedClient.query(`
          SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt", "tenantId"
          FROM users
          WHERE email = $1
        `, [testAdminData.email])
        
        if (usersResult.rows.length > 0) {
          console.log(`   ✅ Found new administrator in shared database!`)
          const user = usersResult.rows[0]
          console.log(`   📋 ID: ${user.id}`)
          console.log(`   📋 Name: ${user.firstName} ${user.lastName}`)
          console.log(`   📋 Email: ${user.email}`)
          console.log(`   📋 Tenant: ${user.tenantId}`)
        } else {
          console.log(`   ❌ New administrator NOT found in shared database`)
        }
      } finally {
        await sharedClient.end()
      }
    }

    // Step 8: Check if the new admin appears in the UI list
    console.log('\n📋 Step 8: Checking if new administrator appears in UI list')
    const updatedAdmins = await AdministratorProvisioningService.listAdministrators(tenantId)
    console.log(`   Found ${updatedAdmins.length} administrators in UI after creation:`)
    
    const newAdmin = updatedAdmins.find(admin => admin.email === testAdminData.email)
    if (newAdmin) {
      console.log(`   ✅ New administrator found in UI list!`)
      console.log(`   📋 ID: ${newAdmin.id}`)
      console.log(`   📋 Name: ${newAdmin.name}`)
      console.log(`   📋 Email: ${newAdmin.email}`)
    } else {
      console.log(`   ❌ New administrator NOT found in UI list`)
    }

    console.log('\n🎉 UI Administrator Creation Flow Test Completed!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

// Run the test
testUIAdminCreationFlow()
  .then(() => {
    console.log('\n✅ All tests completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  })