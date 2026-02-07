/**
 * Appointment Helpers
 * Location: apps/hospital/services/appointments/appointment.helpers.ts
 *
 * Pure utility functions for the Appointment domain.
 * Handles mapping between contract types and Prisma enum values,
 * token formatting, and date utilities.
 *
 * @module AppointmentHelpers
 */

import { TOKEN_PREFIX_MAP } from "./appointment.contract";
import type { AppointmentResponse } from "./appointment.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/**
 * Maps contract consultation types to Prisma ConsultationType enum values.
 * Contract uses lowercase descriptive names; Prisma uses uppercase enum values.
 */
const CONSULTATION_TYPE_TO_PRISMA: Record<string, string> = {
  opd: "ROUTINE_CHECKUP",
  follow_up: "FOLLOW_UP",
  emergency: "EMERGENCY",
  teleconsult: "TELECONSULT",
} as const;

/**
 * Reverse mapping from Prisma ConsultationType enum to contract consultation types.
 */
const PRISMA_TO_CONSULTATION_TYPE: Record<string, string> = {
  ROUTINE_CHECKUP: "opd",
  FIRST_VISIT: "opd",
  FOLLOW_UP: "follow_up",
  EMERGENCY: "emergency",
  TELECONSULT: "teleconsult",
} as const;

// =============================================================================
// CONSULTATION TYPE MAPPING
// =============================================================================

/**
 * Converts a contract consultation type to the Prisma ConsultationType enum value
 *
 * @param contractType - Consultation type from the contract (e.g., 'opd', 'follow_up')
 * @returns Prisma ConsultationType enum value (e.g., 'ROUTINE_CHECKUP', 'FOLLOW_UP')
 *
 * @example
 * ```typescript
 * toPrismaConsultationType('opd')       // 'ROUTINE_CHECKUP'
 * toPrismaConsultationType('emergency') // 'EMERGENCY'
 * ```
 */
export function toPrismaConsultationType(contractType: string): string {
  return CONSULTATION_TYPE_TO_PRISMA[contractType] ?? "ROUTINE_CHECKUP";
}

/**
 * Converts a Prisma ConsultationType enum value to the contract consultation type
 *
 * @param prismaType - Prisma ConsultationType enum value
 * @returns Contract consultation type (e.g., 'opd', 'follow_up')
 *
 * @example
 * ```typescript
 * toContractConsultationType('ROUTINE_CHECKUP') // 'opd'
 * toContractConsultationType('FOLLOW_UP')       // 'follow_up'
 * ```
 */
export function toContractConsultationType(prismaType: string): string {
  return PRISMA_TO_CONSULTATION_TYPE[prismaType] ?? "opd";
}

// =============================================================================
// TOKEN FORMATTING
// =============================================================================

/**
 * Formats a token number with zero-padded sequence (e.g., "OPD-001")
 *
 * @param prefix - Token prefix (e.g., 'OPD', 'EMR')
 * @param sequence - Numeric sequence for the day
 * @returns Formatted token string
 *
 * @example
 * ```typescript
 * formatTokenNumber('OPD', 1)  // 'OPD-001'
 * formatTokenNumber('EMR', 42) // 'EMR-042'
 * ```
 */
export function formatTokenNumber(prefix: string, sequence: number): string {
  const paddedSequence = String(sequence).padStart(3, "0");
  return `${prefix}-${paddedSequence}`;
}

/**
 * Resolves the token prefix for a given consultation type
 *
 * @param consultationType - Contract consultation type (e.g., 'opd', 'emergency')
 * @returns Token prefix string (e.g., 'OPD', 'EMR')
 *
 * @example
 * ```typescript
 * getTokenPrefix('opd')       // 'OPD'
 * getTokenPrefix('emergency') // 'EMR'
 * ```
 */
export function getTokenPrefix(consultationType: string): string {
  return TOKEN_PREFIX_MAP[consultationType] ?? "GEN";
}

// =============================================================================
// DATE UTILITIES
// =============================================================================

/**
 * Returns the start of the current day (midnight) in UTC
 *
 * @param date - Date to get start of day for (defaults to now)
 * @returns Date set to 00:00:00.000 UTC
 *
 * @example
 * ```typescript
 * getStartOfDay() // 2024-01-15T00:00:00.000Z
 * ```
 */
export function getStartOfDay(date: Date = new Date()): Date {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

// =============================================================================
// RESPONSE MAPPING
// =============================================================================

/** Appointment record shape from Prisma with optional QueueToken include */
export interface AppointmentWithTokenRecord {
  id: string;
  tenantId: string;
  patientId: string;
  consultationType: string;
  status: string;
  appointmentDate: Date;
  checkedInAt: Date | null;
  providerId: string;
  departmentId: string | null;
  reasonForVisit: string | null;
  createdAt: Date;
  queueToken?: {
    tokenNumber: string;
    displayToken: string;
  } | null;
}

/**
 * Maps a Prisma Appointment record (with optional QueueToken) to the contract response
 *
 * @param record - Prisma Appointment record with optional QueueToken relation
 * @returns Formatted AppointmentResponse matching the contract schema
 *
 * @example
 * ```typescript
 * const response = toAppointmentResponse(prismaRecord)
 * ```
 */
export function toAppointmentResponse(
  record: AppointmentWithTokenRecord,
): AppointmentResponse {
  return {
    id: record.id,
    tenantId: record.tenantId,
    patientId: record.patientId,
    tokenNumber: record.queueToken?.tokenNumber ?? null,
    displayToken: record.queueToken?.displayToken ?? null,
    consultationType: toContractConsultationType(record.consultationType),
    status: record.status,
    appointmentDate: record.appointmentDate,
    checkedInAt: record.checkedInAt,
    providerId: record.providerId ?? null,
    departmentId: record.departmentId,
    reasonForVisit: record.reasonForVisit,
    createdAt: record.createdAt,
  };
}
