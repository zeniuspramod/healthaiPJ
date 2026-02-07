/**
 * Emergency Contact Helpers
 * Location: apps/hospital/services/emergency-contacts/emergency-contact.helpers.ts
 *
 * Shared response mapping and API error handling utilities for the
 * Emergency Contact domain. Extracted to keep service and route files
 * under size limits.
 *
 * @module EmergencyContactHelpers
 */

import { AuditLogger, AuditResource } from "@/lib/security";
import { isPatientError } from "@/services/patients";
import { isEmergencyContactError } from "./emergency-contact.errors";
import type { EmergencyContactRecord } from "./emergency-contact.repository";
import type { EmergencyContactResponse } from "./emergency-contact.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Error log prefix for emergency contact API routes */
export const EC_LOG_PREFIX = "Emergency Contacts API";

/** Base API endpoint path for emergency contacts */
export const EC_ENDPOINT_BASE = "/api/v1/patients";

// =============================================================================
// RESPONSE MAPPER
// =============================================================================

/**
 * Maps a database record to the API response shape
 *
 * @param record - Raw emergency contact database record
 * @returns Formatted emergency contact response
 *
 * @example
 * ```typescript
 * const response = toEmergencyContactResponse(dbRecord)
 * ```
 */
export function toEmergencyContactResponse(
  record: EmergencyContactRecord,
): EmergencyContactResponse {
  return {
    id: record.id,
    tenantId: record.tenantId,
    patientId: record.patientId,
    name: record.name,
    relationship: record.relationship,
    phone: record.phone,
    alternatePhone: record.alternatePhone,
    email: record.email,
    whatsappNumber: record.whatsappNumber,
    address: record.address,
    city: record.city,
    state: record.state,
    pincode: record.pincode,
    priority: record.priority,
    availableAlways: record.availableAlways,
    availableFrom: record.availableFrom,
    availableTo: record.availableTo,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

// =============================================================================
// API ERROR HANDLER
// =============================================================================

/**
 * Handles errors from both EmergencyContact and Patient domains.
 * Returns domain-specific error responses for known errors and a
 * generic 500 response for unexpected errors.
 *
 * @param error - Unknown error from try/catch
 * @returns Standardized error Response
 *
 * @example
 * ```typescript
 * catch (error) {
 *   return handleEmergencyContactError(error)
 * }
 * ```
 */
export function handleEmergencyContactError(error: unknown): Response {
  if (isEmergencyContactError(error)) {
    return Response.json(error.toResponse(), { status: error.statusCode });
  }
  if (isPatientError(error)) {
    return Response.json(error.toResponse(), { status: error.statusCode });
  }

  console.error(`${EC_LOG_PREFIX} Error:`, error);
  return Response.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
        timestamp: new Date().toISOString(),
      },
    },
    { status: 500 },
  );
}

// =============================================================================
// AUDIT LOGGING
// =============================================================================

/**
 * Logs a read access to emergency contacts for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose contacts were accessed
 *
 * @example
 * ```typescript
 * await logEmergencyContactRead('tenant-1', 'patient-1')
 * ```
 */
export async function logEmergencyContactRead(
  tenantId: string,
  patientId: string,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    fieldsAccessed: ["emergencyContacts"],
    description: `Emergency contacts viewed for patient: ${patientId}`,
  });
}

/**
 * Logs a write operation on emergency contacts for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose contacts were modified
 * @param contactId - Contact that was modified
 * @param operation - Type of write operation (create, update, delete)
 *
 * @example
 * ```typescript
 * await logEmergencyContactWrite('tenant-1', 'patient-1', 'contact-1', 'create')
 * ```
 */
export async function logEmergencyContactWrite(
  tenantId: string,
  patientId: string,
  contactId: string,
  operation: "create" | "update" | "delete",
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation,
    description: `Emergency contact ${operation}d: ${contactId} for patient: ${patientId}`,
  });
}
