#!/usr/bin/env npx tsx
/**
 * Hospital Portal System Roles Seed Script
 *
 * Seeds default system roles with their permissions:
 * - admin: Full access to all features
 * - hospital_admin: Alias for admin (for consistency with requirements)
 * - doctor: Clinical access + limited admin + lab results read
 * - nurse: Clinical access (no prescriptions) + admissions read
 * - receptionist: Patient registration + appointments + admissions create/read
 * - billing_staff: Financial access
 * - lab_technician: Lab orders + full lab results access
 * - pharmacist: Pharmacy + prescriptions access
 *
 * Usage:
 *   npx tsx scripts/seed-roles.ts --tenant=<tenantId>
 *
 * Environment:
 *   SEED_TENANT_ID - Default tenant ID if not provided via CLI
 */

import { sharedHospitalDb } from "@healthai/database";
import { seedPermissions } from "./seed-permissions";

// ============================================================================
// CONSTANTS
// ============================================================================

const SYSTEM_ROLES = {
  ADMIN: "admin",
  HOSPITAL_ADMIN: "hospital_admin", // Alias for admin (for consistency with requirements)
  DOCTOR: "doctor",
  NURSE: "nurse",
  RECEPTIONIST: "receptionist",
  BILLING_STAFF: "billing_staff",
  LAB_TECHNICIAN: "lab_technician",
  PHARMACIST: "pharmacist",
} as const;

// ============================================================================
// ROLE DEFINITIONS
// ============================================================================

interface RoleDefinition {
  name: string;
  displayName: string;
  description: string;
  permissions: string[]; // Format: "resource:action"
}

const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    name: SYSTEM_ROLES.ADMIN,
    displayName: "Administrator",
    description: "Full access to all hospital features and settings",
    permissions: ["*:*"], // All permissions
  },
  {
    name: SYSTEM_ROLES.HOSPITAL_ADMIN,
    displayName: "Hospital Administrator",
    description:
      "Full access to all hospital features and settings (alias for admin)",
    permissions: ["*:*"], // All permissions - same as admin
  },
  {
    name: SYSTEM_ROLES.DOCTOR,
    displayName: "Doctor",
    description: "Clinical access for patient care and treatment",
    permissions: [
      // Clinical - Full access
      "patients:read",
      "patients:update",
      "appointments:read",
      "appointments:update",
      "appointments:cancel",
      "prescriptions:create",
      "prescriptions:read",
      "prescriptions:update",
      "lab_orders:create",
      "lab_orders:read",
      "lab_orders:update",
      "lab_orders:cancel",
      "medical_records:create",
      "medical_records:read",
      "medical_records:update",
      "vitals:create",
      "vitals:read",
      // Lab Results - Read access for reviewing patient results
      "lab_result:read",
      "lab_result:list",
      // Administrative - Limited
      "departments:read",
      "staff:read",
      "leave:create",
      "leave:read",
      "attendance:read",
    ],
  },
  {
    name: SYSTEM_ROLES.NURSE,
    displayName: "Nurse",
    description: "Clinical support for patient care",
    permissions: [
      // Clinical - Limited (no prescriptions)
      "patients:read",
      "patients:update",
      "appointments:read",
      "appointments:update",
      "lab_orders:read",
      "medical_records:read",
      "vitals:create",
      "vitals:read",
      // Admissions - Read access for patient care coordination
      "admission:read",
      "admission:list",
      // Administrative - Limited
      "departments:read",
      "staff:read",
      "leave:create",
      "leave:read",
      "attendance:create",
      "attendance:read",
    ],
  },
  {
    name: SYSTEM_ROLES.RECEPTIONIST,
    displayName: "Receptionist",
    description: "Patient registration and appointment management",
    permissions: [
      // Clinical - Registration focused
      "patients:create",
      "patients:read",
      "patients:update",
      "appointments:create",
      "appointments:read",
      "appointments:update",
      "appointments:cancel",
      // Admissions - Create and read for patient intake
      "admission:create",
      "admission:read",
      // Administrative - Limited
      "departments:read",
      "staff:read",
      "leave:create",
      "leave:read",
      "attendance:create",
      "attendance:read",
      // Financial - Limited
      "billing:read",
      "payments:read",
    ],
  },
  {
    name: SYSTEM_ROLES.BILLING_STAFF,
    displayName: "Billing Staff",
    description: "Financial operations and billing management",
    permissions: [
      // Clinical - Read only
      "patients:read",
      "appointments:read",
      // Financial - Full access
      "billing:create",
      "billing:read",
      "billing:update",
      "billing:cancel",
      "invoices:create",
      "invoices:read",
      "invoices:update",
      "invoices:export",
      "payments:create",
      "payments:read",
      "payments:update",
      "refunds:create",
      "refunds:read",
      "rate_lists:read",
      "service_categories:read",
      "insurance:create",
      "insurance:read",
      "insurance:update",
      "financial_reports:read",
      "financial_reports:export",
      // Administrative - Limited
      "departments:read",
      "leave:create",
      "leave:read",
      "attendance:create",
      "attendance:read",
    ],
  },
  {
    name: SYSTEM_ROLES.LAB_TECHNICIAN,
    displayName: "Lab Technician",
    description: "Laboratory operations and test management",
    permissions: [
      // Clinical - Lab focused
      "patients:read",
      "lab_orders:read",
      "lab_orders:update",
      // Lab Results - Full access for managing test results
      "lab_result:create",
      "lab_result:read",
      "lab_result:update",
      "lab_result:list",
      // Administrative - Limited
      "departments:read",
      "staff:read",
      "leave:create",
      "leave:read",
      "attendance:create",
      "attendance:read",
    ],
  },
  {
    name: SYSTEM_ROLES.PHARMACIST,
    displayName: "Pharmacist",
    description: "Pharmacy operations and medication dispensing",
    permissions: [
      // Clinical - Pharmacy focused
      "patients:read",
      "prescriptions:read",
      "pharmacy:read",
      "pharmacy:update",
      // Administrative - Limited
      "departments:read",
      "staff:read",
      "leave:create",
      "leave:read",
      "attendance:create",
      "attendance:read",
    ],
  },
];

