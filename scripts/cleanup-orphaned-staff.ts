#!/usr/bin/env tsx
/**
 * Cleanup Orphaned Staff Records
 *
 * This script removes staff member records that don't have associated user accounts.
 * These are typically incomplete records created during testing or failed staff creation.
 *
 * Usage:
 *   npx tsx scripts/cleanup-orphaned-staff.ts [tenantId]
 *
 * Examples:
 *   npx tsx scripts/cleanup-orphaned-staff.ts                           # Interactive mode
 *   npx tsx scripts/cleanup-orphaned-staff.ts cmkw95hm50000mktr93f5ctoo # Specific tenant
 */

// Direct import allowed for utility scripts
// eslint-disable-next-line no-restricted-imports
import { getTenantContext, managementDb } from "@healthai/database";
import * as readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
}

async function main() {
  console.log("🧹 Orphaned Staff Records Cleanup Script\n");

  // Get tenantId from command line or prompt
  let tenantId = process.argv[2];

  if (!tenantId) {
    // List available tenants
    console.log("📋 Available Tenants:");
    const tenants = await managementDb.tenant.findMany({
      select: {
        id: true,
        name: true,
        subdomain: true,
      },
      orderBy: { name: "asc" },
    });

    tenants.forEach((tenant, index) => {
      console.log(
        `  ${index + 1}. ${tenant.name} (${tenant.subdomain}) - ${tenant.id}`,
      );
    });

    console.log("");
    tenantId = await question("Enter tenant ID: ");
  }

  if (!tenantId) {
    console.error("❌ Tenant ID is required");
    process.exit(1);
  }

  // Verify tenant exists
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, subdomain: true },
  });

  if (!tenant) {
    console.error(`❌ Tenant not found: ${tenantId}`);
    process.exit(1);
  }

  console.log(`\n🏥 Tenant: ${tenant.name} (${tenant.subdomain})`);
  console.log(`🆔 Tenant ID: ${tenant.id}\n`);

  // Get database context
  const { db } = await getTenantContext(tenantId);

  // Find orphaned staff records (no userId)
  const orphanedStaff = await db.staffMember.findMany({
    where: {
      tenantId,
      userId: null,
    },
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  if (orphanedStaff.length === 0) {
    console.log("✅ No orphaned staff records found. Database is clean!");
    rl.close();
    return;
  }

  console.log(`⚠️  Found ${orphanedStaff.length} orphaned staff record(s):\n`);

  orphanedStaff.forEach((staff, index) => {
    console.log(`  ${index + 1}. ${staff.firstName} ${staff.lastName}`);
    console.log(`     Employee ID: ${staff.employeeId}`);
    console.log(`     Email: ${staff.email}`);
    console.log(`     Role: ${staff.role}`);
    console.log(`     Created: ${staff.createdAt.toISOString()}`);
    console.log(`     Record ID: ${staff.id}`);
    console.log("");
  });

  // Confirm deletion
  const confirm = await question(
    `❓ Do you want to delete these ${orphanedStaff.length} orphaned record(s)? (yes/no): `,
  );

  if (confirm.toLowerCase() !== "yes") {
    console.log("❌ Cleanup cancelled");
    rl.close();
    return;
  }

  // Delete orphaned records
  console.log("\n🗑️  Deleting orphaned staff records...");

  const deleteResult = await db.staffMember.deleteMany({
    where: {
      tenantId,
      userId: null,
    },
  });

  console.log(
    `✅ Successfully deleted ${deleteResult.count} orphaned staff record(s)`,
  );

  // Show remaining staff count
  const remainingCount = await db.staffMember.count({
    where: { tenantId },
  });

  console.log(`\n📊 Remaining staff members: ${remainingCount}`);

  rl.close();
}

main()
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  })
  .finally(() => {
    rl.close();
  });
