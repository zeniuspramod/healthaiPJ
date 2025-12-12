#!/usr/bin/env node

/**
 * Recover from partial database provisioning
 * This script helps complete provisioning when PostgreSQL resources exist
 * but the configuration wasn't saved to the super-admin database
 */

const { PrismaClient } = require('@prisma/client');
const { Client } = require('pg');
const crypto = require('crypto');

const prisma = new PrismaClient();

// Simple encryption for demonstration (in real app, use proper encryption service)
function encryptPassword(password) {
  const algorithm = 'aes-256-cbc';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-key', 'salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(algorithm, key);
  
  let encrypted = cipher.update(password, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return `${iv.toString('hex')}:${encrypted}`;
}

async function recoverPartialProvisioning(tenantId, pgHost, pgPort, pgUsername, pgPassword, pgSsl = false, superAdminUserId) {
  console.log(`🔧 Attempting to recover partial provisioning for tenant: ${tenantId}\n`);

  try {
    // 1. Verify tenant exists and is in partial state
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        databaseHost: true,
        dedicatedDatabaseUrl: true,
      },
    });

    if (!tenant) {
      console.log('❌ Tenant not found');
      return false;
    }

    if (tenant.databaseHost) {
      console.log('❌ Tenant already has database configuration saved');
      return false;
    }

    console.log(`✅ Tenant found: ${tenant.name}`);
    console.log(`✅ Deployment model: ${tenant.deploymentModel}`);
    console.log(`✅ No existing database config (ready for recovery)`);

    // 2. Check PostgreSQL resources
    const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
    const tenantUsername = `user_${tenantId.substring(0, 8)}`;
    
    console.log(`\n🔍 Checking PostgreSQL resources...`);
    console.log(`   Database name: ${tenantDatabaseName}`);
    console.log(`   Username: ${tenantUsername}`);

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

      await adminClient.end();

      if (!databaseExists || !userExists) {
        console.log(`❌ PostgreSQL resources not found (DB: ${databaseExists}, User: ${userExists})`);
        console.log('💡 Use the cleanup script and retry provisioning instead');
        return false;
      }

      console.log('✅ PostgreSQL database and user exist');

      // 3. We need to generate a new password since we don't know the original
      console.log('\n⚠️  WARNING: Original tenant password is unknown');
      console.log('🔧 Will generate new password and update PostgreSQL user');

      const newTenantPassword = crypto.randomBytes(32).toString('base64').slice(0, 32);
      
      // Update PostgreSQL user password
      adminClient = new Client({
        host: pgHost,
        port: pgPort,
        user: pgUsername,
        password: pgPassword,
        database: 'postgres',
        ssl: pgSsl,
      });

      await adminClient.connect();
      
      const escapedPassword = newTenantPassword.replace(/'/g, "''");
      await adminClient.query(`ALTER USER "${tenantUsername}" WITH PASSWORD '${escapedPassword}'`);
      
      await adminClient.end();
      
      console.log('✅ Updated PostgreSQL user password');

      // 4. Save configuration to super-admin database
      console.log('\n💾 Saving configuration to super-admin database...');

      // Create a simple encrypted representation (in real app, use proper encryption service)
      const encryptedPassword = encryptPassword(newTenantPassword);
      const connectionString = `postgresql://${tenantUsername}:${newTenantPassword}@${pgHost}:${pgPort}/${tenantDatabaseName}?ssl=${pgSsl}`;
      const encryptedConnectionString = encryptPassword(connectionString);

      // Update tenant record
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          databaseHost: pgHost,
          databasePort: pgPort,
          databaseName: tenantDatabaseName,
          databaseUsername: tenantUsername,
          databasePassword: encryptedPassword,
          databaseSSL: pgSsl,
          dedicatedDatabaseUrl: encryptedConnectionString,
        },
      });

      // Create audit log entry
      await prisma.databaseConfigHistory.create({
        data: {
          tenantId,
          changedBy: superAdminUserId,
          action: 'recovered',
          changes: {
            host: pgHost,
            port: pgPort,
            database: tenantDatabaseName,
            username: tenantUsername,
            ssl: pgSsl,
            note: 'Recovered from partial provisioning state',
          },
          metadata: {
            timestamp: new Date().toISOString(),
            recoveryMethod: 'manual-script',
          },
        },
      });

      console.log('✅ Configuration saved to super-admin database');
      console.log('✅ Audit log entry created');

      // 5. Test the connection
      console.log('\n🧪 Testing recovered connection...');
      
      const testClient = new Client({
        host: pgHost,
        port: pgPort,
        user: tenantUsername,
        password: newTenantPassword,
        database: tenantDatabaseName,
        ssl: pgSsl,
      });

      try {
        await testClient.connect();
        await testClient.query('SELECT 1');
        await testClient.end();
        console.log('✅ Connection test successful');
      } catch (error) {
        console.log(`❌ Connection test failed: ${error.message}`);
        return false;
      }

      console.log('\n🎉 Recovery completed successfully!');
      console.log('💡 The tenant database configuration has been restored');
      console.log('🔄 Refresh the Database tab in the Super Admin Portal to see the configuration');

      return true;

    } catch (error) {
      if (adminClient) {
        try {
          await adminClient.end();
        } catch (endError) {
          // Ignore cleanup errors
        }
      }
      throw error;
    }

  } catch (error) {
    console.error('❌ Recovery failed:', error.message);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// Command line usage
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length < 6) {
    console.log('Usage: node recover-partial-provisioning.js <tenant-id> <pg-host> <pg-port> <pg-username> <pg-password> <super-admin-user-id> [ssl]');
    console.log('');
    console.log('Example:');
    console.log('  node recover-partial-provisioning.js cmizorgwe000hh557a42ni064 localhost 5432 postgres mypassword admin-user-id false');
    console.log('');
    console.log('Parameters:');
    console.log('  tenant-id: The tenant ID to recover');
    console.log('  pg-host: PostgreSQL host (e.g., localhost)');
    console.log('  pg-port: PostgreSQL port (e.g., 5432)');
    console.log('  pg-username: PostgreSQL admin username (e.g., postgres)');
    console.log('  pg-password: PostgreSQL admin password');
    console.log('  super-admin-user-id: Super admin user ID for audit log');
    console.log('  ssl: Use SSL connection (true/false, default: false)');
    process.exit(1);
  }

  const [tenantId, pgHost, pgPort, pgUsername, pgPassword, superAdminUserId, ssl] = args;
  const pgSsl = ssl === 'true';

  recoverPartialProvisioning(tenantId, pgHost, parseInt(pgPort), pgUsername, pgPassword, pgSsl, superAdminUserId)
    .then((success) => {
      if (success) {
        console.log('\n✅ Recovery completed successfully');
        process.exit(0);
      } else {
        console.log('\n❌ Recovery failed or not needed');
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('\n❌ Recovery failed:', error.message);
      process.exit(1);
    });
}

module.exports = { recoverPartialProvisioning };