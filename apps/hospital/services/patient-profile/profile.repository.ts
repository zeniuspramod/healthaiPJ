/**
 * Patient Profile Repository (Read-Only Aggregation)
 * Location: apps/hospital/services/patient-profile/profile.repository.ts
 *
 * Data access layer for 360-degree patient profile aggregation.
 * Queries across Vital, InsurancePolicy, Diagnosis, and Prescription
 * models. Read-only — no mutations. Tenant isolation enforced.
 *
 * @module ProfileRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  VitalReading,
  InsurancePolicySummary,
  DiagnosisSummary,
  PrescriptionSummary,
} from "./profile.contract";
import {
  DEFAULT_RECENT_LIMIT,
  DEFAULT_VITALS_HISTORY_LIMIT,
  EXPIRY_WARNING_DAYS,
} from "./profile.contract";

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Patient Profile Repository — Read-only aggregation across clinical models
 *
 * Provides focused query methods for vitals, insurance, diagnoses,
 * and prescriptions. Each method returns mapped contract types.
 *
 * @class PatientProfileRepository
 */
export class PatientProfileRepository {
  /**
   * Retrieves the latest vital signs for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose vitals to retrieve
   * @returns Latest vital reading or null if none recorded
   *
   * @example
   * ```typescript
   * const vitals = await PatientProfileRepository.getLatestVitals('t1', 'p1')
   * ```
   */
  static async getLatestVitals(
    tenantId: string,
    patientId: string,
  ): Promise<VitalReading | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const record = await db.vital.findFirst({
      where: { tenantId, patientId },
      orderBy: { measuredAt: "desc" },
    });

    if (!record) return null;
    return mapVitalToReading(record);
  }

  /**
   * Retrieves vitals history for trend analysis
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose vitals history to retrieve
   * @param limit - Maximum records to return
   * @returns Array of vital readings ordered by date descending
   *
   * @example
   * ```typescript
   * const history = await PatientProfileRepository.getVitalsHistory('t1', 'p1', 20)
   * ```
   */
  static async getVitalsHistory(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_VITALS_HISTORY_LIMIT,
  ): Promise<VitalReading[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const records = await db.vital.findMany({
      where: { tenantId, patientId },
      orderBy: { measuredAt: "desc" },
      take: limit,
    });

    return records.map(mapVitalToReading);
  }

  /**
   * Retrieves all insurance policies for a patient with expiry warnings
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose policies to retrieve
   * @returns Policies ordered by active first, then by end date
   *
   * @example
   * ```typescript
   * const policies = await PatientProfileRepository.getInsurancePolicies('t1', 'p1')
   * ```
   */
  static async getInsurancePolicies(
    tenantId: string,
    patientId: string,
  ): Promise<InsurancePolicySummary[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const records = await db.insurancePolicy.findMany({
      where: { tenantId, patientId },
      orderBy: [{ isActive: "desc" }, { policyEndDate: "asc" }],
    });

    return records.map(mapPolicyToSummary);
  }

  /**
   * Retrieves recent diagnoses for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose diagnoses to retrieve
   * @param limit - Maximum records to return
   * @returns Recent diagnoses ordered by date descending
   *
   * @example
   * ```typescript
   * const diagnoses = await PatientProfileRepository.getRecentDiagnoses('t1', 'p1')
   * ```
   */
  static async getRecentDiagnoses(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_RECENT_LIMIT,
  ): Promise<DiagnosisSummary[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const records = await db.diagnosis.findMany({
      where: { tenantId, patientId },
      orderBy: { diagnosedAt: "desc" },
      take: limit,
    });

    return records.map(mapDiagnosisToSummary);
  }

  /**
   * Retrieves recent prescriptions for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose prescriptions to retrieve
   * @param limit - Maximum records to return
   * @returns Recent prescriptions ordered by date descending
   *
   * @example
   * ```typescript
   * const rxs = await PatientProfileRepository.getRecentPrescriptions('t1', 'p1')
   * ```
   */
  static async getRecentPrescriptions(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_RECENT_LIMIT,
  ): Promise<PrescriptionSummary[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const records = await db.prescription.findMany({
      where: { tenantId, patientId },
      orderBy: { prescriptionDate: "desc" },
      take: limit,
    });

    return records.map(mapPrescriptionToSummary);
  }
}

// =============================================================================
// MAPPERS
// =============================================================================

/** Maps a raw Vital record to a VitalReading */
function mapVitalToReading(record: Record<string, unknown>): VitalReading {
  return {
    id: String(record.id),
    measuredAt: record.measuredAt as Date,
    temperature: (record.temperature as number) ?? null,
    bloodPressureSystolic: (record.bloodPressureSystolic as number) ?? null,
    bloodPressureDiastolic: (record.bloodPressureDiastolic as number) ?? null,
    heartRate: (record.heartRate as number) ?? null,
    oxygenSaturation: (record.oxygenSaturation as number) ?? null,
    weight: (record.weight as number) ?? null,
    height: (record.height as number) ?? null,
    bmi: (record.bmi as number) ?? null,
    isAbnormal: Boolean(record.isAbnormal),
    alerts: (record.alertFlags as string[]) ?? [],
  };
}

/** Maps a raw InsurancePolicy record to an InsurancePolicySummary */
function mapPolicyToSummary(
  record: Record<string, unknown>,
): InsurancePolicySummary {
  const endDate = record.policyEndDate as Date;
  const now = new Date();
  const msPerDay = 86_400_000;
  const daysUntilExpiry = Math.ceil(
    (endDate.getTime() - now.getTime()) / msPerDay,
  );

  return {
    id: String(record.id),
    policyNumber: String(record.policyNumber),
    policyName: String(record.policyName),
    insuranceCompany: String(record.insuranceCompany),
    policyType: String(record.policyType),
    sumInsured: Number(record.sumInsured),
    sumAvailable: Number(record.sumAvailable),
    policyStartDate: record.policyStartDate as Date,
    policyEndDate: endDate,
    isActive: Boolean(record.isActive),
    isExpiringSoon:
      daysUntilExpiry > 0 && daysUntilExpiry <= EXPIRY_WARNING_DAYS,
    daysUntilExpiry: daysUntilExpiry > 0 ? daysUntilExpiry : null,
  };
}

/** Maps a raw Diagnosis record to a DiagnosisSummary */
function mapDiagnosisToSummary(
  record: Record<string, unknown>,
): DiagnosisSummary {
  return {
    id: String(record.id),
    diagnosisName: String(record.diagnosisName),
    icd10Code: String(record.icd10Code),
    diagnosisType: String(record.diagnosisType),
    status: String(record.status),
    diagnosedAt: record.diagnosedAt as Date,
  };
}

/** Maps a raw Prescription record to a PrescriptionSummary */
function mapPrescriptionToSummary(
  record: Record<string, unknown>,
): PrescriptionSummary {
  return {
    id: String(record.id),
    medicationName: String(record.medicationName),
    dosage: String(record.dosage),
    frequency: String(record.frequency),
    duration: String(record.duration),
    status: String(record.status),
    prescriptionDate: record.prescriptionDate as Date,
    providerName: String(record.providerName),
  };
}
