#!/usr/bin/env npx tsx
/**
 * Hospital Portal Permission Seed Script
 *
 * Seeds default permissions grouped by category:
 * - Clinical: Patient care, appointments, prescriptions, lab orders
 * - Administrative: Staff, departments, shifts, attendance, leave
 * - Financial: Billing, invoices, payments, rate lists
 *
 * Usage:
 *   npx tsx scripts/seed-permissions.ts
 *   npx tsx scripts/seed-permissions.ts --tenant=<tenantId>
 *
 * Environment:
 *   SEED_TENANT_ID - Default tenant ID if not provided via CLI
 */

import { sharedHospitalDb } from "@healthai/database";

// ============================================================================
// CONSTANTS
// ============================================================================

const PERMISSION_CATEGORIES = {
  CLINICAL: "clinical",
  ADMINISTRATIVE: "administrative",
  FINANCIAL: "financial",
} as const;

const ACTIONS = {
  CREATE: "create",
  READ: "read",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  APPROVE: "approve",
  CANCEL: "cancel",
  EXPORT: "export",
  ASSIGN: "assign",
} as const;

// ============================================================================
// PERMISSION DEFINITIONS
// ============================================================================

interface PermissionDefinition {
  resource: string;
  action: string;
  displayName: string;
  description: string;
  category: string;
}