// ============================================================================
// SEED FUNCTIONS
// ============================================================================

/**
 * Seeds system roles for a tenant
 */
export async function seedSystemRoles(tenantId: string): Promise<void> {
  console.log(`[Role Seed] Starting role seed for tenant: ${tenantId}`);

  // First, ensure permissions exist
  await seedPermissions();

  // Get all permissions from database
  const allPermissions = await sharedHospitalDb.permission.findMany({
    where: { isActive: true },
  });

  const permissionMap = new Map(
    allPermissions.map((p) => [`${p.resource}:${p.action}`, p.id]),
  );

  console.log(
    `[Role Seed] Found ${allPermissions.length} permissions in database`,
  );

  for (const roleDef of ROLE_DEFINITIONS) {
    // Create or update the role
    const role = await sharedHospitalDb.role.upsert({
      where: {
        tenantId_name: {
          tenantId,
          name: roleDef.name,
        },
      },
      create: {
        tenantId,
        name: roleDef.name,
        displayName: roleDef.displayName,
        description: roleDef.description,
        isSystemRole: true,
        isActive: true,
      },
      update: {
        displayName: roleDef.displayName,
        description: roleDef.description,
        isSystemRole: true,
      },
    });

    console.log(`[Role Seed] ✅ Role created/updated: ${roleDef.displayName}`);

    // Assign permissions to role
    await assignPermissionsToRole(
      tenantId,
      role.id,
      roleDef.permissions,
      permissionMap,
    );
  }

  console.log("[Role Seed] System roles seed completed successfully!");
}

/**
 * Assigns permissions to a role
 */
async function assignPermissionsToRole(
  tenantId: string,
  roleId: string,
  permissionKeys: string[],
  permissionMap: Map<string, string>,
): Promise<void> {
  // Handle wildcard permission (admin gets all)
  const isWildcard = permissionKeys.includes("*:*");
  const permissionIds = isWildcard
    ? Array.from(permissionMap.values())
    : permissionKeys
        .map((key) => permissionMap.get(key))
        .filter((id): id is string => id !== undefined);

  // Remove existing role permissions
  await sharedHospitalDb.rolePermission.deleteMany({
    where: { roleId, tenantId },
  });

  // Create new role permissions
  if (permissionIds.length > 0) {
    await sharedHospitalDb.rolePermission.createMany({
      data: permissionIds.map((permissionId) => ({
        tenantId,
        roleId,
        permissionId,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }

  console.log(`   └─ Assigned ${permissionIds.length} permissions`);
}

/**
 * Gets all system role names
 */
export function getSystemRoleNames(): string[] {
  return Object.values(SYSTEM_ROLES);
}

/**
 * Checks if a role name is a system role
 */
export function isSystemRole(roleName: string): boolean {
  return Object.values(SYSTEM_ROLES).includes(
    roleName as (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES],
  );
}

// ============================================================================
// CLI ENTRY POINT
// ============================================================================

async function main(): Promise<void> {
  // Parse CLI arguments
  const args = process.argv.slice(2);
  const tenantArg = args.find((a) => a.startsWith("--tenant="));
  const tenantId = tenantArg?.split("=")[1] || process.env.SEED_TENANT_ID;

  if (!tenantId) {
    console.error("Error: Tenant ID is required.");
    console.error("Usage: npx tsx scripts/seed-roles.ts --tenant=<tenantId>");
    console.error("Or set SEED_TENANT_ID environment variable.");
    process.exit(1);
  }

  console.log("=".repeat(60));
  console.log("Hospital Portal System Roles Seed Script");
  console.log("=".repeat(60));
  console.log(`Tenant ID: ${tenantId}`);
  console.log("");

  try {
    await seedSystemRoles(tenantId);

    // Print summary
    console.log("\n📊 System Roles Summary:");
    for (const roleDef of ROLE_DEFINITIONS) {
      const permCount = roleDef.permissions.includes("*:*")
        ? "All"
        : roleDef.permissions.length.toString();
      console.log(`   ${roleDef.displayName}: ${permCount} permissions`);
    }

    console.log("\n" + "=".repeat(60));
    console.log("Seed completed successfully!");
    console.log("=".repeat(60));
  } catch (error) {
    console.error("[Role Seed] ❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await sharedHospitalDb.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  main();
}
