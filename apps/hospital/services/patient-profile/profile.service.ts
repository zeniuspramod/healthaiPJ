/**
 * Patient Profile Service
 * Location: apps/hospital/services/patient-profile/profile.service.ts
 *
 * Business logic for 360-degree patient profile aggregation.
 * Orchestrates PatientProfileRepository and SocialHistoryService
 * to build a unified patient summary. Integrates audit logging.
 *
 * @module ProfileService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import { SocialHistoryRepository } from "@/services/social-history/social-history.repository";
import { AuditLogger, AuditResource } from "@/lib/security";
import { PatientProfileRepository } from "./profile.repository";
import {
  computeRiskFactors,
  buildSnapshotData,
} from "@/services/social-history/social-history.helpers";
import type {
  VitalReading,
  VitalsHistoryResponse,
  InsurancePolicySummary,
  DiagnosisSummary,
  PrescriptionSummary,
  ProfileSummary,
} from "./profile.contract";

// =============================================================================
// ERROR (lightweight — no separate file for read-only domain)
// =============================================================================

/** Patient not found error for profile context */
class ProfileError extends Error {
  public readonly code = "HOSP_PROFILE_NF_PATIENT_NOT_FOUND";
  public readonly statusCode = 404;

  constructor() {
    super("Patient not found");
    this.name = "ProfileError";
  }

  /** Converts to standard API error response */
  toResponse(): { success: false; error: Record<string, unknown> } {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

/**
 * Type guard for ProfileError
 *
 * @param error - Unknown error to check
 * @returns True if the error is a ProfileError
 */
export function isProfileError(error: unknown): error is ProfileError {
  return error instanceof ProfileError;
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Patient Profile Service — 360-degree patient profile aggregation
 *
 * Provides read-only methods for vitals, insurance, diagnoses,
 * prescriptions, and a unified profile summary. All methods
 * validate patient existence and log PHI access.
 *
 * @class PatientProfileService
 */
export class PatientProfileService {
  /**
   * Retrieves the latest vital signs for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose vitals to retrieve
   * @returns Latest vital reading or null
   * @throws {ProfileError} If patient not found
   */
  static async getLatestVitals(
    tenantId: string,
    patientId: string,
  ): Promise<VitalReading | null> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.logAccess(tenantId, patientId, "latest_vitals");

    return PatientProfileRepository.getLatestVitals(tenantId, patientId);
  }

  /**
   * Retrieves vitals history for trend analysis
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose vitals history to retrieve
   * @param limit - Maximum records to return (default: 50)
   * @returns Vitals history with total count
   * @throws {ProfileError} If patient not found
   */
  static async getVitalsHistory(
    tenantId: string,
    patientId: string,
    limit?: number,
  ): Promise<VitalsHistoryResponse> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.logAccess(tenantId, patientId, "vitals_history");

    const data = await PatientProfileRepository.getVitalsHistory(
      tenantId,
      patientId,
      limit,
    );

    return { data, total: data.length };
  }

  /**
   * Retrieves all insurance policies with expiry warnings
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose policies to retrieve
   * @returns Insurance policies with expiry computation
   * @throws {ProfileError} If patient not found
   */
  static async getInsurancePolicies(
    tenantId: string,
    patientId: string,
  ): Promise<InsurancePolicySummary[]> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.logAccess(tenantId, patientId, "insurance_policies");

    return PatientProfileRepository.getInsurancePolicies(tenantId, patientId);
  }

  /**
   * Retrieves recent diagnoses for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose diagnoses to retrieve
   * @returns Recent diagnoses
   * @throws {ProfileError} If patient not found
   */
  static async getRecentDiagnoses(
    tenantId: string,
    patientId: string,
  ): Promise<DiagnosisSummary[]> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.logAccess(tenantId, patientId, "recent_diagnoses");

    return PatientProfileRepository.getRecentDiagnoses(tenantId, patientId);
  }

  /**
   * Retrieves recent prescriptions for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose prescriptions to retrieve
   * @returns Recent prescriptions
   * @throws {ProfileError} If patient not found
   */
  static async getRecentPrescriptions(
    tenantId: string,
    patientId: string,
  ): Promise<PrescriptionSummary[]> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.logAccess(tenantId, patientId, "recent_prescriptions");

    return PatientProfileRepository.getRecentPrescriptions(tenantId, patientId);
  }

  /**
   * Retrieves the full 360-degree profile summary
   *
   * Aggregates latest vitals, insurance, diagnoses, prescriptions,
   * and social history risk factors into a single response.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose profile to aggregate
   * @returns Complete profile summary
   * @throws {ProfileError} If patient not found
   *
   * @example
   * ```typescript
   * const summary = await PatientProfileService.getProfileSummary('t1', 'p1')
   * ```
   */
  static async getProfileSummary(
    tenantId: string,
    patientId: string,
  ): Promise<ProfileSummary> {
    await this.ensurePatientExists(tenantId, patientId);

    const [vitals, policies, diagnoses, prescriptions, riskFactors] =
      await Promise.all([
        PatientProfileRepository.getLatestVitals(tenantId, patientId),
        PatientProfileRepository.getInsurancePolicies(tenantId, patientId),
        PatientProfileRepository.getRecentDiagnoses(tenantId, patientId),
        PatientProfileRepository.getRecentPrescriptions(tenantId, patientId),
        this.getSocialHistoryRiskFactors(tenantId, patientId),
      ]);

    await this.logAccess(tenantId, patientId, "profile_summary");

    return {
      latestVitals: vitals,
      insurancePolicies: policies,
      recentDiagnoses: diagnoses,
      recentPrescriptions: prescriptions,
      socialHistoryRiskFactors: riskFactors,
    };
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Ensures the patient exists within the tenant
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to verify
   * @throws {ProfileError} If patient not found
   */
  private static async ensurePatientExists(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw new ProfileError();
  }

  /**
   * Computes social history risk factors for the profile summary
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient whose risk factors to compute
   * @returns Array of risk factor labels
   */
  private static async getSocialHistoryRiskFactors(
    tenantId: string,
    patientId: string,
  ): Promise<string[]> {
    const history = await SocialHistoryRepository.findByPatientId(
      tenantId,
      patientId,
    );
    if (!history) return [];

    const snapshot = buildSnapshotData(history);
    return computeRiskFactors(snapshot);
  }

  /**
   * Logs PHI access for audit compliance
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient whose data was accessed
   * @param section - Profile section accessed
   */
  private static async logAccess(
    tenantId: string,
    patientId: string,
    section: string,
  ): Promise<void> {
    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      fieldsAccessed: [section],
      description: `Patient profile section viewed: ${section}`,
    });
  }
}