const CLINICAL_PERMISSIONS: PermissionDefinition[] = [
  // Patients
  {
    resource: "patients",
    action: ACTIONS.CREATE,
    displayName: "Create Patients",
    description: "Register new patients",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "patients",
    action: ACTIONS.READ,
    displayName: "View Patients",
    description: "View patient information",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "patients",
    action: ACTIONS.UPDATE,
    displayName: "Update Patients",
    description: "Modify patient information",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "patients",
    action: ACTIONS.DELETE,
    displayName: "Delete Patients",
    description: "Remove patient records",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "patients",
    action: ACTIONS.LIST,
    displayName: "List Patients",
    description: "View patient list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "patients",
    action: ACTIONS.EXPORT,
    displayName: "Export Patients",
    description: "Export patient data",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Appointments
  {
    resource: "appointments",
    action: ACTIONS.CREATE,
    displayName: "Create Appointments",
    description: "Schedule new appointments",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "appointments",
    action: ACTIONS.READ,
    displayName: "View Appointments",
    description: "View appointment schedules",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "appointments",
    action: ACTIONS.UPDATE,
    displayName: "Update Appointments",
    description: "Modify appointment details",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "appointments",
    action: ACTIONS.LIST,
    displayName: "List Appointments",
    description: "View appointment list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "appointments",
    action: ACTIONS.CANCEL,
    displayName: "Cancel Appointments",
    description: "Cancel scheduled appointments",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Prescriptions
  {
    resource: "prescriptions",
    action: ACTIONS.CREATE,
    displayName: "Create Prescriptions",
    description: "Write prescriptions",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "prescriptions",
    action: ACTIONS.READ,
    displayName: "View Prescriptions",
    description: "View prescription history",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "prescriptions",
    action: ACTIONS.UPDATE,
    displayName: "Update Prescriptions",
    description: "Modify prescriptions",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "prescriptions",
    action: ACTIONS.LIST,
    displayName: "List Prescriptions",
    description: "View prescription list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Lab Orders
  {
    resource: "lab_orders",
    action: ACTIONS.CREATE,
    displayName: "Create Lab Orders",
    description: "Order laboratory tests",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_orders",
    action: ACTIONS.READ,
    displayName: "View Lab Orders",
    description: "View lab order details",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_orders",
    action: ACTIONS.UPDATE,
    displayName: "Update Lab Orders",
    description: "Modify lab orders",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_orders",
    action: ACTIONS.LIST,
    displayName: "List Lab Orders",
    description: "View lab order list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_orders",
    action: ACTIONS.CANCEL,
    displayName: "Cancel Lab Orders",
    description: "Cancel lab orders",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Lab Results (NEW)
  {
    resource: "lab_result",
    action: ACTIONS.CREATE,
    displayName: "Create Lab Results",
    description: "Record laboratory test results",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_result",
    action: ACTIONS.READ,
    displayName: "View Lab Results",
    description: "View laboratory test results",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_result",
    action: ACTIONS.UPDATE,
    displayName: "Update Lab Results",
    description: "Modify laboratory test results",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "lab_result",
    action: ACTIONS.LIST,
    displayName: "List Lab Results",
    description: "View lab results list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Admission (NEW)
  {
    resource: "admission",
    action: ACTIONS.CREATE,
    displayName: "Create Admissions",
    description: "Admit patients to hospital",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "admission",
    action: ACTIONS.READ,
    displayName: "View Admissions",
    description: "View admission details",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "admission",
    action: ACTIONS.UPDATE,
    displayName: "Update Admissions",
    description: "Modify admission details",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "admission",
    action: ACTIONS.LIST,
    displayName: "List Admissions",
    description: "View admission list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "admission",
    action: ACTIONS.CANCEL,
    displayName: "Cancel Admissions",
    description: "Cancel patient admissions",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Medical Records
  {
    resource: "medical_records",
    action: ACTIONS.CREATE,
    displayName: "Create Medical Records",
    description: "Add medical records",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "medical_records",
    action: ACTIONS.READ,
    displayName: "View Medical Records",
    description: "View medical history",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "medical_records",
    action: ACTIONS.UPDATE,
    displayName: "Update Medical Records",
    description: "Modify medical records",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "medical_records",
    action: ACTIONS.LIST,
    displayName: "List Medical Records",
    description: "View medical records list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Vitals
  {
    resource: "vitals",
    action: ACTIONS.CREATE,
    displayName: "Record Vitals",
    description: "Record patient vitals",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "vitals",
    action: ACTIONS.READ,
    displayName: "View Vitals",
    description: "View vital signs",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "vitals",
    action: ACTIONS.LIST,
    displayName: "List Vitals",
    description: "View vitals list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },

  // Pharmacy
  {
    resource: "pharmacy",
    action: ACTIONS.READ,
    displayName: "View Pharmacy",
    description: "View pharmacy inventory",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "pharmacy",
    action: ACTIONS.UPDATE,
    displayName: "Manage Pharmacy",
    description: "Manage pharmacy stock",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
  {
    resource: "pharmacy",
    action: ACTIONS.LIST,
    displayName: "List Pharmacy",
    description: "View pharmacy inventory list",
    category: PERMISSION_CATEGORIES.CLINICAL,
  },
];

const ADMINISTRATIVE_PERMISSIONS: PermissionDefinition[] = [
  // Departments
  {
    resource: "departments",
    action: ACTIONS.CREATE,
    displayName: "Create Departments",
    description: "Add new departments",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "departments",
    action: ACTIONS.READ,
    displayName: "View Departments",
    description: "View department list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "departments",
    action: ACTIONS.UPDATE,
    displayName: "Update Departments",
    description: "Modify department details",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "departments",
    action: ACTIONS.DELETE,
    displayName: "Delete Departments",
    description: "Remove departments",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "departments",
    action: ACTIONS.LIST,
    displayName: "List Departments",
    description: "View departments list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Staff
  {
    resource: "staff",
    action: ACTIONS.CREATE,
    displayName: "Create Staff",
    description: "Add new staff members",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "staff",
    action: ACTIONS.READ,
    displayName: "View Staff",
    description: "View staff information",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "staff",
    action: ACTIONS.UPDATE,
    displayName: "Update Staff",
    description: "Modify staff details",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "staff",
    action: ACTIONS.DELETE,
    displayName: "Delete Staff",
    description: "Remove staff members",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "staff",
    action: ACTIONS.LIST,
    displayName: "List Staff",
    description: "View staff list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Shifts
  {
    resource: "shifts",
    action: ACTIONS.CREATE,
    displayName: "Create Shifts",
    description: "Define new shifts",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "shifts",
    action: ACTIONS.READ,
    displayName: "View Shifts",
    description: "View shift schedules",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "shifts",
    action: ACTIONS.UPDATE,
    displayName: "Update Shifts",
    description: "Modify shift details",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "shifts",
    action: ACTIONS.DELETE,
    displayName: "Delete Shifts",
    description: "Remove shifts",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "shifts",
    action: ACTIONS.LIST,
    displayName: "List Shifts",
    description: "View shifts list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "shifts",
    action: ACTIONS.ASSIGN,
    displayName: "Assign Shifts",
    description: "Assign staff to shifts",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Attendance
  {
    resource: "attendance",
    action: ACTIONS.CREATE,
    displayName: "Record Attendance",
    description: "Record staff attendance",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "attendance",
    action: ACTIONS.READ,
    displayName: "View Attendance",
    description: "View attendance records",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "attendance",
    action: ACTIONS.UPDATE,
    displayName: "Update Attendance",
    description: "Modify attendance records",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "attendance",
    action: ACTIONS.LIST,
    displayName: "List Attendance",
    description: "View attendance list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "attendance",
    action: ACTIONS.APPROVE,
    displayName: "Approve Attendance",
    description: "Approve attendance entries",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "attendance",
    action: ACTIONS.EXPORT,
    displayName: "Export Attendance",
    description: "Export attendance data",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Leave
  {
    resource: "leave",
    action: ACTIONS.CREATE,
    displayName: "Apply Leave",
    description: "Apply for leave",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "leave",
    action: ACTIONS.READ,
    displayName: "View Leave",
    description: "View leave requests",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "leave",
    action: ACTIONS.UPDATE,
    displayName: "Update Leave",
    description: "Modify leave requests",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "leave",
    action: ACTIONS.LIST,
    displayName: "List Leave",
    description: "View leave requests list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "leave",
    action: ACTIONS.APPROVE,
    displayName: "Approve Leave",
    description: "Approve/reject leave requests",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "leave",
    action: ACTIONS.CANCEL,
    displayName: "Cancel Leave",
    description: "Cancel approved leave",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Roles
  {
    resource: "roles",
    action: ACTIONS.CREATE,
    displayName: "Create Roles",
    description: "Create new roles",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "roles",
    action: ACTIONS.READ,
    displayName: "View Roles",
    description: "View role definitions",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "roles",
    action: ACTIONS.UPDATE,
    displayName: "Update Roles",
    description: "Modify role permissions",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "roles",
    action: ACTIONS.DELETE,
    displayName: "Delete Roles",
    description: "Remove custom roles",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "roles",
    action: ACTIONS.LIST,
    displayName: "List Roles",
    description: "View roles list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "roles",
    action: ACTIONS.ASSIGN,
    displayName: "Assign Roles",
    description: "Assign roles to users",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Hospital Config
  {
    resource: "hospital_config",
    action: ACTIONS.READ,
    displayName: "View Hospital Config",
    description: "View hospital settings",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "hospital_config",
    action: ACTIONS.UPDATE,
    displayName: "Update Hospital Config",
    description: "Modify hospital settings",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Settings (NEW)
  {
    resource: "settings",
    action: ACTIONS.READ,
    displayName: "View Settings",
    description: "View system settings",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "settings",
    action: ACTIONS.UPDATE,
    displayName: "Update Settings",
    description: "Modify system settings",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Consent Templates
  {
    resource: "consent_templates",
    action: ACTIONS.CREATE,
    displayName: "Create Consent Templates",
    description: "Create consent forms",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "consent_templates",
    action: ACTIONS.READ,
    displayName: "View Consent Templates",
    description: "View consent templates",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "consent_templates",
    action: ACTIONS.UPDATE,
    displayName: "Update Consent Templates",
    description: "Modify consent templates",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "consent_templates",
    action: ACTIONS.DELETE,
    displayName: "Delete Consent Templates",
    description: "Remove consent templates",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "consent_templates",
    action: ACTIONS.LIST,
    displayName: "List Consent Templates",
    description: "View consent templates list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },

  // Audit Logs
  {
    resource: "audit_logs",
    action: ACTIONS.READ,
    displayName: "View Audit Logs",
    description: "View system audit logs",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "audit_logs",
    action: ACTIONS.LIST,
    displayName: "List Audit Logs",
    description: "View audit logs list",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
  {
    resource: "audit_logs",
    action: ACTIONS.EXPORT,
    displayName: "Export Audit Logs",
    description: "Export audit log data",
    category: PERMISSION_CATEGORIES.ADMINISTRATIVE,
  },
];

const FINANCIAL_PERMISSIONS: PermissionDefinition[] = [
  // Billing
  {
    resource: "billing",
    action: ACTIONS.CREATE,
    displayName: "Create Bills",
    description: "Generate patient bills",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "billing",
    action: ACTIONS.READ,
    displayName: "View Bills",
    description: "View billing information",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "billing",
    action: ACTIONS.UPDATE,
    displayName: "Update Bills",
    description: "Modify billing details",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "billing",
    action: ACTIONS.LIST,
    displayName: "List Bills",
    description: "View billing list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "billing",
    action: ACTIONS.CANCEL,
    displayName: "Cancel Bills",
    description: "Cancel/void bills",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Invoices
  {
    resource: "invoices",
    action: ACTIONS.CREATE,
    displayName: "Create Invoices",
    description: "Generate invoices",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "invoices",
    action: ACTIONS.READ,
    displayName: "View Invoices",
    description: "View invoice details",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "invoices",
    action: ACTIONS.UPDATE,
    displayName: "Update Invoices",
    description: "Modify invoices",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "invoices",
    action: ACTIONS.LIST,
    displayName: "List Invoices",
    description: "View invoices list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "invoices",
    action: ACTIONS.EXPORT,
    displayName: "Export Invoices",
    description: "Export invoice data",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Payments
  {
    resource: "payments",
    action: ACTIONS.CREATE,
    displayName: "Record Payments",
    description: "Record payment receipts",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "payments",
    action: ACTIONS.READ,
    displayName: "View Payments",
    description: "View payment history",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "payments",
    action: ACTIONS.UPDATE,
    displayName: "Update Payments",
    description: "Modify payment records",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "payments",
    action: ACTIONS.LIST,
    displayName: "List Payments",
    description: "View payments list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Refunds
  {
    resource: "refunds",
    action: ACTIONS.CREATE,
    displayName: "Process Refunds",
    description: "Process refund requests",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "refunds",
    action: ACTIONS.READ,
    displayName: "View Refunds",
    description: "View refund history",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "refunds",
    action: ACTIONS.LIST,
    displayName: "List Refunds",
    description: "View refunds list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "refunds",
    action: ACTIONS.APPROVE,
    displayName: "Approve Refunds",
    description: "Approve refund requests",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Rate Lists
  {
    resource: "rate_lists",
    action: ACTIONS.CREATE,
    displayName: "Create Rate Lists",
    description: "Create pricing catalogs",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "rate_lists",
    action: ACTIONS.READ,
    displayName: "View Rate Lists",
    description: "View pricing information",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "rate_lists",
    action: ACTIONS.UPDATE,
    displayName: "Update Rate Lists",
    description: "Modify pricing",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "rate_lists",
    action: ACTIONS.DELETE,
    displayName: "Delete Rate Lists",
    description: "Remove rate lists",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "rate_lists",
    action: ACTIONS.LIST,
    displayName: "List Rate Lists",
    description: "View rate lists",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Service Categories
  {
    resource: "service_categories",
    action: ACTIONS.CREATE,
    displayName: "Create Service Categories",
    description: "Add service categories",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "service_categories",
    action: ACTIONS.READ,
    displayName: "View Service Categories",
    description: "View service catalog",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "service_categories",
    action: ACTIONS.UPDATE,
    displayName: "Update Service Categories",
    description: "Modify service categories",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "service_categories",
    action: ACTIONS.DELETE,
    displayName: "Delete Service Categories",
    description: "Remove service categories",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "service_categories",
    action: ACTIONS.LIST,
    displayName: "List Service Categories",
    description: "View service categories list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Insurance
  {
    resource: "insurance",
    action: ACTIONS.CREATE,
    displayName: "Add Insurance",
    description: "Add insurance claims",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "insurance",
    action: ACTIONS.READ,
    displayName: "View Insurance",
    description: "View insurance details",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "insurance",
    action: ACTIONS.UPDATE,
    displayName: "Update Insurance",
    description: "Modify insurance claims",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "insurance",
    action: ACTIONS.LIST,
    displayName: "List Insurance",
    description: "View insurance claims list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "insurance",
    action: ACTIONS.APPROVE,
    displayName: "Approve Insurance",
    description: "Approve insurance claims",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },

  // Financial Reports
  {
    resource: "financial_reports",
    action: ACTIONS.READ,
    displayName: "View Financial Reports",
    description: "View financial reports",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "financial_reports",
    action: ACTIONS.LIST,
    displayName: "List Financial Reports",
    description: "View financial reports list",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
  {
    resource: "financial_reports",
    action: ACTIONS.EXPORT,
    displayName: "Export Financial Reports",
    description: "Export financial data",
    category: PERMISSION_CATEGORIES.FINANCIAL,
  },
];

// Combine all permissions
const ALL_PERMISSIONS: PermissionDefinition[] = [
  ...CLINICAL_PERMISSIONS,
  ...ADMINISTRATIVE_PERMISSIONS,
  ...FINANCIAL_PERMISSIONS,
];

// ============================================================================
// SEED FUNCTIONS
// ============================================================================

/**
 * Seeds all default permissions
 */
export async function seedPermissions(): Promise<void> {
  console.log("[Permission Seed] Starting permission seed...");
  console.log(
    `[Permission Seed] Total permissions to seed: ${ALL_PERMISSIONS.length}`,
  );

  let created = 0;
  let updated = 0;

  for (const permission of ALL_PERMISSIONS) {
    const result = await sharedHospitalDb.permission.upsert({
      where: {
        resource_action: {
          resource: permission.resource,
          action: permission.action,
        },
      },
      create: {
        resource: permission.resource,
        action: permission.action,
        displayName: permission.displayName,
        description: permission.description,
        category: permission.category,
        isActive: true,
      },
      update: {
        displayName: permission.displayName,
        description: permission.description,
        category: permission.category,
      },
    });

    if (result.createdAt.getTime() === result.updatedAt.getTime()) {
      created++;
    } else {
      updated++;
    }
  }

  console.log(`[Permission Seed] ✅ Created: ${created}, Updated: ${updated}`);
  console.log("[Permission Seed] Permission seed completed successfully!");
}

/**
 * Gets permissions grouped by category
 */
export async function getPermissionsByCategory(): Promise<
  Record<string, PermissionDefinition[]>
> {
  return {
    [PERMISSION_CATEGORIES.CLINICAL]: CLINICAL_PERMISSIONS,
    [PERMISSION_CATEGORIES.ADMINISTRATIVE]: ADMINISTRATIVE_PERMISSIONS,
    [PERMISSION_CATEGORIES.FINANCIAL]: FINANCIAL_PERMISSIONS,
  };
}

/**
 * Gets all permission definitions (for use in other modules)
 */
export function getAllPermissionDefinitions(): PermissionDefinition[] {
  return ALL_PERMISSIONS;
}

// ============================================================================
// CLI ENTRY POINT
// ============================================================================

async function main(): Promise<void> {
  console.log("=".repeat(60));
  console.log("Hospital Portal Permission Seed Script");
  console.log("=".repeat(60));

  try {
    await seedPermissions();

    // Print summary by category
    console.log("\n📊 Permission Summary by Category:");
    console.log(`   Clinical: ${CLINICAL_PERMISSIONS.length} permissions`);
    console.log(
      `   Administrative: ${ADMINISTRATIVE_PERMISSIONS.length} permissions`,
    );
    console.log(`   Financial: ${FINANCIAL_PERMISSIONS.length} permissions`);
    console.log(`   Total: ${ALL_PERMISSIONS.length} permissions`);

    console.log("\n" + "=".repeat(60));
    console.log("Seed completed successfully!");
    console.log("=".repeat(60));
  } catch (error) {
    console.error("[Permission Seed] ❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await sharedHospitalDb.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  main();
}
