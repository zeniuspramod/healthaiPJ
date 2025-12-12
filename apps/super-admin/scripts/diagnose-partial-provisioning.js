#!/usr/bin/env node

/**
 * Diagnose partial database provisioning
 * This script helps identify when a database was created in PostgreSQL
 * but the configuration wasn't saved to the super-admin database
 */

const { PrismaClient } = require('@prisma/client');
const { Client } = require('pg');

const prisma = new PrismaClient();

async function diagnosePartialProvisioning(tenantId, pgHost, pgPort, pgUsername, pgPassword, pgSsl = false) {
  console.log(`🔍 Diagnosing partial provisioning for tenant: ${tenantId}\n`);

  try {
    // 1. Check tenant state in super-admin database
    console.log('📋 Checking tenant state in super-admin database...');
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
        databaseSSL: true,
        dedicatedDatabaseUrl: true,
        databaseInstance: true,
      },
    });

    if (!tenant) {
      console.log('❌ Tenant not found in super-admin database');
      return;
    }

    console.log(`   Name: ${tenant.name}`);
    console.log(`   Deployment Model: ${tenant.deploymentModel}`);
    console.log(`   Database Config Saved: ${tenant.databaseHost ? 'Yes' : 'No'}`);
    console.log(`   Dedicated URL Saved: ${tenant.dedicatedDatabaseUrl ? 'Yes' : 'No'}`);

    // 2. Check PostgreSQL for tenant-specific resources
    console.log('\n🗄️ Checking PostgreSQL for tenant resources...');
    
    const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
    const tenantUsername = `user_${tenantId.substring(0, 8)}`;
    
    console.log(`   Expected database name: ${tenantDatabaseName}`);
    console.log(`   Expected username: ${tenantUsername}`);

    let adminClient = null;
    try {
      adminClient = new Client({
        host: pgHost,
        port: pgPort,
        user: pgUsername,
        password: pgPassword,
        database: 'postgres',
        ssl: pgSsl,
      });

      await adminClient.connect();

      // Check if database exists
      const dbResult = await adminClient.query(
        `SELECT 1 FROM pg_database WHERE datname = $1`,
        [tenantDatabaseName]
      );
      const databaseExists = dbResult.rows.length > 0;

      // Check if user exists
      const userResult = await adminClient.query(
        `SELECT 1 FROM pg_roles WHERE rolname = $1`,
        [tenantUsername]
      );
      const userExists = userResult.rows.length > 0;

      console.log(`   Database exists: ${databaseExists ? 'Yes' : 'No'}`);
      console.log(`   User exists: ${userExists ? 'Yes' : 'No'}`);

      // If database exists, check if it has tables
      if (databaseExists) {
        await adminClient.end();
        
        // Connect to the tenant database to check tables
        const tenantClient = new Client({
          host: pgHost,
          port: pgPort,
          user: tenantUsername,
          password: 'unknown', // We don't know the password
          database: tenantDatabaseName,
          ssl: pgSsl,
        });

        try {
          // This will likely fail due to unknown password, but let's try
          await tenantClient.connect();
          
          const tablesResult = await tenantClient.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
          `);
          
          console.log(`   Tables in database: ${tablesResult.rows.length}`);
          if (tablesResult.rows.length > 0) {
            console.log('   Table names:');
            tablesResult.rows.forEach(row => {
              console.log(`     - ${row.table_name}`);
            });
          }
          
          await tenantClient.end();
        } catch (error) {
          console.log(`   ⚠️  Cannot connect to tenant database (password unknown): ${error.message}`);
        }
      }

      await adminClient.end();

      // 3. Analyze the situation
      console.log('\n🔍 Analysis:');
      
      if (databaseExists && userExists && !tenant.databaseHost) {
        console.log('   ✅ PARTIAL PROVISIONING DETECTED');
        console.log('   📝 PostgreSQL resources exist but configuration not saved to super-admin DB');
        console.log('   🔧 This suggests the provisioning process failed after creating PostgreSQL resources');
        console.log('   💡 The database was created but saveConfiguration() failed');
        
        console.log('\n🛠️  Recovery Options:');
        console.log('   1. Clean up PostgreSQL resources and retry provisioning');
        console.log('   2. Manually save the configuration (if password is known)');
        console.log('   3. Use the cleanup script and start fresh');
        
        console.log('\n📋 Recommended Action:');
        console.log(`   Run: node scripts/force-cleanup-tenant-postgresql.js`);
        console.log(`   Then retry provisioning from the UI`);
        
      } else if (!databaseExists && !userExists && !tenant.databaseHost) {
        console.log('   ✅ CLEAN STATE');
        console.log('   📝 No PostgreSQL resources and no saved configuration');
        console.log('   💡 Ready for fresh provisioning');
        
      } else if (databaseExists && userExists && tenant.databaseHost) {
        console.log('   ✅ FULLY PROVISIONED');
        console.log('   📝 PostgreSQL resources exist and configuration is saved');
        console.log('   💡 Provisioning completed successfully');
        
      } else {
        console.log('   ⚠️  INCONSISTENT STATE');
        console.log('   📝 Mixed state detected - needs investigation');
        console.log(`   🔍 DB exists: ${databaseExists}, User exists: ${userExists}, Config saved: ${!!tenant.databaseHost}`);
      }

    } catch (error) {
      console.error('❌ Failed to check PostgreSQL resources:', error.message);
    }

  } catch (error) {
    console.error('❌ Failed to diagnose provisioning:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

// Command line usage
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length < 5) {
    console.log('Usage: node diagnose-partial-provisioning.js <tenant-id> <pg-host> <pg-port> <pg-username> <pg-password> [ssl]');
    console.log('');
    console.log('Example:');
    console.log('  node diagnose-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres mypassword false');
    console.log('');
    console.log('Parameters:');
    console.log('  tenant-id: The tenant ID to diagnose');
    console.log('  pg-host: PostgreSQL host (e.g., localhost)');
    console.log('  pg-port: PostgreSQL port (e.g., 5432)');
    console.log('  pg-username: PostgreSQL admin username (e.g., postgres)');
    console.log('  pg-password: PostgreSQL admin password');
    console.log('  ssl: Use SSL connection (true/false, default: false)');
    process.exit(1);
  }

  const [tenantId, pgHost, pgPort, pgUsername, pgPassword, ssl] = args;
  const pgSsl = ssl === 'true';

  diagnosePartialProvisioning(tenantId, pgHost, parseInt(pgPort), pgUsername, pgPassword, pgSsl)
    .then(() => {
      console.log('\n✅ Diagnosis complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Diagnosis failed:', error.message);
      process.exit(1);
    });
}

module.exports = { diagnosePartialProvisioning };