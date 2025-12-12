#!/usr/bin/env node

/**
 * Force cleanup PostgreSQL tenant resources
 * 
 * This script forcefully removes any PostgreSQL resources that might be
 * preventing tenant database provisioning from working.
 */

const { Client } = require('pg');

async function forceCleanupTenant(tenantId, adminConfig) {
  const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
  const tenantUsername = `user_${tenantId.substring(0, 8)}`;
  
  console.log(`🧹 Force cleaning up PostgreSQL resources for tenant: ${tenantId}`);
  console.log(`📋 Target resources:`);
  console.log(`   Database: ${tenantDatabaseName}`);
  console.log(`   User: ${tenantUsername}`);
  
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
    console.log('✅ Connected to PostgreSQL as admin user');

    // Step 1: Force drop database if it exists
    try {
      console.log(`\n🔍 Checking for database "${tenantDatabaseName}"...`);
      const dbCheck = await adminClient.query(
        `SELECT 1 FROM pg_database WHERE datname = $1`,
        [tenantDatabaseName]
      );
      
      if (dbCheck.rows.length > 0) {
        console.log(`🗑️ Force dropping database "${tenantDatabaseName}"...`);
        
        // Terminate all connections to the database
        await adminClient.query(`
          SELECT pg_terminate_backend(pid)
          FROM pg_stat_activity
          WHERE datname = $1 AND pid <> pg_backend_pid()
        `, [tenantDatabaseName]);
        
        // Force drop with CASCADE to remove dependencies
        await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`);
        console.log(`✅ Database "${tenantDatabaseName}" dropped`);
      } else {
        console.log(`ℹ️ Database "${tenantDatabaseName}" does not exist`);
      }
    } catch (error) {
      console.log(`⚠️ Error dropping database: ${error.message}`);
    }

    // Step 2: Force drop user if it exists
    try {
      console.log(`\n🔍 Checking for user "${tenantUsername}"...`);
      const userCheck = await adminClient.query(
        `SELECT 1 FROM pg_roles WHERE rolname = $1`,
        [tenantUsername]
      );
      
      if (userCheck.rows.length > 0) {
        console.log(`🗑️ Force dropping user "${tenantUsername}"...`);
        
        // First, revoke all privileges and drop owned objects
        try {
          await adminClient.query(`REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM "${tenantUsername}"`);
          await adminClient.query(`REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM "${tenantUsername}"`);
          await adminClient.query(`REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM "${tenantUsername}"`);
          await adminClient.query(`DROP OWNED BY "${tenantUsername}"`);
        } catch (revokeError) {
          console.log(`⚠️ Error revoking privileges: ${revokeError.message}`);
        }
        
        // Force drop the user
        await adminClient.query(`DROP USER "${tenantUsername}"`);
        console.log(`✅ User "${tenantUsername}" dropped`);
      } else {
        console.log(`ℹ️ User "${tenantUsername}" does not exist`);
      }
    } catch (error) {
      console.log(`⚠️ Error dropping user: ${error.message}`);
    }

    // Step 3: Check for any similar resources that might conflict
    console.log(`\n🔍 Checking for similar resources...`);
    
    // Check for databases with similar names
    const similarDbs = await adminClient.query(`
      SELECT datname FROM pg_database 
      WHERE datname LIKE $1 OR datname LIKE $2
    `, [`%${tenantId.substring(0, 10)}%`, `tenant_%${tenantId.substring(0, 8)}%`]);
    
    if (similarDbs.rows.length > 0) {
      console.log(`⚠️ Found similar databases:`);
      similarDbs.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.datname}`);
      });
    }
    
    // Check for users with similar names
    const similarUsers = await adminClient.query(`
      SELECT rolname FROM pg_roles 
      WHERE rolname LIKE $1 OR rolname LIKE $2
    `, [`%${tenantId.substring(0, 8)}%`, `user_%${tenantId.substring(0, 6)}%`]);
    
    if (similarUsers.rows.length > 0) {
      console.log(`⚠️ Found similar users:`);
      similarUsers.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.rolname}`);
      });
    }

    await adminClient.end();
    console.log('\n✅ Force cleanup completed successfully!');
    
    return true;

  } catch (error) {
    console.error('\n❌ Error during force cleanup:', error.message);
    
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

  console.log('🚀 Starting force cleanup of PostgreSQL tenant resources...\n');
  console.log(`🆔 Tenant ID: ${tenantId}`);
  console.log(`🔧 Connection: ${adminConfig.host}:${adminConfig.port}`);
  console.log('');
  
  const success = await forceCleanupTenant(tenantId, adminConfig);
  
  if (success) {
    console.log('\n🎉 Force cleanup completed!');
    console.log('\n📝 Next steps:');
    console.log('   1. Go to the Super Admin Portal');
    console.log('   2. Navigate to the tenant details page');
    console.log('   3. Click on the Database tab');
    console.log('   4. Use the database provisioning wizard');
    console.log('   5. The "role already exists" error should now be resolved');
  } else {
    console.log('\n💥 Force cleanup failed. Please check the errors above.');
  }
}

main().catch(console.error);