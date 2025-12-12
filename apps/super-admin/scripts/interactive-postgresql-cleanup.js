#!/usr/bin/env node

/**
 * Interactive PostgreSQL Cleanup Script
 * 
 * This script provides an interactive way to clean up PostgreSQL resources
 * for failed tenant provisioning attempts.
 */

const { Client } = require('pg');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function cleanupPostgreSQLResources(tenantId, adminConfig) {
  // Generate the same names that would be used during provisioning
  const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
  const tenantUsername = `user_${tenantId.substring(0, 8)}`;
  
  console.log(`\n📋 Resources that will be cleaned up:`);
  console.log(`   Database: ${tenantDatabaseName}`);
  console.log(`   User: ${tenantUsername}`);
  
  const confirm = await question('\n❓ Do you want to proceed with cleanup? (y/N): ');
  if (confirm.toLowerCase() !== 'y' && confirm.toLowerCase() !== 'yes') {
    console.log('❌ Cleanup cancelled by user');
    return false;
  }
  
  let adminClient = null;
  
  try {
    console.log('\n🔌 Connecting to PostgreSQL...');
    adminClient = new Client({
      host: adminConfig.host,
      port: adminConfig.port,
      user: adminConfig.username,
      password: adminConfig.password,
      database: 'postgres',
      ssl: adminConfig.ssl,
    });

    await adminClient.connect();
    console.log('✅ Connected successfully');

    // Check and clean up database
    const dbCheckResult = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [tenantDatabaseName]
    );
    
    if (dbCheckResult.rows.length > 0) {
      console.log(`🗑️ Dropping database "${tenantDatabaseName}"...`);
      
      // Terminate connections first
      await adminClient.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [tenantDatabaseName]);
      
      await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`);
      console.log(`✅ Database dropped`);
    } else {
      console.log(`ℹ️ Database "${tenantDatabaseName}" does not exist`);
    }

    // Check and clean up user
    const userCheckResult = await adminClient.query(
      `SELECT 1 FROM pg_roles WHERE rolname = $1`,
      [tenantUsername]
    );
    
    if (userCheckResult.rows.length > 0) {
      console.log(`🗑️ Dropping user "${tenantUsername}"...`);
      await adminClient.query(`DROP USER "${tenantUsername}"`);
      console.log(`✅ User dropped`);
    } else {
      console.log(`ℹ️ User "${tenantUsername}" does not exist`);
    }

    await adminClient.end();
    console.log('\n✅ PostgreSQL cleanup completed successfully!');
    return true;

  } catch (error) {
    console.error('\n❌ Error during cleanup:', error.message);
    
    if (adminClient) {
      try {
        await adminClient.end();
      } catch (endError) {
        // Ignore connection close errors
      }
    }
    
    return false;
  }
}

async function main() {
  console.log('🧹 Interactive PostgreSQL Tenant Resources Cleanup');
  console.log('==================================================\n');
  
  try {
    // Get tenant ID
    const tenantId = await question('Enter tenant ID: ');
    if (!tenantId.trim()) {
      console.log('❌ Tenant ID is required');
      process.exit(1);
    }

    console.log('\n🔧 PostgreSQL Connection Details:');
    
    // Get connection details
    const host = await question('PostgreSQL Host (default: localhost): ') || 'localhost';
    const portInput = await question('PostgreSQL Port (default: 5432): ') || '5432';
    const port = parseInt(portInput);
    const username = await question('PostgreSQL Admin Username (default: postgres): ') || 'postgres';
    const password = await question('PostgreSQL Admin Password: ');
    
    if (!password.trim()) {
      console.log('❌ Password is required');
      process.exit(1);
    }
    
    const sslInput = await question('Use SSL? (y/N): ');
    const ssl = sslInput.toLowerCase() === 'y' || sslInput.toLowerCase() === 'yes';

    const adminConfig = { host, port, username, password, ssl };
    
    console.log(`\n📊 Configuration Summary:`);
    console.log(`   Tenant ID: ${tenantId}`);
    console.log(`   Host: ${host}:${port}`);
    console.log(`   Username: ${username}`);
    console.log(`   SSL: ${ssl}`);
    
    const success = await cleanupPostgreSQLResources(tenantId, adminConfig);
    
    if (success) {
      console.log('\n🎉 Cleanup completed successfully!');
      console.log('\n📝 Next steps:');
      console.log('   1. Go to the Super Admin Portal');
      console.log('   2. Navigate to the tenant details page');
      console.log('   3. Click on the Database tab');
      console.log('   4. Use the database provisioning wizard');
      console.log('   5. The provisioning should now work without conflicts');
    } else {
      console.log('\n💥 Cleanup failed. Please check the connection details and try again.');
    }
    
  } catch (error) {
    console.error('\n💥 Unexpected error:', error.message);
  } finally {
    rl.close();
  }
}

main();