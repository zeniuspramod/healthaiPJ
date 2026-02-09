/**
 * Social History Repository
 * Location: apps/hospital/services/social-history/social-history.repository.ts
 *
 * Data access layer for the Social History domain.
 * Manages both the current snapshot (PatientSocialHistory) and
 * historical change records (SocialHistoryRecord).
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module SocialHistoryRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type { UpsertSocialHistoryRequest } from "./social-history.contract";
import { databaseError } from "./social-history.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default limit for historical records query */
const DEFAULT_HISTORY_LIMIT = 50;

// =============================================================================
// TYPES
// =============================================================================

/** Social history current snapshot as returned from the database */
export interface SocialHistoryRecord {
  id: string;
  tenantId: string;
  patientId: string;
  smokingStatus: string | null;
  alcoholUse: string | null;
  tobaccoUse: string | null;
  substanceUse: string | null;
  dietType: string | null;
  exerciseFrequency: string | null;
  sleepDuration: string | null;
  occupation: string | null;
  educationLevel: string | null;
  housingStatus: string | null;
  financialStability: string | null;
  socialNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Historical social history record as returned from the database */
export interface HistoricalSocialHistoryRecord {
  id: string;
  tenantId: string;
  patientId: string;
  smokingStatus: string | null;
  alcoholUse: string | null;
  tobaccoUse: string | null;
  substanceUse: string | null;
  dietType: string | null;
  exerciseFrequency: string | null;
  sleepDuration: string | null;
  occupation: string | null;
  educationLevel: string | null;
  housingStatus: string | null;
  financialStability: string | null;
  socialNotes: string | null;
  recordedAt: Date;
  recordedBy: string;
  changeNote: string | null;
  createdAt: Date;
}

/** Data shape for creating a historical snapshot */
export interface HistorySnapshotData {
  smokingStatus: string | null;
  alcoholUse: string | null;
  tobaccoUse: string | null;
  substanceUse: string | null;
  dietType: string | null;
  exerciseFrequency: string | null;
  sleepDuration: string | null;
  occupation: string | null;
  educationLevel: string | null;
  housingStatus: string | null;
  financialStability: string | null;
  socialNotes: string | null;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Social History Repository — Data access layer for social history operations
 *
 * Manages the current snapshot (PatientSocialHistory, 1:1 with Patient) and
 * historical change records (SocialHistoryRecord, 1:many with Patient).
 * CRUD only, no business logic. Tenant isolation enforced on all queries.
 *
 * @class SocialHistoryRepository
 */
export class SocialHistoryRepository {
  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Finds the current social history snapshot for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose social history to retrieve
   * @returns Current social history snapshot or null if not recorded
   * @throws {SocialHistoryError} If database operation fails
   *
   * @example
   * ```typescript
   * const history = await SocialHistoryRepository.findByPatientId('t1', 'p1')
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
  ): Promise<SocialHistoryRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.patientSocialHistory.findFirst({
        where: { tenantId, patientId },
      });
    } catch (error) {
      throw databaseError("findByPatientId");
    }
  }

  // ---------------------------------------------------------------------------
  // UPSERT
  // ---------------------------------------------------------------------------

  /**
   * Creates or updates the current social history snapshot for a patient
   *
   * Uses Prisma upsert to atomically create or update. Only provided
   * fields are updated — omitted fields retain their current values.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose social history to upsert
   * @param data - Validated social history data (changeNote excluded)
   * @returns Created or updated social history snapshot
   * @throws {SocialHistoryError} If database operation fails
   *
   * @example
   * ```typescript
   * const history = await SocialHistoryRepository.upsert('t1', 'p1', {
   *   smokingStatus: 'never', alcoholUse: 'occasional',
   * })
   * ```
   */
  static async upsert(
    tenantId: string,
    patientId: string,
    data: Omit<UpsertSocialHistoryRequest, "changeNote">,
  ): Promise<SocialHistoryRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.patientSocialHistory.upsert({
        where: { patientId },
        create: { tenantId, patientId, ...data },
        update: { ...data },
      });
    } catch (error) {
      throw databaseError("upsert");
    }
  }

  // ---------------------------------------------------------------------------
  // HISTORY RECORDS
  // ---------------------------------------------------------------------------

  /**
   * Creates a historical snapshot of social history before an update
   *
   * Captures the current state as a point-in-time record with metadata
   * about who recorded it and why the change was made.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose history to snapshot
   * @param snapshot - Current social history field values to preserve
   * @param recordedBy - User ID who triggered the snapshot
   * @param changeNote - Optional note explaining the change
   * @returns Created historical record
   * @throws {SocialHistoryError} If database operation fails
   *
   * @example
   * ```typescript
   * const record = await SocialHistoryRepository.createHistoryRecord(
   *   't1', 'p1', currentSnapshot, 'user-123', 'Patient quit smoking'
   * )
   * ```
   */
  static async createHistoryRecord(
    tenantId: string,
    patientId: string,
    snapshot: HistorySnapshotData,
    recordedBy: string,
    changeNote?: string,
  ): Promise<HistoricalSocialHistoryRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.socialHistoryRecord.create({
        data: {
          tenantId,
          patientId,
          ...snapshot,
          recordedBy,
          changeNote: changeNote ?? null,
        },
      });
    } catch (error) {
      throw databaseError("createHistoryRecord");
    }
  }

  /**
   * Retrieves historical social history records for a patient
   *
   * Returns records ordered by recordedAt descending (most recent first)
   * to support longitudinal analysis of lifestyle changes.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose history records to retrieve
   * @param limit - Maximum number of records to return (default: 50)
   * @returns Array of historical records ordered by date descending
   * @throws {SocialHistoryError} If database operation fails
   *
   * @example
   * ```typescript
   * const records = await SocialHistoryRepository.getHistoryRecords('t1', 'p1', 10)
   * ```
   */
  static async getHistoryRecords(
    tenantId: string,
    patientId: string,
    limit: number = DEFAULT_HISTORY_LIMIT,
  ): Promise<HistoricalSocialHistoryRecord[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.socialHistoryRecord.findMany({
        where: { tenantId, patientId },
        orderBy: { recordedAt: "desc" },
        take: limit,
      });
    } catch (error) {
      throw databaseError("getHistoryRecords");
    }
  }
}
