/**
 * Social History Service
 * Location: apps/hospital/services/social-history/social-history.service.ts
 *
 * Business logic for patient social/lifestyle history management.
 * Manages the current snapshot (PatientSocialHistory) with historical
 * change tracking (SocialHistoryRecord). Snapshots the current state
 * before each update to build a longitudinal record. Computes risk
 * factors from current values for clinical decision support.
 *
 * @module SocialHistoryService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import { SocialHistoryRepository } from "./social-history.repository";
import type { HistorySnapshotData } from "./social-history.repository";
import type {
  UpsertSocialHistoryRequest,
  SocialHistoryResponse,
  SocialHistoryRecordResponse,
  SocialHistoryRecordListResponse,
} from "./social-history.contract";
import { patientNotFoundError } from "./social-history.errors";
import {
  computeRiskFactors,
  buildSnapshotData,
  toResponse,
  toHistoryResponse,
  logSocialHistoryRead,
  logSocialHistoryWrite,
} from "./social-history.helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default limit for historical records retrieval */
const DEFAULT_HISTORY_LIMIT = 50;

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Social History Service — Manages patient social/lifestyle history with
 * historical change tracking. Snapshots the current state before each update
 * to build a longitudinal record. Computes risk factors from current values.
 *
 * @class SocialHistoryService
 */
export class SocialHistoryService {
  // ---------------------------------------------------------------------------
  // PUBLIC METHODS
  // ---------------------------------------------------------------------------

  /**
   * Retrieves the current social history snapshot for a patient
   *
   * Returns null-safe response: if no social history exists, returns a
   * response with all fields set to null and an empty risk factors array.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose social history to retrieve
   * @returns Current social history snapshot with computed risk factors
   * @throws {SocialHistoryError} If patient not found
   *
   * @example
   * ```typescript
   * const history = await SocialHistoryService.getCurrent('t1', 'p1')
   * console.log(history.riskFactors) // ['Active smoker']
   * ```
   */
  static async getCurrent(
    tenantId: string,
    patientId: string,
  ): Promise<SocialHistoryResponse> {
    await this.ensurePatientExists(tenantId, patientId);

    const record = await SocialHistoryRepository.findByPatientId(
      tenantId,
      patientId,
    );
    await logSocialHistoryRead(tenantId, patientId);

    if (!record) {
      return this.buildEmptyResponse(patientId);
    }

    const snapshot = buildSnapshotData(record);
    const riskFactors = computeRiskFactors(snapshot);

    return toResponse(record, riskFactors);
  }

  /**
   * Upserts social history with history tracking
   *
   * If an existing snapshot exists, archives it as a historical record
   * before applying the update. Only provided fields are updated —
   * omitted fields retain their current values.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose social history to upsert
   * @param data - Validated social history data
   * @param userId - User performing the upsert (for audit trail)
   * @returns Updated social history snapshot with computed risk factors
   * @throws {SocialHistoryError} If patient not found or database error
   *
   * @example
   * ```typescript
   * const result = await SocialHistoryService.upsert('t1', 'p1', {
   *   smokingStatus: 'former', changeNote: 'Patient quit smoking',
   * }, 'user-1')
   * ```
   */
  static async upsert(
    tenantId: string,
    patientId: string,
    data: UpsertSocialHistoryRequest,
    userId: string,
  ): Promise<SocialHistoryResponse> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.archiveCurrentSnapshot(
      tenantId,
      patientId,
      userId,
      data.changeNote,
    );

    const { changeNote, ...upsertData } = data;
    const updated = await SocialHistoryRepository.upsert(
      tenantId,
      patientId,
      upsertData,
    );
    await logSocialHistoryWrite(tenantId, patientId, userId);

    const snapshot = buildSnapshotData(updated);
    const riskFactors = computeRiskFactors(snapshot);

    return toResponse(updated, riskFactors);
  }

  /**
   * Retrieves historical social history records for longitudinal view
   *
   * Returns records ordered by recordedAt descending (most recent first)
   * to support analysis of lifestyle changes over time.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose history records to retrieve
   * @param limit - Maximum number of records to return (default: 50)
   * @returns List of historical records with total count
   * @throws {SocialHistoryError} If patient not found
   *
   * @example
   * ```typescript
   * const history = await SocialHistoryService.getHistory('t1', 'p1', 10)
   * console.log(history.data.length) // up to 10 records
   * ```
   */
  static async getHistory(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_HISTORY_LIMIT,
  ): Promise<SocialHistoryRecordListResponse> {
    await this.ensurePatientExists(tenantId, patientId);

    const records = await SocialHistoryRepository.getHistoryRecords(
      tenantId,
      patientId,
      limit,
    );
    await logSocialHistoryRead(tenantId, patientId);

    return {
      data: records.map(toHistoryResponse),
      total: records.length,
    };
  }

  /**
   * Computes risk factors from a social history snapshot
   *
   * Evaluates lifestyle and social determinant fields against known
   * risk indicators and returns human-readable labels.
   *
   * @param snapshot - Social history field values to evaluate
   * @returns Array of risk factor labels
   *
   * @example
   * ```typescript
   * const risks = SocialHistoryService.computeRiskFactors({
   *   smokingStatus: 'current', alcoholUse: 'heavy',
   * })
   * // ['Active smoker', 'Heavy alcohol use']
   * ```
   */
  static computeRiskFactors(snapshot: HistorySnapshotData): string[] {
    return computeRiskFactors(snapshot);
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Ensures the patient exists within the tenant
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to verify
   * @throws {SocialHistoryError} If patient not found
   */
  private static async ensurePatientExists(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);
  }

  /**
   * Archives the current social history snapshot as a historical record
   *
   * If no current snapshot exists, this is a no-op (first-time creation).
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient whose snapshot to archive
   * @param userId - User triggering the archive
   * @param changeNote - Optional note explaining the change
   */
  private static async archiveCurrentSnapshot(
    tenantId: string,
    patientId: string,
    userId: string,
    changeNote?: string,
  ): Promise<void> {
    const existing = await SocialHistoryRepository.findByPatientId(
      tenantId,
      patientId,
    );
    if (!existing) return;

    const snapshot = buildSnapshotData(existing);
    await SocialHistoryRepository.createHistoryRecord(
      tenantId,
      patientId,
      snapshot,
      userId,
      changeNote,
    );
  }

  /**
   * Builds an empty social history response for patients with no recorded data
   *
   * Returns "Not recorded" semantics via null fields and empty risk factors,
   * per Requirement 30.5.
   *
   * @param patientId - Patient ID for the response
   * @returns Empty social history response with null fields
   */
  private static buildEmptyResponse(patientId: string): SocialHistoryResponse {
    return {
      id: "",
      patientId,
      smokingStatus: null,
      alcoholUse: null,
      tobaccoUse: null,
      substanceUse: null,
      dietType: null,
      exerciseFrequency: null,
      sleepDuration: null,
      occupation: null,
      educationLevel: null,
      housingStatus: null,
      financialStability: null,
      socialNotes: null,
      riskFactors: [],
      updatedAt: new Date(),
    };
  }
}
