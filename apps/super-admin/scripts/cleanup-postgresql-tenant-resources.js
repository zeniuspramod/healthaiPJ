#!/usr/bin/env node

/**
 * PostgreSQL Tenant Resources Cleanup Script
 * 
 * This script helps clean up PostgreSQL database and user resources
 * that were created during failed provisioning attempts.
 */

const { Client } = require('pg');

async function cleanupPostgreSQLResources(tenantId, adminConfig) {
  console.log(`🧹 Cleaning up PostgreSQL resources for tenant: ${tenantId}`);
  
  // Generate the same names that would be used during provisioning
  const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
  const tenantUsername = `user_${tenantId.substring(0, 8)}`;
  
  console.log(`📋 Resources to clean up:`);
  console.log(`   Database: ${tenantDatabaseName}`);
  console.log(`   User: ${tenantUsername}`);
  
  let adminClient = null;
  
  try {
    // Connect as admin user
    adminClient = new Client({
      host: adminConfig.host,
      port: adminConfig.port,
      user: adminConfig.username,
      password: adminConfig.password,
      database: 'postgres', // Connect to default database
      ssl: adminConfig.ssl ?? true,
    });

    await adminClient.connect();
    console.log('✅ Connected to PostgreSQL as admin user');

    // Check if database exists
    const dbCheckResult = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [tenantDatabaseName]
    );
    
    const databaseExists = dbCheckResult.rows.length > 0;
    console.log(`🔍 Database "${tenantDatabaseName}" exists: ${databaseExists}`);

    // Check if user exists
    const userCheckResult = await adminClient.query(
      `SELECT 1 FROM pg_roles WHERE rolname = $1`,
      [tenantUsername]
    );
    
    const userExists = userCheckResult.rows.length > 0;
    console.log(`🔍 User "${tenantUsername}" exists: ${userExists}`);

    // Drop database if it exists
    if (databaseExists) {
      console.log(`🗑️ Dropping database "${tenantDatabaseName}"...`);
      
      // Terminate connections to the database first
      await adminClient.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [tenantDatabaseName]);
      
      // Drop the database
      await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`);
      console.log(`✅ Database "${tenantDatabaseName}" dropped successfully`);
    }

    // Drop user if it exists
    if (userExists) {
      console.log(`🗑️ Dropping user "${tenantUsername}"...`);
      await adminClient.query(`DROP USER "${tenantUsername}"`);
      console.log(`✅ User "${tenantUsername}" dropped successfully`);
    }

    if (!databaseExists && !userExists) {
      console.log('ℹ️ No PostgreSQL resources found to clean up');
    }

    await adminClient.end();
    console.log('\n✅ PostgreSQL cleanup completed successfully!');
    
    return true;

  } catch (error) {
    console.error('❌ Error during PostgreSQL cleanup:', error.message);
    
    if (adminClient) {
      try {
        await adminClient.end();
      } catch (endError) {
        console.error('Failed to close admin connection:', endError.message);
      }
    }
    
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 5) {
    console.log('Usage: node cleanup-postgresql-tenant-resources.js <tenant-id> <host> <port> <username> <password> [ssl]');
    console.log('');
    console.log('Example:');
    console.log('  node cleanup-postgresql-tenant-resources.js cmizorgwe000hh557a42ni064 localhost 5432 postgres mypassword true');
    console.log('');
    console.log('Parameters:');
    console.log('  tenant-id: The tenant ID that failed provisioning');
    console.log('  host: PostgreSQL host (e.g., localhost)');
    console.log('  port: PostgreSQL port (e.g., 5432)');
    console.log('  username: PostgreSQL admin username (e.g., postgres)');
    console.log('  password: PostgreSQL admin password');
    console.log('  ssl: Use SSL connection (true/false, default: true)');
    process.exit(1);
  }

  const [tenantId, host, port, username, password, ssl] = args;
  
  const adminConfig = {
    host,
    port: parseInt(port),
    username,
    password,
    ssl: ssl !== 'false' // Default to true unless explicitly set to 'false'
  };

  console.log('🚀 Starting PostgreSQL tenant resources cleanup...\n');
  console.log(`🔧 Connection details:`);
  console.log(`   Host: ${adminConfig.host}`);
  console.log(`   Port: ${adminConfig.port}`);
  console.log(`   Username: ${adminConfig.username}`);
  console.log(`   SSL: ${adminConfig.ssl}`);
  console.log('');
  
  const success = await cleanupPostgreSQLResources(tenantId, adminConfig);
  
  if (success) {
    console.log('\n🎉 Cleanup completed! You can now retry database provisioning.');
    console.log('\n📝 Next steps:');
    console.log('   1. Go to the tenant details page');
    console.log('   2. Navigate to the Database tab');
    console.log('   3. Use the database provisioning wizard');
    console.log('   4. The provisioning should now work without "already exists" errors');
  } else {
    console.log('\n💥 Cleanup failed. Please check the error messages above.');
    console.log('\n🔧 Troubleshooting:');
    console.log('   • Verify PostgreSQL connection details');
    console.log('   • Ensure the admin user has CREATEDB and CREATEROLE privileges');
    console.log('   • Check if PostgreSQL server is running and accessible');
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});