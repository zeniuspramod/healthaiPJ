/**
 * Administrator Utilities
 *
 * Shared utility functions for administrator operations including
 * database routing, validation, and portal determination
 */

import {
  managementDb,
  getTenantContext,
  getDiagnosticTenantContext,
  getDentalTenantContext,
  getHospitalTenantContext,
} from "@healthai/database";
import type {
  DatabaseTarget,
  ValidationResult,
  Administrator,
  UpdateUserData,
  UserFilters,
} from "./administrator-types";

/**
 * Determine target database for a tenant
 */
export async function determineTargetDatabase(
  tenantId: string,
): Promise<DatabaseTarget> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: {
      type: true,
      deploymentModel: true,
      specialties: {
        include: { specialty: true },
      },
    },
  });

  if (!tenant) {
    throw new Error(`Tenant not found: ${tenantId}`);
  }

  return {
    type: tenant.deploymentModel === "isolated" ? "isolated" : "shared",
    organizationType: tenant.type,
    isDental: await isDentalClinic(tenantId),
  };
}

/**
 * Check if tenant is a dental clinic
 */
export async function isDentalClinic(tenantId: string): Promise<boolean> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: {
      type: true,
      specialties: {
        include: { specialty: true },
      },
    },
  });

  if (!tenant || tenant.type !== "clinic") {
    return false;
  }

  return tenant.specialties.some((ts) => ts.specialty.name === "Dental");
}

/**
 * Get user from appropriate database
 *
 * Note: getTenantContext, getDiagnosticTenantContext, getDentalTenantContext, and getHospitalTenantContext
 * already handle isolated databases internally.
 */
export async function getUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<Administrator | null> {
  const target = await determineTargetDatabase(tenantId);

  // Hospital (shared or isolated - context handles both)
  if (target.organizationType === "hospital") {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId },
    }) as unknown as Promise<Administrator | null>;
  }

  // Diagnostic center (shared or isolated - context handles both)
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    }) as Promise<Administrator | null>;
  }

  // Dental clinic (shared or isolated - context handles both)
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    }) as Promise<Administrator | null>;
  }

  // Application database - clinic/practice (shared or isolated - context handles both)
  const { db } = await getTenantContext(tenantId);
  return db.user.findUnique({
    where: { id: userId, tenantId },
  }) as Promise<Administrator | null>;
}

/**
 * Update user in appropriate database
 */
export async function updateUserInDatabase(
  tenantId: string,
  userId: string,
  data: UpdateUserData,
): Promise<Administrator> {
  const target = await determineTargetDatabase(tenantId);

  // Hospital (shared or isolated - context handles both)
  if (target.organizationType === "hospital") {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.user.update({
      where: { id: userId },
      data,
    }) as unknown as Promise<Administrator>;
  }

  // Diagnostic center (shared or isolated - context handles both)
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    }) as Promise<Administrator>;
  }

  // Dental clinic (shared or isolated - context handles both)
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    }) as Promise<Administrator>;
  }

  // Application database - clinic/practice (shared or isolated - context handles both)
  const { db } = await getTenantContext(tenantId);
  return db.user.update({
    where: { id: userId, tenantId },
    data,
  }) as Promise<Administrator>;
}

/**
 * Delete user from appropriate database
 */
export async function deleteUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<void> {
  const target = await determineTargetDatabase(tenantId);

  // Hospital
  if (target.organizationType === "hospital") {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.user.delete({
      where: { id: userId },
    });
    return;
  }

  // Diagnostic center
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    await db.user.delete({
      where: { id: userId, tenantId },
    });
    return;
  }

  // Dental clinic
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    await db.user.delete({
      where: { id: userId, tenantId },
    });
    return;
  }

  // Application database
  const { db } = await getTenantContext(tenantId);
  await db.user.delete({
    where: { id: userId, tenantId },
  });
}

/**
 * List users from appropriate database
 */
export async function listUsersFromDatabase(
  tenantId: string,
  filters?: UserFilters,
): Promise<Administrator[]> {
  const target = await determineTargetDatabase(tenantId);

  const where: any = { tenantId };
  if (filters?.role) {
    where.role = filters.role;
  }
  if (filters?.isActive !== undefined) {
    where.isActive = filters.isActive;
  }

  // Hospital
  if (target.organizationType === "hospital") {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.user.findMany({ where }) as unknown as Promise<Administrator[]>;
  }

  // Diagnostic center
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.findMany({ where }) as Promise<Administrator[]>;
  }

  // Dental clinic
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.findMany({ where }) as Promise<Administrator[]>;
  }

  // Application database
  const { db } = await getTenantContext(tenantId);
  return db.user.findMany({ where }) as Promise<Administrator[]>;
}

/**
 * Determine portal based on tenant type
 */
export async function determinePortal(
  tenantId: string,
): Promise<"tenant" | "diagnostic" | "dental" | "hospital"> {
  const target = await determineTargetDatabase(tenantId);

  if (target.organizationType === "hospital") {
    return "hospital";
  }

  if (target.organizationType === "diagnostic_center") {
    return "diagnostic";
  }

  if (target.isDental) {
    return "dental";
  }

  return "tenant";
}

/**
 * Validate password strength
 *
 * Requirements:
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export function validatePasswordStrength(password: string): ValidationResult {
  // Check if password is provided
  if (!password || typeof password !== "string") {
    return {
      isValid: false,
      errors: ["Password is required"],
    };
  }

  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validate phone format (basic validation)
 */
export function validatePhone(phone: string): boolean {
  return /^\+?[1-9]\d{1,14}$/.test(phone);
}
