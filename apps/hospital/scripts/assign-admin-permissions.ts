#!/usr/bin/env npx tsx
/**
 * Hospital Portal Admin Permissions Assignment Script
 *
 * Assigns all available permissions to the admin role.
 * This ensures admin users have full access to all resources and actions.
 *
 * Usage:
 *   npx tsx scripts/assign-admin-permissions.ts <tenantId>
 *
 * Example:
 *   npx tsx scripts/assign-admin-permissions.ts tenant_123
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

const ADMIN_ROLE_NAME = "admin";

const ERROR_MESSAGES = {
  MISSING_ARGS: "Usage: npx tsx scripts/assign-admin-permissions.ts <tenantId>",
  NO_ADMIN_ROLE: "Admin role not found in the system",
  NO_PERMISSIONS: "No permissions found in the system",
} as const;

const SUCCESS_MESSAGES = {
  FOUND_ROLE: "Found admin role",
  FOUND_PERMISSIONS: "Found permissions",
  ASSIGNING: "Assigning permissions to admin role",
  COMPLETE: "Admin permissions assignment complete",
} as const;

// =============================================================================
// MAIN FUNCTION
// =============================================================================

async function assignAdminPermissions(tenantId: string): Promise<void> {
  console.log(`[Admin Permissions] Starting for tenant: ${tenantId}\n`);
  const { db } = await getHospitalTenantContext(tenantId);

  // Step 1: Find admin role
  const adminRole = await db.role.findUnique({
    where: { tenantId_name: { tenantId, name: ADMIN_ROLE_NAME } },
  });

  if (!adminRole) {
    throw new Error(ERROR_MESSAGES.NO_ADMIN_ROLE);
  }

  console.log(
    `   ✅ ${SUCCESS_MESSAGES.FOUND_ROLE}: ${adminRole.displayName} (${adminRole.id})\n`,
  );

  // Step 2: Get all permissions
  const allPermissions = await db.permission.findMany({
    where: { isActive: true },
    select: {
      id: true,
      resource: true,
      action: true,
      displayName: true,
    },
  });

  if (allPermissions.length === 0) {
    throw new Error(ERROR_MESSAGES.NO_PERMISSIONS);
  }

  console.log(
    `   ✅ ${SUCCESS_MESSAGES.FOUND_PERMISSIONS}: ${allPermissions.length}\n`,
  );

  // Step 3: Get existing role permissions
  const existingRolePermissions = await db.rolePermission.findMany({
    where: {
      tenantId,
      roleId: adminRole.id,
    },
    select: { permissionId: true },
  });

  const existingPermissionIds = new Set(
    existingRolePermissions.map((rp) => rp.permissionId),
  );

  console.log(`   📊 Existing permissions: ${existingPermissionIds.size}`);
  console.log(`   ${SUCCESS_MESSAGES.ASSIGNING}...\n`);

  // Step 4: Assign missing permissions
  let assignedCount = 0;
  let skippedCount = 0;

  for (const permission of allPermissions) {
    if (existingPermissionIds.has(permission.id)) {
      console.log(
        `   ⏭️  ${permission.resource}:${permission.action} — already assigned`,
      );
      skippedCount++;
      continue;
    }

    await db.rolePermission.create({
      data: {
        tenantId,
        roleId: adminRole.id,
        permissionId: permission.id,
      },
    });

    console.log(
      `   ✅ ${permission.resource}:${permission.action} — ${permission.displayName}`,
    );
    assignedCount++;
  }

  // Step 5: Summary
  console.log(`\n${"=".repeat(60)}`);
  console.log(`[Admin Permissions] ${SUCCESS_MESSAGES.COMPLETE}`);
  console.log(`   ✅ Newly assigned: ${assignedCount}`);
  console.log(`   ⏭️  Already assigned: ${skippedCount}`);
  console.log(`   📊 Total permissions: ${allPermissions.length}`);
  console.log(`${"=".repeat(60)}\n`);
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];

  if (!tenantId) {
    console.error(ERROR_MESSAGES.MISSING_ARGS);
    console.error("\nExample:");
    console.error("  npx tsx scripts/assign-admin-permissions.ts tenant_123");
    process.exit(1);
  }

  try {
    await assignAdminPermissions(tenantId);
  } catch (error) {
    console.error(
      "[Admin Permissions] ❌ Failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exit(1);
  }
}

main();
