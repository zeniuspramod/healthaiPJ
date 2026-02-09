#!/usr/bin/env npx tsx
/**
 * Hospital Portal Admin User Linking Script
 *
 * Links existing admin users (created before staff-member enhancement)
 * to StaffMember records directly via database operations.
 *
 * This script:
 * 1. Finds all users with admin role who don't have a StaffMember record
 * 2. Creates StaffMember records for each orphaned admin user
 * 3. Assigns appropriate staff category and employment type
 *
 * Note: This script bypasses the API and creates records directly in the database
 * to avoid authentication requirements. It follows the same logic as the
 * StaffProvisioningService.linkOrphanedUser method.
 *
 * Usage:
 *   npx tsx scripts/link-admin-users.ts <tenantId>
 *
 * Example:
 *   npx tsx scripts/link-admin-users.ts tenant_123
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

const ADMIN_ROLE_NAME = "admin";
const DEFAULT_CATEGORY = "admin";
const DEFAULT_EMPLOYMENT_TYPE = "full_time";
const DEFAULT_DESIGNATION = "Hospital Administrator";

const ERROR_MESSAGES = {
  MISSING_ARGS: "Usage: npx tsx scripts/link-admin-users.ts <tenantId>",
  NO_ADMIN_ROLE: "Admin role not found in the system",
  NO_ORPHANED_USERS: "No orphaned admin users found",
  STAFF_CREATION_FAILED: "Failed to create StaffMember record",
} as const;

const SUCCESS_MESSAGES = {
  FOUND_USERS: "Found orphaned admin users",
  CREATING_STAFF: "Creating StaffMember for user",
  CREATE_SUCCESS: "Successfully created StaffMember",
  COMPLETE: "Admin user linking complete",
} as const;

// =============================================================================
// TYPES
// =============================================================================

interface OrphanedAdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface LinkUserPayload {
  category: string;
  employmentType: string;
  designation: string;
  joiningDate: Date;
}

interface CreatedStaffMember {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

async function findOrphanedAdminUsers(
  tenantId: string,
): Promise<{ users: OrphanedAdminUser[]; adminRoleId: string }> {
  const { db } = await getHospitalTenantContext(tenantId);

  // Find admin role
  const adminRole = await db.role.findUnique({
    where: { tenantId_name: { tenantId, name: ADMIN_ROLE_NAME } },
  });

  if (!adminRole) {
    throw new Error(ERROR_MESSAGES.NO_ADMIN_ROLE);
  }

  console.log(
    `   🔍 Found admin role: ${adminRole.id} (${adminRole.displayName})`,
  );

  // Debug: Check all users in tenant
  const allUsers = await db.user.findMany({
    where: { tenantId },
    select: {
      id: true,
      email: true,
      isActive: true,
      staffMember: { select: { id: true } },
      userRoles: {
        select: {
          roleId: true,
          isActive: true,
          role: { select: { name: true } },
        },
      },
    },
  });

  console.log(`   📊 Total users in tenant: ${allUsers.length}`);
  allUsers.forEach((user) => {
    console.log(
      `      - ${user.email}: active=${user.isActive}, hasStaff=${!!user.staffMember}, roles=[${user.userRoles.map((ur) => ur.role.name).join(", ")}]`,
    );
  });

  // Find users who don't have a StaffMember record
  // (regardless of role assignment - we'll assign admin role during creation)
  const orphanedUsers = await db.user.findMany({
    where: {
      tenantId,
      isActive: true,
      staffMember: null, // No linked StaffMember
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
    },
  });

  console.log(
    `   ✅ Found ${orphanedUsers.length} users without StaffMember records`,
  );

  return {
    users: orphanedUsers,
    adminRoleId: adminRole.id,
  };
}

async function generateEmployeeId(tenantId: string): Promise<string> {
  const { db } = await getHospitalTenantContext(tenantId);
  const year = new Date().getFullYear();

  const lastStaff = await db.staffMember.findFirst({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    select: { employeeId: true },
  });

  let sequence = 1;
  if (lastStaff?.employeeId) {
    const match = lastStaff.employeeId.match(/EMP-\d{4}-(\d+)/);
    if (match) {
      sequence = parseInt(match[1], 10) + 1;
    }
  }

  return `EMP-${year}-${sequence.toString().padStart(3, "0")}`;
}

async function createStaffMember(
  tenantId: string,
  user: OrphanedAdminUser,
  payload: LinkUserPayload,
  adminRoleId: string,
): Promise<CreatedStaffMember> {
  const { db } = await getHospitalTenantContext(tenantId);

  const employeeId = await generateEmployeeId(tenantId);

  // Create StaffMember and assign admin role in a transaction
  const result = await db.$transaction(async (tx) => {
    // Create StaffMember
    const staffMember = await tx.staffMember.create({
      data: {
        tenantId,
        userId: user.id,
        employeeId,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        email: user.email,
        category: payload.category,
        employmentType: payload.employmentType,
        designation: payload.designation,
        joiningDate: payload.joiningDate,
        status: "active",
      },
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
      },
    });

    // Check if user already has admin role
    const existingRole = await tx.userRole.findUnique({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: adminRoleId,
        },
      },
    });

    // Assign admin role if not already assigned
    if (!existingRole) {
      await tx.userRole.create({
        data: {
          tenantId,
          userId: user.id,
          roleId: adminRoleId,
          isActive: true,
        },
      });
      console.log(`      🔐 Assigned admin role to user`);
    } else {
      console.log(`      ℹ️  User already has admin role`);
    }

    return staffMember;
  });

  return result;
}

function buildLinkPayload(): LinkUserPayload {
  return {
    category: DEFAULT_CATEGORY,
    employmentType: DEFAULT_EMPLOYMENT_TYPE,
    designation: DEFAULT_DESIGNATION,
    joiningDate: new Date(),
  };
}

function logUserInfo(user: OrphanedAdminUser): void {
  console.log(`   📧 Email: ${user.email}`);
  console.log(`   👤 Name: ${user.firstName} ${user.lastName}`);
  console.log(`   📱 Phone: ${user.phone}`);
}

function logSuccess(staffMember: CreatedStaffMember): void {
  console.log(
    `   ✅ ${SUCCESS_MESSAGES.CREATE_SUCCESS}: ${staffMember.employeeId}`,
  );
}

// =============================================================================
// MAIN FUNCTION
// =============================================================================

async function linkAdminUsers(tenantId: string): Promise<void> {
  console.log(`[Admin User Linking] Starting for tenant: ${tenantId}\n`);

  // Step 1: Find orphaned admin users
  const { users, adminRoleId } = await findOrphanedAdminUsers(tenantId);

  if (users.length === 0) {
    console.log(`ℹ️  ${ERROR_MESSAGES.NO_ORPHANED_USERS}`);
    return;
  }

  console.log(`${SUCCESS_MESSAGES.FOUND_USERS}: ${users.length}\n`);

  // Step 2: Create StaffMember for each user
  let successCount = 0;
  let failureCount = 0;

  for (const user of users) {
    console.log(`\n${SUCCESS_MESSAGES.CREATING_STAFF}: ${user.id}`);
    logUserInfo(user);

    try {
      const payload = buildLinkPayload();
      const staffMember = await createStaffMember(
        tenantId,
        user,
        payload,
        adminRoleId,
      );

      logSuccess(staffMember);
      successCount++;
    } catch (error) {
      console.error(
        `   ❌ Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      failureCount++;
    }
  }

  // Step 3: Summary
  console.log(`\n${"=".repeat(60)}`);
  console.log(`[Admin User Linking] ${SUCCESS_MESSAGES.COMPLETE}`);
  console.log(`   ✅ Successfully linked: ${successCount}`);
  console.log(`   ❌ Failed: ${failureCount}`);
  console.log(`   📊 Total processed: ${users.length}`);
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
    console.error("  npx tsx scripts/link-admin-users.ts tenant_123");
    process.exit(1);
  }

  try {
    await linkAdminUsers(tenantId);
  } catch (error) {
    console.error(
      "[Admin User Linking] ❌ Failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exit(1);
  }
}

main();
