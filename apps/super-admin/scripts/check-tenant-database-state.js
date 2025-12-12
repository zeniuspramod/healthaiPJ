#!/usr/bin/env node

/**
 * Check tenant database state script
 * 
 * This script helps you identify tenants with database configuration issues
 * and shows their current state.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkTenantState(tenantId) {
  try {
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
        createdAt: true,
        updatedAt: true,
      }
    });

    if (!tenant) {
      console.log('❌ Tenant not found');
      return null;
    }

    console.log(`📋 Tenant Information:`);
    console.log(`   ID: ${tenant.id}`);
    console.log(`   Name: ${tenant.name}`);
    console.log(`   Deployment Model: ${tenant.deploymentModel}`);
    console.log(`   Created: ${tenant.createdAt}`);
    console.log(`   Updated: ${tenant.updatedAt}`);
    console.log('');

    console.log(`🗄️ Database Configuration:`);
    console.log(`   Host: ${tenant.databaseHost || 'Not set'}`);
    console.log(`   Port: ${tenant.databasePort || 'Not set'}`);
    console.log(`   Database: ${tenant.databaseName || 'Not set'}`);
    console.log(`   Username: ${tenant.databaseUsername || 'Not set'}`);
    console.log(`   Password: ${tenant.databasePassword ? 'Set (encrypted)' : 'Not set'}`);
    console.log(`   SSL: ${tenant.databaseSSL}`);
    console.log(`   Dedicated URL: ${tenant.dedicatedDatabaseUrl ? 'Set (encrypted)' : 'Not set'}`);
    console.log('');

    // Check configuration history
    const history = await prisma.databaseConfigHistory.findMany({
      where: { tenantId: tenantId },
      orderBy: { timestamp: 'desc' },
      take: 5,
      include: {
        changedByUser: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          }
        }
      }
    });

    console.log(`📜 Recent Configuration History (${history.length} entries):`);
    if (history.length === 0) {
      console.log('   No configuration history found');
    } else {
      history.forEach((entry, index) => {
        console.log(`   ${index + 1}. ${entry.action} by ${entry.changedByUser.firstName} ${entry.changedByUser.lastName} (${entry.changedByUser.email})`);
        console.log(`      Time: ${entry.timestamp}`);
        if (entry.changes) {
          console.log(`      Changes: ${JSON.stringify(entry.changes, null, 6)}`);
        }
      });
    }
    console.log('');

    // Check database instance
    const dbInstance = await prisma.databaseInstance.findFirst({
      where: { tenantId: tenantId }
    });

    console.log(`🏗️ Database Instance:`);
    if (dbInstance) {
      console.log(`   ID: ${dbInstance.id}`);
      console.log(`   Status: ${dbInstance.status}`);
      console.log(`   Host: ${dbInstance.host}`);
      console.log(`   Port: ${dbInstance.port}`);
      console.log(`   Database: ${dbInstance.database}`);
    } else {
      console.log('   No database instance record found');
    }
    console.log('');

    // Determine state
    const hasPartialConfig = !!(tenant.databaseHost || tenant.databasePassword || tenant.dedicatedDatabaseUrl);
    const hasCompleteConfig = !!(tenant.databaseHost && tenant.databasePort && tenant.databaseName && tenant.databaseUsername);
    
    console.log(`🔍 Analysis:`);
    if (tenant.deploymentModel !== 'isolated') {
      console.log('   ✅ Shared deployment - no database configuration needed');
    } else if (!hasPartialConfig) {
      console.log('   ✅ Clean state - ready for database provisioning');
    } else if (hasPartialConfig && !hasCompleteConfig) {
      console.log('   ⚠️ Partial configuration detected - likely failed provisioning');
      console.log('   💡 Recommendation: Run cleanup script to reset state');
    } else if (hasCompleteConfig) {
      console.log('   ✅ Complete configuration found');
      if (tenant.dedicatedDatabaseUrl) {
        console.log('   ✅ Encrypted connection string available');
      } else {
        console.log('   ⚠️ Missing encrypted connection string');
      }
    }

    return tenant;

  } catch (error) {
    console.error('❌ Error checking tenant state:', error);
    return null;
  }
}

async function listProblematicTenants() {
  try {
    console.log('🔍 Searching for tenants with potential database configuration issues...\n');

    const tenants = await prisma.tenant.findMany({
      where: {
        deploymentModel: 'isolated',
        OR: [
          // Has some database fields but not all
          {
            AND: [
              { databaseHost: { not: null } },
              { dedicatedDatabaseUrl: null }
            ]
          },
          // Has password but no other fields
          {
            AND: [
              { databasePassword: { not: null } },
              { databaseHost: null }
            ]
          }
        ]
      },
      select: {
        id: true,
        name: true,
        databaseHost: true,
        databasePassword: true,
        dedicatedDatabaseUrl: true,
        updatedAt: true,
      }
    });

    if (tenants.length === 0) {
      console.log('✅ No problematic tenants found');
      return;
    }

    console.log(`Found ${tenants.length} tenant(s) with potential issues:\n`);
    
    tenants.forEach((tenant, index) => {
      console.log(`${index + 1}. ${tenant.name} (${tenant.id})`);
      console.log(`   Last Updated: ${tenant.updatedAt}`);
      console.log(`   Has Host: ${!!tenant.databaseHost}`);
      console.log(`   Has Password: ${!!tenant.databasePassword}`);
      console.log(`   Has Dedicated URL: ${!!tenant.dedicatedDatabaseUrl}`);
      console.log('');
    });

    console.log('💡 To check details for a specific tenant:');
    console.log('   node check-tenant-database-state.js <tenant-id>');
    console.log('');
    console.log('💡 To cleanup a failed provisioning:');
    console.log('   node cleanup-failed-database-provisioning.js <tenant-id>');

  } catch (error) {
    console.error('❌ Error listing tenants:', error);
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    await listProblematicTenants();
  } else {
    const tenantId = args[0];
    console.log(`🔍 Checking tenant: ${tenantId}\n`);
    await checkTenantState(tenantId);
  }
  
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});