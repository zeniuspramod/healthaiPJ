/**
 * Walk-In Registration Helpers
 * Location: apps/hospital/services/opd/queue/queue.walkin-helpers.ts
 *
 * Pure helper functions for walk-in patient registration.
 * Handles priority determination, token generation, and Prisma
 * data building for Appointment + QueueToken creation.
 *
 * Extracted from QueueService to keep file sizes under 300 lines.
 *
 * @module WalkInHelpers
 */

import type { RegisterWalkIn } from "./walkin.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Queue type prefix for emergency walk-ins */
const EMERGENCY_PREFIX = "EMR";

/** Queue type prefix for standard OPD walk-ins */
const OPD_PREFIX = "OPD";

/** Queue type value for emergency tokens */
const EMERGENCY_QUEUE_TYPE = "emergency";

/** Queue type value for standard OPD tokens */
const OPD_QUEUE_TYPE = "opd";

/** Booking source value for walk-in appointments */
export const WALK_IN_BOOKING_SOURCE = "walk_in";

/** Appointment status for walk-in patients (immediately checked in) */
export const CHECKED_IN_STATUS = "CHECKED_IN";

/** Prisma consultation type for standard OPD walk-ins */
const PRISMA_ROUTINE_CHECKUP = "ROUTINE_CHECKUP";

/** Prisma consultation type for emergency walk-ins */
const PRISMA_EMERGENCY = "EMERGENCY";

/** Prisma consultation type for teleconsult walk-ins */
const PRISMA_TELECONSULT = "TELECONSULT";

/** Maps walk-in consultation types to Prisma ConsultationType enum values */
const WALKIN_CONSULTATION_TYPE_MAP: Record<string, string> = {
  opd: PRISMA_ROUTINE_CHECKUP,
  emergency: PRISMA_EMERGENCY,
  teleconsult: PRISMA_TELECONSULT,
} as const;

// =============================================================================
// TYPES
// =============================================================================

/** Resolved priority result from walk-in criteria evaluation */
export interface WalkInPriority {
  /** Priority level: "emergency", "urgent", or "normal" */
  priority: string;
  /** Whether the walk-in is an emergency case */
  isEmergency: boolean;
  /** Whether the patient qualifies for priority handling (senior/pregnant/disabled) */
  isPriority: boolean;
}

/** Token generation result with all required QueueToken fields */
export interface GeneratedToken {
  /** Full token number (e.g., "EMR-001", "OPD-042") */
  tokenNumber: string;
  /** Display token (same as tokenNumber) */
  displayToken: string;
  /** Token prefix (e.g., "EMR", "OPD") */
  tokenPrefix: string;
  /** Queue type for the token */
  queueType: string;
}

// =============================================================================
// PRIORITY DETERMINATION
// =============================================================================

/**
 * Determines walk-in priority based on patient criteria
 *
 * Priority logic (from requirements 6.2, 6.3):
 * - Emergency complaint (isEmergency=true) → priority "emergency"
 * - Senior citizen / pregnant / disabled → priority "urgent" with isPriority=true
 * - Otherwise → priority "normal"
 *
 * @param data - Walk-in registration data with patient criteria flags
 * @returns Resolved priority with emergency and priority flags
 *
 * @example
 * ```typescript
 * determineWalkInPriority({ isEmergency: true, ... })
 * // { priority: 'emergency', isEmergency: true, isPriority: false }
 *
 * determineWalkInPriority({ isSeniorCitizen: true, ... })
 * // { priority: 'urgent', isEmergency: false, isPriority: true }
 * ```
 */
export function determineWalkInPriority(data: RegisterWalkIn): WalkInPriority {
  if (data.isEmergency) {
    return { priority: "emergency", isEmergency: true, isPriority: false };
  }

  if (data.isSeniorCitizen || data.isPregnant || data.isDisabled) {
    return { priority: "urgent", isEmergency: false, isPriority: true };
  }

  return { priority: "normal", isEmergency: false, isPriority: false };
}

// =============================================================================
// TOKEN GENERATION
// =============================================================================

/**
 * Resolves the queue type prefix and queue type based on emergency status
 *
 * @param isEmergency - Whether the walk-in is an emergency case
 * @returns Object with prefix and queueType strings
 *
 * @example
 * ```typescript
 * resolveQueueTypeInfo(true)  // { prefix: 'EMR', queueType: 'emergency' }
 * resolveQueueTypeInfo(false) // { prefix: 'OPD', queueType: 'opd' }
 * ```
 */
export function resolveQueueTypeInfo(isEmergency: boolean): {
  prefix: string;
  queueType: string;
} {
  return isEmergency
    ? { prefix: EMERGENCY_PREFIX, queueType: EMERGENCY_QUEUE_TYPE }
    : { prefix: OPD_PREFIX, queueType: OPD_QUEUE_TYPE };
}

