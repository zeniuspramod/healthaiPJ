#!/usr/bin/env node

/**
 * Cleanup script for failed database provisioning
 * 
 * This script helps clean up a tenant that had failed database provisioning,
 * allowing you to retry the provisioning process.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanupFailedProvisioning(tenantId) {
  console.log(`🧹 Cleaning up failed database provisioning for tenant: ${tenantId}`);
  
  try {
    // 1. Get current tenant state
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
        dedicatedDatabaseUrl: true,
        databaseInstance: true,
      }
    });

    if (!tenant) {
      console.log('❌ Tenant not found');
      return false;
    }

    console.log(`📋 Current tenant state:`);
    console.log(`   Name: ${tenant.name}`);
    console.log(`   Deployment Model: ${tenant.deploymentModel}`);
    console.log(`   Has Database Host: ${!!tenant.databaseHost}`);
    console.log(`   Has Database Password: ${!!tenant.databasePassword}`);
    console.log(`   Has Dedicated URL: ${!!tenant.dedicatedDatabaseUrl}`);
    console.log(`   Has Database Instance: ${!!tenant.databaseInstance}`);

    // 2. Clear database configuration fields
    console.log('\n🔄 Clearing database configuration...');
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        databaseHost: null,
        databasePort: null,
        databaseName: null,
        databaseUsername: null,
        databasePassword: null,
        databaseSSL: true, // Reset to default
        dedicatedDatabaseUrl: null,
      }
    });

    // 3. Delete database configuration history entries
    console.log('🗑️ Cleaning up configuration history...');
    const deletedHistory = await prisma.databaseConfigHistory.deleteMany({
      where: { tenantId: tenantId }
    });
    console.log(`   Deleted ${deletedHistory.count} history entries`);

    // 4. Delete database instance record if exists
    if (tenant.databaseInstance) {
      console.log('🗑️ Cleaning up database instance record...');
      await prisma.databaseInstance.deleteMany({
        where: { tenantId: tenantId }
      });
    }

    // 5. Delete backup schedule if exists
    console.log('🗑️ Cleaning up backup schedule...');
    await prisma.databaseBackupSchedule.deleteMany({
      where: { tenantId: tenantId }
    });

    console.log('\n✅ Cleanup completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Go to the tenant details page');
    console.log('   2. Navigate to the Database tab');
    console.log('   3. You should now see the database provisioning wizard');
    console.log('   4. Configure the database again with the correct settings');
    
    return true;

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage: node cleanup-failed-database-provisioning.js <tenant-id>');
    console.log('');
    console.log('Example: node cleanup-failed-database-provisioning.js cm123abc456def');
    process.exit(1);
  }

  const tenantId = args[0];
  
  console.log('🚀 Starting database provisioning cleanup...\n');
  
  const success = await cleanupFailedProvisioning(tenantId);
  
  if (success) {
    console.log('\n🎉 Cleanup completed! You can now retry database provisioning.');
  } else {
    console.log('\n💥 Cleanup failed. Please check the error messages above.');
    process.exit(1);
  }
  
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});