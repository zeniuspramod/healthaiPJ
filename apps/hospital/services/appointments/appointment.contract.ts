/**
 * Appointment Contract
 * Location: apps/hospital/services/appointments/appointment.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the Appointment domain.
 * Uses existing Appointment + QueueToken Prisma models directly — no "Visit" abstraction.
 *
 * Schemas:
 * - createAppointmentCheckInSchema: Check-in request (creates Appointment + QueueToken)
 * - appointmentResponseSchema: Appointment response with token info
 * - updateAppointmentStatusSchema: Status transition request
 * - queryAppointmentSchema: Query params for listing appointments
 *
 * @module AppointmentContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Valid consultation types for check-in */
export const CONSULTATION_TYPES = [
  "opd",
  "follow_up",
  "emergency",
  "teleconsult",
] as const;

/** Valid appointment statuses matching Prisma AppointmentStatus enum */
export const APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CHECKED_IN",
  "IN_CONSULTATION",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

/** Valid priority levels for appointments */
export const PRIORITY_LEVELS = ["normal", "urgent", "emergency"] as const;

/** Token prefix mapping by consultation type */
export const TOKEN_PREFIX_MAP: Record<string, string> = {
  opd: "OPD",
  follow_up: "FU",
  emergency: "EMR",
  teleconsult: "TC",
} as const;

// =============================================================================
// CHECK-IN SCHEMA
// =============================================================================

/**
 * Appointment check-in request schema
 *
 * Maps to Appointment + QueueToken creation during patient check-in.
 * Requires patientId and consultationType; department and provider are optional.
 *
 * @schema
 */
export const createAppointmentCheckInSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  consultationType: z.enum(CONSULTATION_TYPES, {
    errorMap: () => ({ message: "Invalid consultation type" }),
  }),
  departmentId: z.string().optional(),
  providerId: z.string().optional(),
  reasonForVisit: z.string().max(500).optional(),
  symptoms: z.string().max(1000).optional(),
  priority: z.enum(PRIORITY_LEVELS).default("normal"),
});

export type CreateAppointmentCheckIn = z.infer<
  typeof createAppointmentCheckInSchema
>;

// =============================================================================
// RESPONSE SCHEMA
// =============================================================================

/**
 * Appointment response schema (maps from Appointment + QueueToken)
 *
 * Returned after check-in and for appointment detail queries.
 * Includes token information from the linked QueueToken record.
 *
 * @schema
 */
export const appointmentResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  patientId: z.string(),
  tokenNumber: z.string().nullable(),
  displayToken: z.string().nullable(),
  consultationType: z.string(),
  status: z.string(),
  appointmentDate: z.date(),
  checkedInAt: z.date().nullable(),
  providerId: z.string().nullable(),
  departmentId: z.string().nullable(),
  reasonForVisit: z.string().nullable(),
  createdAt: z.date(),
});

export type AppointmentResponse = z.infer<typeof appointmentResponseSchema>;

// =============================================================================
// STATUS UPDATE SCHEMA
// =============================================================================

/**
 * Appointment status update schema
 *
 * Validates status transitions for the appointment lifecycle:
 * SCHEDULED → CHECKED_IN → IN_CONSULTATION → COMPLETED
 *
 * @schema
 */
export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES, {
    errorMap: () => ({ message: "Invalid appointment status" }),
  }),
});

export type UpdateAppointmentStatus = z.infer<
  typeof updateAppointmentStatusSchema
>;

// =============================================================================
// QUERY SCHEMA
// =============================================================================

/**
 * Appointment query schema with pagination
 *
 * Supports filtering by status, consultation type, and date range.
 *
 * @schema
 */
export const queryAppointmentSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  consultationType: z.enum(CONSULTATION_TYPES).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type QueryAppointmentParams = z.infer<typeof queryAppointmentSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates a check-in request against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated check-in data
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const checkIn = validateCheckInRequest({ patientId: 'p1', consultationType: 'opd' })
 * ```
 */
export function validateCheckInRequest(
  data: unknown,
): CreateAppointmentCheckIn {
  return createAppointmentCheckInSchema.parse(data);
}

/**
 * Validates a status update request against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated status update data
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const update = validateStatusUpdateRequest({ status: 'CHECKED_IN' })
 * ```
 */
export function validateStatusUpdateRequest(
  data: unknown,
): UpdateAppointmentStatus {
  return updateAppointmentStatusSchema.parse(data);
}

/**
 * Validates appointment query parameters against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const params = validateQueryParams({ status: 'SCHEDULED', page: 1 })
 * ```
 */
export function validateQueryParams(data: unknown): QueryAppointmentParams {
  return queryAppointmentSchema.parse(data);
}
