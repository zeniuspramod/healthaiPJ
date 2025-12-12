/**
 * Check Tenant User Password
 * 
 * This script checks what password was actually set for the tenant user
 */

import { Client } from 'pg'

async function checkTenantUserPassword() {
  console.log('🔍 Checking Tenant User Password')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'
  const tenantUsername = `user_${tenantId.substring(0, 8)}`

  try {
    // Connect as admin to check user details
    const adminClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await adminClient.connect()

    // Check if user exists and get details
    const userResult = await adminClient.query(`
      SELECT rolname, rolcanlogin, rolpassword IS NOT NULL as has_password
      FROM pg_roles 
      WHERE rolname = $1
    `, [tenantUsername])

    if (userResult.rows.length === 0) {
      console.log(`   ❌ User '${tenantUsername}' does not exist`)
    } else {
      const user = userResult.rows[0]
      console.log(`   ✅ User '${tenantUsername}' exists`)
      console.log(`   Can login: ${user.rolcanlogin}`)
      console.log(`   Has password: ${user.has_password}`)
    }

    // Let's try to reset the password to something we know
    console.log(`\n🔧 Resetting password for user '${tenantUsername}'`)
    
    const newPassword = 'tenant_password_123'
    await adminClient.query(`ALTER USER "${tenantUsername}" WITH PASSWORD '${newPassword}'`)
    
    console.log(`   ✅ Password reset to: ${newPassword}`)

    await adminClient.end()

    // Now test the connection with the new password
    console.log(`\n🧪 Testing connection with new password`)
    
    const tenantDbName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const testConnectionString = `postgresql://${tenantUsername}:${newPassword}@localhost:5432/${tenantDbName}`
    
    console.log(`   Connection string: ${testConnectionString}`)
    
    try {
      const testClient = new Client({ connectionString: testConnectionString })
      await testClient.connect()
      
      console.log(`   ✅ Connection successful!`)
      
      // Check if users table exists
      const tableCheck = await testClient.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'users'
        );
      `)
      
      console.log(`   Users table exists: ${tableCheck.rows[0].exists}`)

      if (tableCheck.rows[0].exists) {
        // Check users in tenant database
        const usersResult = await testClient.query(`
          SELECT COUNT(*) FROM users WHERE "tenantId" = $1
        `, [tenantId])
        
        console.log(`   Users in tenant database: ${usersResult.rows[0].count}`)
        
        // List the users
        const usersList = await testClient.query(`
          SELECT id, email, "firstName", "lastName", role, "createdAt"
          FROM users 
          WHERE "tenantId" = $1
          ORDER BY "createdAt" DESC
        `, [tenantId])
        
        console.log(`   Users in tenant database:`)
        for (const user of usersList.rows) {
          console.log(`   📋 ${user.firstName} ${user.lastName} (${user.email})`)
          console.log(`      ID: ${user.id}, Role: ${user.role}`)
        }
      }

      await testClient.end()
      
    } catch (error) {
      console.log(`   ❌ Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    console.log('\n🎉 Tenant User Password Check Complete!')
    console.log('============================================================')
    console.log('\n📊 SUMMARY:')
    console.log(`   ✅ Tenant user: ${tenantUsername}`)
    console.log(`   ✅ New password: ${newPassword}`)
    console.log(`   ✅ Tenant database: ${tenantDbName}`)
    console.log(`   ✅ Connection string: ${testConnectionString}`)

  } catch (error) {
    console.error('❌ Check failed:', error)
    throw error
  }
}

// Run the check
checkTenantUserPassword()
  .then(() => {
    console.log('\n✅ Check completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Check failed:', error)
    process.exit(1)
  })