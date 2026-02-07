/**
 * Patient Retention Repository
 * Location: apps/hospital/services/patients/patient.retention-repository.ts
 *
 * Data access layer for DPDP Act 2023 compliance operations:
 * erasure marking, PHI/PII anonymization, and active dependency checks.
 *
 * Separated from PatientRepository because retention operations require
 * writing to fields outside the standard update contract (e.g. status,
 * clearing encrypted fields). This keeps the main repository's type
 * contract clean while giving retention operations proper typed access.
 *
 * @module PatientRetentionRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type { HospitalTypes } from "@healthai/database";
import { databaseError } from "./patient.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Appointment statuses that block erasure */
const ACTIVE_APPOINTMENT_STATUSES: HospitalTypes.AppointmentStatus[] = [
  "SCHEDULED",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_PROGRESS",
];

/** Anonymized placeholder for text fields */
const ANON_TEXT = "[ANONYMIZED]";

/** Anonymized placeholder for date fields */
const ANON_DATE = new Date("1900-01-01");

/** Anonymized placeholder for phone fields */
const ANON_PHONE = "0000000000";

/** Anonymized placeholder for pincode fields */
const ANON_PINCODE = "000000";

/** Patient status after anonymization */
const STATUS_ANONYMIZED: HospitalTypes.RecordStatus = "ANONYMIZED";

/** Patient status after erasure request */
const STATUS_INACTIVE: HospitalTypes.RecordStatus = "INACTIVE";

// =============================================================================
// TYPES
// =============================================================================

/** Anonymized data shape for Prisma patient update */
interface AnonymizedPatientData {
  firstName: string;
  middleName: null;
  lastName: string;
  dateOfBirth: Date;
  phone: string;
  alternatePhone: null;
  email: null;
  whatsappNumber: null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  aadhaarEncrypted: null;
  aadhaarIndex: null;
  aadhaarMasked: null;
  abhaId: null;
  abhaAddress: null;
  allergies: null;
  chronicConditions: null;
  currentMedications: null;
  photoUrl: null;
  status: HospitalTypes.RecordStatus;
  updatedAt: Date;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Patient Retention Repository — Data access for DPDP compliance operations
 *
 * Handles erasure marking, anonymization, and active dependency checks.
 * All queries enforce tenant isolation via tenantId.
 *
 * @class PatientRetentionRepository
 */
export class PatientRetentionRepository {
  /**
   * Counts active appointments that block patient erasure
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to check
   * @returns Number of active appointments (SCHEDULED, CONFIRMED, CHECKED_IN, IN_PROGRESS)
   * @throws {PatientError} SYS_DATABASE_ERROR if query fails
   *
   * @example
   * ```typescript
   * const count = await PatientRetentionRepository.countActiveAppointments('t1', 'p1')
   * if (count > 0) throw activeAppointmentsError(count)
   * ```
   */
  static async countActiveAppointments(
    tenantId: string,
    patientId: string,
  ): Promise<number> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.appointment.count({
        where: {
          tenantId,
          patientId,
          status: { in: ACTIVE_APPOINTMENT_STATUSES },
        },
      });
    } catch (error) {
      throw databaseError("countActiveAppointments");
    }
  }

  /**
   * Marks a patient as INACTIVE for pending erasure
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to mark
   * @throws {PatientError} SYS_DATABASE_ERROR if update fails
   *
   * @example
   * ```typescript
   * await PatientRetentionRepository.markInactive('t1', 'p1')
   * ```
   */
  static async markInactive(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      await db.patient.update({
        where: { id: patientId, tenantId },
        data: { status: STATUS_INACTIVE, updatedAt: new Date() },
      });
    } catch (error) {
      throw databaseError("markInactive");
    }
  }

  /**
   * Replaces all PHI/PII fields with anonymized placeholders.
   * Retains the record shell (id, tenantId, gender, patientType)
   * for statistical and audit purposes.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to anonymize
   * @throws {PatientError} SYS_DATABASE_ERROR if update fails
   *
   * @example
   * ```typescript
   * await PatientRetentionRepository.anonymize('t1', 'p1')
   * ```
   */
  static async anonymize(tenantId: string, patientId: string): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      await db.patient.update({
        where: { id: patientId, tenantId },
        data: buildAnonymizedData(),
      });
    } catch (error) {
      throw databaseError("anonymize");
    }
  }
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Builds the anonymized data payload replacing all PHI/PII fields
 *
 * @returns Typed anonymized data object for Prisma patient update
 */
function buildAnonymizedData(): AnonymizedPatientData {
  return {
    firstName: ANON_TEXT,
    middleName: null,
    lastName: ANON_TEXT,
    dateOfBirth: ANON_DATE,
    phone: ANON_PHONE,
    alternatePhone: null,
    email: null,
    whatsappNumber: null,
    address: ANON_TEXT,
    city: ANON_TEXT,
    state: ANON_TEXT,
    pincode: ANON_PINCODE,
    aadhaarEncrypted: null,
    aadhaarIndex: null,
    aadhaarMasked: null,
    abhaId: null,
    abhaAddress: null,
    allergies: null,
    chronicConditions: null,
    currentMedications: null,
    photoUrl: null,
    status: STATUS_ANONYMIZED,
    updatedAt: new Date(),
  };
}
