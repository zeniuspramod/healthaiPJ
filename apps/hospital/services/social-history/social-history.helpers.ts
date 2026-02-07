/**
 * Social History Helpers
 * Location: apps/hospital/services/social-history/social-history.helpers.ts
 *
 * Shared response mapping, risk factor computation, and audit logging
 * utilities for the Social History domain. Extracted to keep service
 * and route files under size limits.
 *
 * @module SocialHistoryHelpers
 */

import { AuditLogger, AuditResource } from "@/lib/security";
import type {
  SocialHistoryRecord,
  HistoricalSocialHistoryRecord,
  HistorySnapshotData,
} from "./social-history.repository";
import type {
  SocialHistoryResponse,
  SocialHistoryRecordResponse,
} from "./social-history.contract";
import { isSocialHistoryError } from "./social-history.errors";
import { isPatientError } from "@/services/patients";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Error log prefix for social history API routes */
export const SH_LOG_PREFIX = "Social History API";

/** Fields accessed when reading social history (for audit logging) */
const SOCIAL_HISTORY_FIELDS = ["socialHistory"] as const;

/** Default display value for unrecorded social history fields */
const NOT_RECORDED_LABEL = "Not recorded";

// =============================================================================
// RISK FACTOR RULES
// =============================================================================

/**
 * Risk factor rule definition
 *
 * Each rule maps a field value to a human-readable risk factor label.
 */
interface RiskFactorRule {
  field: keyof HistorySnapshotData;
  value: string;
  label: string;
}

/** Risk factor identification rules derived from design spec */
const RISK_FACTOR_RULES: readonly RiskFactorRule[] = [
  { field: "smokingStatus", value: "current", label: "Active smoker" },
  { field: "alcoholUse", value: "heavy", label: "Heavy alcohol use" },
  { field: "tobaccoUse", value: "current", label: "Active tobacco use" },
  { field: "substanceUse", value: "current", label: "Active substance use" },
  {
    field: "exerciseFrequency",
    value: "sedentary",
    label: "Sedentary lifestyle",
  },
  { field: "sleepDuration", value: "less_than_5h", label: "Sleep deprivation" },
  {
    field: "financialStability",
    value: "unstable",
    label: "Financial instability",
  },
  { field: "housingStatus", value: "homeless", label: "Housing instability" },
] as const;

// =============================================================================
// RISK FACTOR COMPUTATION
// =============================================================================

/**
 * Computes risk factors from a social history snapshot
 *
 * Evaluates each risk factor rule against the snapshot fields and returns
 * human-readable labels for all matching risk indicators.
 *
 * @param snapshot - Social history field values to evaluate
 * @returns Array of risk factor labels (e.g., ['Active smoker', 'Sleep deprivation'])
 *
 * @example
 * ```typescript
 * const risks = computeRiskFactors({ smokingStatus: 'current', sleepDuration: 'less_than_5h' })
 * // ['Active smoker', 'Sleep deprivation']
 * ```
 */
export function computeRiskFactors(snapshot: HistorySnapshotData): string[] {
  return RISK_FACTOR_RULES.filter(
    (rule) => snapshot[rule.field] === rule.value,
  ).map((rule) => rule.label);
}

// =============================================================================
// SNAPSHOT BUILDER
// =============================================================================

/**
 * Extracts snapshot fields from a current social history record for history archival
 *
 * @param record - Current social history database record
 * @returns Snapshot data containing only lifestyle and social determinant fields
 *
 * @example
 * ```typescript
 * const snapshot = buildSnapshotData(currentRecord)
 * await SocialHistoryRepository.createHistoryRecord(tenantId, patientId, snapshot, userId)
 * ```
 */
export function buildSnapshotData(
  record: SocialHistoryRecord,
): HistorySnapshotData {
  return {
    smokingStatus: record.smokingStatus,
    alcoholUse: record.alcoholUse,
    tobaccoUse: record.tobaccoUse,
    substanceUse: record.substanceUse,
    dietType: record.dietType,
    exerciseFrequency: record.exerciseFrequency,
    sleepDuration: record.sleepDuration,
    occupation: record.occupation,
    educationLevel: record.educationLevel,
    housingStatus: record.housingStatus,
    financialStability: record.financialStability,
    socialNotes: record.socialNotes,
  };
}

