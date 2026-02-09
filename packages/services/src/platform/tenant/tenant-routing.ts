/**
 * Tenant Routing Service
 *
 * Responsibility: Centralized schema routing decisions based on tenant type
 *
 * Business Rules:
 * - Hospital type → Hospital Schema
 * - Diagnostic Center type → Diagnostic Schema
 * - Clinic type with Dental specialty → Dental Schema
 * - Clinic type with other specialties → Application Schema (legacy fallback)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import type { SchemaType } from "./tenant-types";

/**
 * Check if a tenant is a hospital
 *
 * @param tenantId - Tenant identifier
 * @returns True if tenant type is "hospital"
 */
export async function isHospital(tenantId: string): Promise<boolean> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: { type: true },
  });
  return tenant?.type === "hospital";
}

/**
 * Check if a tenant is a diagnostic center
 *
 * @param tenantId - Tenant identifier
 * @returns True if tenant type is "diagnostic_center"
 */
export async function isDiagnosticCenter(tenantId: string): Promise<boolean> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: { type: true },
  });
  return tenant?.type === "diagnostic_center";
}

/**
 * Check if a tenant is a dental clinic
 *
 * @param tenantId - Tenant identifier
 * @returns True if tenant is a clinic with Dental specialty
 */
export async function isDentalClinic(tenantId: string): Promise<boolean> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    include: {
      specialties: {
        include: {
          specialty: true,
        },
      },
    },
  });

  if (!tenant || tenant.type !== "clinic") {
    return false;
  }

  return tenant.specialties.some((ts) => ts.specialty.name === "Dental");
}

/**
 * Determine the schema type for a tenant
 *
 * Priority order:
 * 1. Hospital → hospital schema
 * 2. Diagnostic Center → diagnostic schema
 * 3. Clinic with Dental specialty → dental schema
 * 4. Other clinics → application schema (legacy fallback)
 *
 * @param tenantId - Tenant identifier
 * @returns SchemaType indicating which database schema to use
 * @throws Error if tenant not found
 */
export async function getSchemaType(tenantId: string): Promise<SchemaType> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    include: {
      specialties: {
        include: {
          specialty: true,
        },
      },
    },
  });

  if (!tenant) {
    throw new Error(`[TenantRouting] Tenant ${tenantId} not found`);
  }

  // Priority 1: Hospital
  if (tenant.type === "hospital") {
    return "hospital";
  }

  // Priority 2: Diagnostic Center
  if (tenant.type === "diagnostic_center") {
    return "diagnostic";
  }

  // Priority 3: Clinic with specialty routing
  if (tenant.type === "clinic") {
    const isDental = tenant.specialties.some(
      (ts) => ts.specialty.name === "Dental"
    );
    if (isDental) {
      return "dental";
    }
    // Future: Add other specialty schemas here
    // if (isOrtho) return 'ortho';
  }

  // Legacy fallback for non-dental clinics
  console.warn(
    `[TenantRouting] Using legacy application schema for tenant ${tenantId}. ` +
      `Consider migrating to a specialty-specific schema.`
  );
  return "application";
}

/**
 * Get schema type from tenant record (without additional DB query)
 * Use this when you already have the tenant data loaded
 *
 * @param tenant - Tenant record with specialties included
 * @returns SchemaType indicating which database schema to use
 */
export function getSchemaTypeFromTenant(tenant: {
  type: string;
  specialties?: Array<{ specialty: { name: string } }>;
}): SchemaType {
  // Priority 1: Hospital
  if (tenant.type === "hospital") {
    return "hospital";
  }

  // Priority 2: Diagnostic Center
  if (tenant.type === "diagnostic_center") {
    return "diagnostic";
  }

  // Priority 3: Clinic with specialty routing
  if (tenant.type === "clinic" && tenant.specialties) {
    const isDental = tenant.specialties.some(
      (ts) => ts.specialty.name === "Dental"
    );
    if (isDental) {
      return "dental";
    }
  }

  // Legacy fallback
  return "application";
}
