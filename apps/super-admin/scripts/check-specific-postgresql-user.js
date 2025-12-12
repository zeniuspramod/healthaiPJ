#!/usr/bin/env node

/**
 * Check Specific PostgreSQL User Script
 * 
 * This script checks for a specific PostgreSQL user and provides cleanup options.
 */

const { Client } = require('pg');

async function checkAndCleanupUser(tenantId, adminConfig) {
  const tenantUsername = `user_${tenantId.substring(0, 8)}`;
  const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
  
  console.log(`🔍 Checking for PostgreSQL user: ${tenantUsername}`);
  console.log(`🔍 Checking for PostgreSQL database: ${tenantDatabaseName}`);
  
  let adminClient = null;
  
  try {
    adminClient = new Client({
      host: adminConfig.host,
      port: adminConfig.port,
      user: adminConfig.username,
      password: adminConfig.password,
      database: 'postgres',
      ssl: adminConfig.ssl ?? false,
    });

    await adminClient.connect();
    console.log('✅ Connected to PostgreSQL\n');

    // Check for the specific user
    const userResult = await adminClient.query(`
      SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolcanlogin
      FROM pg_roles 
      WHERE rolname = $1
    `, [tenantUsername]);
    
    if (userResult.rows.length > 0) {
      const user = userResult.rows[0];
      console.log(`✅ User "${tenantUsername}" exists:`);
      console.log(`   Superuser: ${user.rolsuper}`);
      console.log(`   Can create DB: ${user.rolcreatedb}`);
      console.log(`   Can create roles: ${user.rolcreaterole}`);
      console.log(`   Can login: ${user.rolcanlogin}`);
      
      // Drop the user
      console.log(`\n🗑️ Dropping user "${tenantUsername}"...`);
      await adminClient.query(`DROP USER "${tenantUsername}"`);
      console.log(`✅ User "${tenantUsername}" dropped successfully`);
    } else {
      console.log(`ℹ️ User "${tenantUsername}" does not exist`);
    }

    // Check for the specific database
    const dbResult = await adminClient.query(`
      SELECT datname FROM pg_database 
      WHERE datname = $1
    `, [tenantDatabaseName]);
    
    if (dbResult.rows.length > 0) {
      console.log(`✅ Database "${tenantDatabaseName}" exists`);
      
      // Terminate connections first
      console.log(`🔌 Terminating connections to "${tenantDatabaseName}"...`);
      await adminClient.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [tenantDatabaseName]);
      
      // Drop the database
      console.log(`🗑️ Dropping database "${tenantDatabaseName}"...`);
      await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`);
      console.log(`✅ Database "${tenantDatabaseName}" dropped successfully`);
    } else {
      console.log(`ℹ️ Database "${tenantDatabaseName}" does not exist`);
    }

    // Also check for any similar users (in case there's a naming variation)
    const similarUsersResult = await adminClient.query(`
      SELECT rolname FROM pg_roles 
      WHERE rolname LIKE $1
    `, [`user_${tenantId.substring(0, 6)}%`]);
    
    if (similarUsersResult.rows.length > 0) {
      console.log(`\n🔍 Found similar users:`);
      similarUsersResult.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.rolname}`);
      });
    }

    await adminClient.end();
    console.log('\n✅ Check and cleanup completed!');
    return true;

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    
    if (adminClient) {
      try {
        await adminClient.end();
      } catch (endError) {
        // Ignore
      }
    }
    
    return false;
  }
}

async function main() {
  const tenantId = 'cmizorgwe000hh557a42ni064';
  
  const adminConfig = {
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'postgres',
    ssl: false
  };

  console.log('🚀 Checking and cleaning up PostgreSQL resources for tenant...\n');
  console.log(`🆔 Tenant ID: ${tenantId}`);
  console.log(`🔧 Expected username: user_${tenantId.substring(0, 8)}`);
  console.log(`🔧 Expected database: tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`);
  console.log('');
  
  const success = await checkAndCleanupUser(tenantId, adminConfig);
  
  if (success) {
    console.log('\n🎉 Cleanup completed! You can now retry database provisioning.');
  } else {
    console.log('\n💥 Cleanup failed.');
  }
}

main().catch(console.error);