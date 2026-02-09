/**
 * Patient Audit Helpers
 * Location: apps/hospital/services/patients/patient.audit.ts
 *
 * Audit logging and change detection utilities for patient operations.
 * Extracted from PatientService to keep files under 300 lines.
 *
 * @module PatientAudit
 */

import type { PatientRecord, UpdatePatientData } from "./patient.repository";
import type { UpdatePatientRequest } from "./patient.contract";
import { AuditLogger, AuditResource, encryptAadhaar } from "@/lib/security";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Fields tracked for audit logging on patient updates (no PII in field names) */
const AUDITABLE_FIELDS = [
  "firstName",
  "middleName",
  "lastName",
  "dateOfBirth",
  "gender",
  "bloodGroup",
  "maritalStatus",
  "phone",
  "alternatePhone",
  "email",
  "whatsappNumber",
  "address",
  "city",
  "state",
  "pincode",
  "country",
  "allowWhatsApp",
  "allowSMS",
  "allowEmail",
  "primaryLanguage",
  "allergies",
  "chronicConditions",
  "currentMedications",
  "patientType",
  "status",
  "aadhaarMasked",
] as const;

// =============================================================================
// CHANGE DETECTION
// =============================================================================

/**
 * Detects which fields changed between old and new patient records
 *
 * @param oldRecord - Patient record before update
 * @param newRecord - Patient record after update
 * @returns Object with old and new values for changed fields only
 *
 * @example
 * ```typescript
 * const changes = detectChangedFields(oldPatient, newPatient)
 * // { old: { phone: '9876543210' }, new: { phone: '9876543211' } }
 * ```
 */
export function detectChangedFields(
  oldRecord: PatientRecord,
  newRecord: PatientRecord,
): { old: Record<string, unknown>; new: Record<string, unknown> } {
  const oldValues: Record<string, unknown> = {};
  const newValues: Record<string, unknown> = {};

  for (const key of AUDITABLE_FIELDS) {
    const oldVal = (oldRecord as unknown as Record<string, unknown>)[key];
    const newVal = (newRecord as unknown as Record<string, unknown>)[key];

    if (oldVal !== newVal) {
      oldValues[key] = oldVal;
      newValues[key] = newVal;
    }
  }

  return { old: oldValues, new: newValues };
}

// =============================================================================
// UPDATE DATA BUILDER
// =============================================================================

/**
 * Builds repository-compatible update data, handling Aadhaar re-encryption
 *
 * @param tenantId - Tenant identifier for encryption
 * @param data - Validated update request
 * @returns Data ready for repository update call
 *
 * @example
 * ```typescript
 * const updateData = buildUpdateData('tenant-1', { phone: '9876543211' })
 * ```
 */
export function buildUpdateData(
  tenantId: string,
  data: UpdatePatientRequest,
): UpdatePatientData {
  const { aadhaarNumber, ...rest } = data;

  if (!aadhaarNumber) return rest;

  const encrypted = encryptAadhaar(aadhaarNumber, tenantId);
  return {
    ...rest,
    aadhaarEncrypted: encrypted.encrypted,
    aadhaarIndex: encrypted.blindIndex,
    aadhaarMasked: encrypted.maskedDisplay,
  };
}

// =============================================================================
// AUDIT LOGGING
// =============================================================================

/**
 * Logs patient creation for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patient - Created patient record
 */
export async function logPatientCreate(
  tenantId: string,
  patient: PatientRecord,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patient.id,
    operation: "create",
    newValues: {
      registrationNumber: patient.registrationNumber,
      firstName: patient.firstName,
      lastName: patient.lastName,
      phone: patient.phone,
    },
    description: `Patient created: ${patient.registrationNumber}`,
  });
}

/**
 * Logs patient update with old/new values for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient ID being updated
 * @param oldRecord - Patient record before update
 * @param newRecord - Patient record after update
 */
export async function logPatientUpdate(
  tenantId: string,
  patientId: string,
  oldRecord: PatientRecord,
  newRecord: PatientRecord,
): Promise<void> {
  const changedFields = detectChangedFields(oldRecord, newRecord);

  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "update",
    oldValues: changedFields.old,
    newValues: changedFields.new,
    description: `Patient updated: ${newRecord.registrationNumber}`,
  });
}

/**
 * Logs patient soft deletion for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient ID being deleted
 * @param patient - Patient record before deletion
 */
export async function logPatientSoftDelete(
  tenantId: string,
  patientId: string,
  patient: PatientRecord,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "delete",
    oldValues: { status: patient.status },
    newValues: { status: "INACTIVE" },
    description: `Patient soft-deleted: ${patient.registrationNumber}`,
  });
}

/**
 * Logs WhatsApp consent change for DPDP Act compliance.
 * Records old and new consent values including timestamp
 * and WhatsApp number changes (Requirement 6.4, 6.6).
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient ID whose consent changed
 * @param oldRecord - Patient record before consent update
 * @param newRecord - Patient record after consent update
 *
 * @example
 * ```typescript
 * await logWhatsAppConsentChange('t1', 'p1', oldPatient, updatedPatient)
 * ```
 */
export async function logWhatsAppConsentChange(
  tenantId: string,
  patientId: string,
  oldRecord: PatientRecord,
  newRecord: PatientRecord,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "update",
    oldValues: {
      allowWhatsApp: oldRecord.allowWhatsApp,
      whatsappNumber: oldRecord.whatsappNumber,
    },
    newValues: {
      allowWhatsApp: newRecord.allowWhatsApp,
      whatsappNumber: newRecord.whatsappNumber,
    },
    description: `WhatsApp consent updated for patient: ${newRecord.registrationNumber}`,
  });
}