// =============================================================================
// RESPONSE MAPPERS
// =============================================================================

/**
 * Maps a database record to the social history API response shape
 *
 * Includes computed risk factors derived from current field values.
 *
 * @param record - Current social history database record
 * @param riskFactors - Pre-computed risk factor labels
 * @returns Formatted social history response
 *
 * @example
 * ```typescript
 * const response = toResponse(dbRecord, ['Active smoker'])
 * ```
 */
export function toResponse(
  record: SocialHistoryRecord,
  riskFactors: string[],
): SocialHistoryResponse {
  return {
    id: record.id,
    patientId: record.patientId,
    smokingStatus: record.smokingStatus,
    alcoholUse: record.alcoholUse,
    tobaccoUse: record.tobaccoUse,
    substanceUse: record.substanceUse,
    dietType: record.dietType,
    exerciseFrequency: record.exerciseFrequency,
    sleepDuration: record.sleepDuration,
    occupation: record.occupation,
    educationLevel: record.educationLevel,
    housingStatus: record.housingStatus,
    financialStability: record.financialStability,
    socialNotes: record.socialNotes,
    riskFactors,
    updatedAt: record.updatedAt,
  };
}

/**
 * Maps a historical database record to the history response shape
 *
 * @param record - Historical social history database record
 * @returns Formatted social history record response
 *
 * @example
 * ```typescript
 * const response = toHistoryResponse(historicalRecord)
 * ```
 */
export function toHistoryResponse(
  record: HistoricalSocialHistoryRecord,
): SocialHistoryRecordResponse {
  return {
    id: record.id,
    patientId: record.patientId,
    smokingStatus: record.smokingStatus,
    alcoholUse: record.alcoholUse,
    tobaccoUse: record.tobaccoUse,
    substanceUse: record.substanceUse,
    dietType: record.dietType,
    exerciseFrequency: record.exerciseFrequency,
    sleepDuration: record.sleepDuration,
    occupation: record.occupation,
    educationLevel: record.educationLevel,
    housingStatus: record.housingStatus,
    financialStability: record.financialStability,
    socialNotes: record.socialNotes,
    recordedAt: record.recordedAt,
    recordedBy: record.recordedBy,
    changeNote: record.changeNote,
  };
}

// =============================================================================
// AUDIT LOGGING
// =============================================================================

/**
 * Logs a read access to social history for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose social history was accessed
 *
 * @example
 * ```typescript
 * await logSocialHistoryRead('tenant-1', 'patient-1')
 * ```
 */
export async function logSocialHistoryRead(
  tenantId: string,
  patientId: string,
): Promise<void> {
  await AuditLogger.logPhiRead({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    fieldsAccessed: [...SOCIAL_HISTORY_FIELDS],
    description: `Social history viewed for patient: ${patientId}`,
  });
}

/**
 * Logs a write operation on social history for DISHA audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient whose social history was modified
 * @param userId - User who performed the operation
 *
 * @example
 * ```typescript
 * await logSocialHistoryWrite('tenant-1', 'patient-1', 'user-1')
 * ```
 */
export async function logSocialHistoryWrite(
  tenantId: string,
  patientId: string,
  userId: string,
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    userId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "update",
    description: `Social history upserted for patient: ${patientId}`,
  });
}

// =============================================================================
// API ERROR HANDLER
// =============================================================================

/**
 * Handles errors from both SocialHistory and Patient domains.
 * Returns domain-specific error responses for known errors and a
 * generic 500 response for unexpected errors.
 *
 * @param error - Unknown error from try/catch
 * @returns Standardized error Response
 *
 * @example
 * ```typescript
 * catch (error) {
 *   return handleSocialHistoryError(error)
 * }
 * ```
 */
export function handleSocialHistoryError(error: unknown): Response {
  if (isSocialHistoryError(error)) {
    return Response.json(error.toResponse(), { status: error.statusCode });
  }
  if (isPatientError(error)) {
    return Response.json(error.toResponse(), { status: error.statusCode });
  }

  console.error(`${SH_LOG_PREFIX} Error:`, error);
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