/**
 * Formats a token number with zero-padded sequence
 *
 * Replicates the existing formatTokenNumber pattern from appointment helpers
 * to maintain consistency across the codebase.
 *
 * @param prefix - Token prefix (e.g., "OPD", "EMR")
 * @param sequence - Numeric sequence for the day
 * @returns Formatted token string (e.g., "OPD-001", "EMR-042")
 *
 * @example
 * ```typescript
 * formatWalkInToken('OPD', 1)  // 'OPD-001'
 * formatWalkInToken('EMR', 42) // 'EMR-042'
 * ```
 */
export function formatWalkInToken(prefix: string, sequence: number): string {
  const paddedSequence = String(sequence).padStart(3, "0");
  return `${prefix}-${paddedSequence}`;
}

/**
 * Generates a complete token with number, display, prefix, and queue type
 *
 * @param isEmergency - Whether the walk-in is an emergency case
 * @param sequence - Numeric sequence for the day
 * @returns Generated token with all required fields
 *
 * @example
 * ```typescript
 * generateWalkInToken(true, 5)
 * // { tokenNumber: 'EMR-005', displayToken: 'EMR-005', tokenPrefix: 'EMR', queueType: 'emergency' }
 * ```
 */
export function generateWalkInToken(
  isEmergency: boolean,
  sequence: number,
): GeneratedToken {
  const { prefix, queueType } = resolveQueueTypeInfo(isEmergency);
  const tokenNumber = formatWalkInToken(prefix, sequence);

  return {
    tokenNumber,
    displayToken: tokenNumber,
    tokenPrefix: prefix,
    queueType,
  };
}

// =============================================================================
// DATA BUILDERS
// =============================================================================

/**
 * Builds the Prisma data object for creating a walk-in Appointment
 *
 * Creates an appointment with bookingSource="walk_in" and status=CHECKED_IN,
 * as walk-in patients are immediately checked in upon registration.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param data - Walk-in registration data
 * @param now - Current timestamp for date fields
 * @returns Prisma-compatible appointment creation data
 *
 * @example
 * ```typescript
 * const appointmentData = buildWalkInAppointmentData('t1', walkInData, new Date())
 * ```
 */
export function buildWalkInAppointmentData(
  tenantId: string,
  data: RegisterWalkIn,
  now: Date,
): Record<string, unknown> {
  return {
    tenantId,
    patientId: data.patientId,
    providerId: data.providerId,
    departmentId: data.departmentId ?? null,
    appointmentDate: now,
    startTime: now,
    endTime: now,
    status: CHECKED_IN_STATUS,
    bookingSource: WALK_IN_BOOKING_SOURCE,
    consultationType:
      WALKIN_CONSULTATION_TYPE_MAP[data.consultationType] ??
      PRISMA_ROUTINE_CHECKUP,
    reasonForVisit: data.reasonForVisit ?? null,
    checkedInAt: now,
    isEmergency: data.isEmergency,
    priority: determineWalkInPriority(data).priority,
  };
}

/**
 * Builds the Prisma data object for creating a walk-in QueueToken
 *
 * @param tenantId - Tenant identifier for isolation
 * @param data - Walk-in registration data
 * @param token - Generated token with number, prefix, and queue type
 * @param priority - Resolved priority from patient criteria
 * @param appointmentId - ID of the created appointment to link
 * @param sequence - Token sequence number for the day
 * @param queueDate - Start of today (midnight UTC)
 * @param now - Current timestamp for issueTime
 * @param patientName - Patient display name
 * @param providerName - Provider display name (nullable)
 * @returns Prisma-compatible queue token creation data
 *
 * @example
 * ```typescript
 * const tokenData = buildWalkInTokenData('t1', data, token, priority, 'apt1', 1, queueDate, now, 'John', 'Dr. Smith')
 * ```
 */
export function buildWalkInTokenData(
  tenantId: string,
  data: RegisterWalkIn,
  token: GeneratedToken,
  priority: WalkInPriority,
  appointmentId: string,
  sequence: number,
  queueDate: Date,
  now: Date,
  patientName: string,
  providerName: string | null,
): Record<string, unknown> {
  return {
    tenantId,
    patientId: data.patientId,
    providerId: data.providerId,
    departmentId: data.departmentId ?? null,
    appointmentId,
    tokenNumber: token.tokenNumber,
    displayToken: token.displayToken,
    tokenPrefix: token.tokenPrefix,
    tokenSequence: sequence,
    queueType: token.queueType,
    status: "waiting",
    priority: priority.priority,
    isEmergency: priority.isEmergency,
    isPriority: priority.isPriority,
    patientName,
    providerName,
    queueDate,
    issueTime: now,
  };
}
