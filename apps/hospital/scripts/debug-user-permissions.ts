#!/usr/bin/env npx tsx
/**
 * Debug User Permissions Script
 *
 * Checks what permissions a specific user has and diagnoses permission issues.
 *
 * Usage:
 *   npx tsx scripts/debug-user-permissions.ts <tenantId> <userId>
 */

import { getHospitalTenantContext } from "@healthai/database";

async function debugUserPermissions(
  tenantId: string,
  userId: string,
): Promise<void> {
  console.log(`[Debug] Checking permissions for user: ${userId}\n`);
  const { db } = await getHospitalTenantContext(tenantId);

  // Get user details
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      isActive: true,
    },
  });

  if (!user) {
    console.error("❌ User not found");
    return;
  }

  console.log("👤 User Details:");
  console.log(`   Email: ${user.email}`);
  console.log(`   Name: ${user.firstName} ${user.lastName}`);
  console.log(`   Active: ${user.isActive}\n`);

  // Get user roles
  const userRoles = await db.userRole.findMany({
    where: { userId, isActive: true },
    include: {
      role: {
        select: {
          id: true,
          name: true,
          displayName: true,
          isActive: true,
        },
      },
    },
  });

  console.log(`🔐 User Roles (${userRoles.length}):`);
  if (userRoles.length === 0) {
    console.log("   ⚠️  No roles assigned!\n");
  } else {
    userRoles.forEach((ur) => {
      console.log(`   - ${ur.role.displayName} (${ur.role.name})`);
      console.log(`     Role ID: ${ur.role.id}`);
      console.log(`     Active: ${ur.role.isActive}`);
    });
    console.log();
  }

  // Get permissions for each role
  for (const userRole of userRoles) {
    const rolePermissions = await db.rolePermission.findMany({
      where: {
        tenantId,
        roleId: userRole.roleId,
      },
      include: {
        permission: {
          select: {
            id: true,
            resource: true,
            action: true,
            displayName: true,
            isActive: true,
          },
        },
      },
    });

    console.log(
      `📋 Permissions for role "${userRole.role.displayName}" (${rolePermissions.length}):`,
    );
    if (rolePermissions.length === 0) {
      console.log("   ⚠️  No permissions assigned to this role!\n");
    } else {
      // Group by resource
      const byResource: Record<string, string[]> = {};
      rolePermissions.forEach((rp) => {
        const resource = rp.permission.resource;
        if (!byResource[resource]) {
          byResource[resource] = [];
        }
        byResource[resource].push(rp.permission.action);
      });

      Object.entries(byResource)
        .sort()
        .forEach(([resource, actions]) => {
          console.log(`   ${resource}: [${actions.join(", ")}]`);
        });
      console.log();
    }

    // Check specifically for role:list permission
    const roleListPermission = rolePermissions.find(
      (rp) =>
        rp.permission.resource === "role" && rp.permission.action === "list",
    );

    if (roleListPermission) {
      console.log("   ✅ Has role:list permission");
      console.log(`      Permission ID: ${roleListPermission.permission.id}`);
      console.log(`      Active: ${roleListPermission.permission.isActive}\n`);
    } else {
      console.log("   ❌ Missing role:list permission!\n");
    }
  }

  // Check if role:list permission exists in the system
  const roleListPerm = await db.permission.findUnique({
    where: {
      resource_action: {
        resource: "role",
        action: "list",
      },
    },
  });

  console.log("🔍 System Check:");
  if (roleListPerm) {
    console.log(`   ✅ role:list permission exists (ID: ${roleListPerm.id})`);
    console.log(`      Active: ${roleListPerm.isActive}`);
  } else {
    console.log("   ❌ role:list permission does NOT exist in system!");
  }
}

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  const userId = process.argv[3];

  if (!tenantId || !userId) {
    console.error(
      "Usage: npx tsx scripts/debug-user-permissions.ts <tenantId> <userId>",
    );
    console.error("\nExample:");
    console.error(
      "  npx tsx scripts/debug-user-permissions.ts tenant_123 user_456",
    );
    process.exit(1);
  }

  try {
    await debugUserPermissions(tenantId, userId);
  } catch (error) {
    console.error(
      "[Debug] ❌ Failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exit(1);
  }
}

main();
