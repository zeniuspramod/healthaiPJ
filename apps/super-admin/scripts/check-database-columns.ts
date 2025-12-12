/**
 * Script to check database columns and structure
 */

import { Client } from 'pg'

async function checkDatabaseColumns() {
  console.log('🔍 Checking database structure...')
  
  // Check Super Admin database
  console.log('\n1. Checking Super Admin database...')
  const superAdminClient = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/healthai_super_admin'
  })
  
  try {
    await superAdminClient.connect()
    
    const result = await superAdminClient.query(`
      SELECT table_name, column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'tenants'
      ORDER BY table_name, ordinal_position
    `)
    
    console.log('✅ Super Admin database connected')
    console.log('Tenants table columns:')
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`)
    })
    
  } catch (error) {
    console.error('❌ Super Admin database error:', error)
  } finally {
    await superAdminClient.end()
  }
  
  // Check Shared Tenant-Patient database
  console.log('\n2. Checking Shared Tenant-Patient database...')
  const sharedClient = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient'
  })
  
  try {
    await sharedClient.connect()
    
    const result = await sharedClient.query(`
      SELECT table_name, column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'users'
      ORDER BY table_name, ordinal_position
    `)
    
    console.log('✅ Shared database connected')
    console.log('Users table columns:')
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`)
    })
    
    // Check if there are any existing users
    const userCount = await sharedClient.query('SELECT COUNT(*) FROM users')
    console.log(`\nExisting users count: ${userCount.rows[0].count}`)
    
    // List existing users
    const users = await sharedClient.query('SELECT id, "tenantId", email, "firstName", "lastName", role, "isActive" FROM users LIMIT 10')
    console.log('\nExisting users:')
    users.rows.forEach(user => {
      console.log(`  - ${user.firstName} ${user.lastName} (${user.email}) - Tenant: ${user.tenantId} - Role: ${user.role}`)
    })
    
  } catch (error) {
    console.error('❌ Shared database error:', error)
    
    if (error instanceof Error && error.message.includes('does not exist')) {
      console.log('💡 The healthai_tenant_patient database does not exist.')
      console.log('   You need to create it first or check the database name.')
    }
  } finally {
    await sharedClient.end()
  }
}

// Run the check
checkDatabaseColumns()
  .then(() => {
    console.log('\n🏁 Database check complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Database check failed:', error)
    process.exit(1)
  })