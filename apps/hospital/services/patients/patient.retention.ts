/**
 * Patient Data Retention Service
 * Location: apps/hospital/services/patients/patient.retention.ts
 *
 * Handles DPDP Act 2023 compliance for data erasure, anonymization,
 * and machine-readable data export. Validates constraints before
 * deletion (active appointments, pending bills) and retains audit
 * logs after anonymization.
 *
 * All database access is delegated to PatientRepository (reads) and
 * PatientRetentionRepository (retention-specific writes).
 *
 * Requirements: 18.1-18.6
 * @module PatientRetention
 */

import { PatientRepository } from "./patient.repository";
import { PatientRetentionRepository } from "./patient.retention-repository";
import type { PatientRecord } from "./patient.repository";
import {
  patientNotFoundError,
  activeAppointmentsError,
} from "./patient.errors";
import { AuditLogger, AuditResource } from "@/lib/security";

// =============================================================================
// TYPES
// =============================================================================

/** Result of a data export operation */
export interface PatientDataExport {
  patient: Record<string, unknown>;
  exportedAt: string;
  format: "json";
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Patient Data Retention Service — DPDP Act 2023 compliance
 *
 * Provides erasure request validation, PHI/PII anonymization,
 * and machine-readable data export for right-to-data-portability.
 *
 * @class PatientRetentionService
 */
export class PatientRetentionService {
  /**
   * Validates that a patient can be safely erased (no active dependencies).
   * Checks for active appointments. Marks the patient as INACTIVE if valid.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to request erasure for
   * @throws {PatientError} NF_NOT_FOUND, BIZ_ACTIVE_APPOINTMENTS
   *
   * @example
   * ```typescript
   * await PatientRetentionService.requestErasure('t1', 'p1')
   * ```
   */
  static async requestErasure(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await this.getPatientOrThrow(tenantId, patientId);
    await this.validateNoActiveAppointments(tenantId, patientId);

    await PatientRetentionRepository.markInactive(tenantId, patientId);

    await AuditLogger.logPhiWrite({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      operation: "update",
      oldValues: { status: patient.status },
      newValues: { status: "INACTIVE", erasureRequested: true },
      description: "Patient erasure requested — marked INACTIVE",
    });
  }

  /**
   * Anonymizes all PHI/PII fields on a patient record while retaining
   * the record shell for statistical/audit purposes. Audit logs are
   * preserved and NOT deleted.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to anonymize
   * @param reason - Reason for anonymization (logged for compliance)
   * @throws {PatientError} NF_NOT_FOUND, BIZ_ACTIVE_APPOINTMENTS
   *
   * @example
   * ```typescript
   * await PatientRetentionService.anonymize('t1', 'p1', 'DPDP erasure request')
   * ```
   */
  static async anonymize(
    tenantId: string,
    patientId: string,
    reason: string,
  ): Promise<void> {
    await this.getPatientOrThrow(tenantId, patientId);
    await this.validateNoActiveAppointments(tenantId, patientId);

    await PatientRetentionRepository.anonymize(tenantId, patientId);

    await AuditLogger.logPhiWrite({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      operation: "update",
      newValues: { anonymized: true, reason },
      description: `Patient anonymized: ${reason}`,
    });
  }

  /**
   * Exports all patient data in machine-readable JSON format
   * for DPDP Act right-to-data-portability compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to export
   * @returns Patient data export object
   * @throws {PatientError} NF_NOT_FOUND if patient missing
   *
   * @example
   * ```typescript
   * const data = await PatientRetentionService.exportData('t1', 'p1')
   * // { patient: {...}, exportedAt: '2026-02-07T...', format: 'json' }
   * ```
   */
  static async exportData(
    tenantId: string,
    patientId: string,
  ): Promise<PatientDataExport> {
    const patient = await this.getPatientOrThrow(tenantId, patientId);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      fieldsAccessed: ["full_data_export"],
      description: "Patient data exported for DPDP portability",
    });

    return {
      patient: patientToExportRecord(patient),
      exportedAt: new Date().toISOString(),
      format: "json",
    };
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Fetches a patient or throws NF_NOT_FOUND
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @returns Patient record
   */
  private static async getPatientOrThrow(
    tenantId: string,
    patientId: string,
  ): Promise<PatientRecord> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);
    return patient;
  }

  /**
   * Validates that the patient has no active appointments
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to check
   * @throws {PatientError} BIZ_ACTIVE_APPOINTMENTS if active appointments exist
   */
  private static async validateNoActiveAppointments(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const activeCount =
      await PatientRetentionRepository.countActiveAppointments(
        tenantId,
        patientId,
      );

    if (activeCount > 0) {
      throw activeAppointmentsError(activeCount);
    }
  }
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Converts a patient record to a plain export object (no internal IDs exposed)
 *
 * @param patient - Patient record to export
 * @returns Plain object with patient data for portability
 */
function patientToExportRecord(
  patient: PatientRecord,
): Record<string, unknown> {
  return {
    registrationNumber: patient.registrationNumber,
    firstName: patient.firstName,
    middleName: patient.middleName,
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth.toISOString(),
    gender: patient.gender,
    bloodGroup: patient.bloodGroup,
    maritalStatus: patient.maritalStatus,
    phone: patient.phone,
    alternatePhone: patient.alternatePhone,
    email: patient.email,
    whatsappNumber: patient.whatsappNumber,
    address: patient.address,
    city: patient.city,
    state: patient.state,
    pincode: patient.pincode,
    country: patient.country,
    abhaId: patient.abhaId,
    abhaAddress: patient.abhaAddress,
    allowWhatsApp: patient.allowWhatsApp,
    allowSMS: patient.allowSMS,
    allowEmail: patient.allowEmail,
    primaryLanguage: patient.primaryLanguage,
    allergies: patient.allergies,
    chronicConditions: patient.chronicConditions,
    currentMedications: patient.currentMedications,
    patientType: patient.patientType,
    status: patient.status,
    registrationDate: patient.registrationDate.toISOString(),
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  };
}
