#!/usr/bin/env node

/**
 * List PostgreSQL Resources Script
 * 
 * This script lists all databases and users in PostgreSQL to help identify
 * what resources might be conflicting with tenant provisioning.
 */

const { Client } = require('pg');

async function listPostgreSQLResources(adminConfig) {
  console.log(`🔍 Listing PostgreSQL resources...`);
  
  let adminClient = null;
  
  try {
    // Connect as admin user
    adminClient = new Client({
      host: adminConfig.host,
      port: adminConfig.port,
      user: adminConfig.username,
      password: adminConfig.password,
      database: 'postgres', // Connect to default database
      ssl: adminConfig.ssl ?? false,
    });

    await adminClient.connect();
    console.log('✅ Connected to PostgreSQL as admin user\n');

    // List all databases
    console.log('📊 Databases:');
    const dbResult = await adminClient.query(`
      SELECT datname, pg_encoding_to_char(encoding) as encoding
      FROM pg_database 
      WHERE datname NOT IN ('template0', 'template1', 'postgres')
      ORDER BY datname
    `);
    
    if (dbResult.rows.length === 0) {
      console.log('   No custom databases found');
    } else {
      dbResult.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.datname} (encoding: ${row.encoding})`);
      });
    }

    // List all users/roles
    console.log('\n👥 Users/Roles:');
    const userResult = await adminClient.query(`
      SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolcanlogin
      FROM pg_roles 
      WHERE rolname NOT LIKE 'pg_%' 
      AND rolname NOT IN ('postgres')
      ORDER BY rolname
    `);
    
    if (userResult.rows.length === 0) {
      console.log('   No custom users found');
    } else {
      userResult.rows.forEach((row, index) => {
        const permissions = [];
        if (row.rolsuper) permissions.push('superuser');
        if (row.rolcreatedb) permissions.push('createdb');
        if (row.rolcreaterole) permissions.push('createrole');
        if (row.rolcanlogin) permissions.push('login');
        
        console.log(`   ${index + 1}. ${row.rolname} (${permissions.join(', ') || 'no special permissions'})`);
      });
    }

    // Look for tenant-related resources
    console.log('\n🔍 Tenant-related resources:');
    
    // Check for databases starting with 'tenant_'
    const tenantDbResult = await adminClient.query(`
      SELECT datname FROM pg_database 
      WHERE datname LIKE 'tenant_%'
      ORDER BY datname
    `);
    
    if (tenantDbResult.rows.length > 0) {
      console.log('   Tenant databases found:');
      tenantDbResult.rows.forEach((row, index) => {
        console.log(`     ${index + 1}. ${row.datname}`);
      });
    } else {
      console.log('   No tenant databases found');
    }
    
    // Check for users starting with 'user_'
    const tenantUserResult = await adminClient.query(`
      SELECT rolname FROM pg_roles 
      WHERE rolname LIKE 'user_%'
      ORDER BY rolname
    `);
    
    if (tenantUserResult.rows.length > 0) {
      console.log('   Tenant users found:');
      tenantUserResult.rows.forEach((row, index) => {
        console.log(`     ${index + 1}. ${row.rolname}`);
      });
    } else {
      console.log('   No tenant users found');
    }

    await adminClient.end();
    console.log('\n✅ Resource listing completed successfully!');
    
    return true;

  } catch (error) {
    console.error('❌ Error listing PostgreSQL resources:', error.message);
    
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
  
  if (args.length < 4) {
    console.log('Usage: node list-postgresql-resources.js <host> <port> <username> <password> [ssl]');
    console.log('');
    console.log('Example:');
    console.log('  node list-postgresql-resources.js localhost 5432 postgres mypassword false');
    console.log('');
    console.log('Parameters:');
    console.log('  host: PostgreSQL host (e.g., localhost)');
    console.log('  port: PostgreSQL port (e.g., 5432)');
    console.log('  username: PostgreSQL admin username (e.g., postgres)');
    console.log('  password: PostgreSQL admin password');
    console.log('  ssl: Use SSL connection (true/false, default: false)');
    process.exit(1);
  }

  const [host, port, username, password, ssl] = args;
  
  const adminConfig = {
    host,
    port: parseInt(port),
    username,
    password,
    ssl: ssl === 'true' // Default to false unless explicitly set to 'true'
  };

  console.log('🚀 Starting PostgreSQL resource listing...\n');
  console.log(`🔧 Connection details:`);
  console.log(`   Host: ${adminConfig.host}`);
  console.log(`   Port: ${adminConfig.port}`);
  console.log(`   Username: ${adminConfig.username}`);
  console.log(`   SSL: ${adminConfig.ssl}`);
  console.log('');
  
  const success = await listPostgreSQLResources(adminConfig);
  
  if (!success) {
    console.log('\n💥 Listing failed. Please check the error messages above.');
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});