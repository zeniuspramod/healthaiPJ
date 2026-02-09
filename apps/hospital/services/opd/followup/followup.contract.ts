/**
 * Follow-Up Contract
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Follow-Up
 * Management domain. Follow-up scheduling creates a new Appointment with
 * isFollowUp=true, links it via previousAppointmentId, and generates a "FU" token.
 *
 * @module FollowUpContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for follow-up reason text */
export const MAX_FOLLOWUP_REASON_LENGTH = 500;

/** Valid follow-up appointment statuses */
export const FOLLOWUP_STATUSES = [
  "SCHEDULED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
] as const;

/** Default number of items per page for follow-up list queries */
export const DEFAULT_PAGE_SIZE = 20;

/** Maximum number of items per page for follow-up list queries */
export const MAX_PAGE_SIZE = 100;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Schedule follow-up request schema
 *
 * Creates a new Appointment with isFollowUp=true linked to the originating
 * appointment, generates a QueueToken with prefix "FU", and updates the
 * ConsultationNote's requiresFollowUp flag with date and reason.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const followUp = validateScheduleFollowUp({
 *   appointmentId: 'apt_123',
 *   followUpDate: '2026-02-11',
 *   followUpReason: 'Review blood sugar levels',
 *   providerId: 'doc_456',
 * })
 * ```
 */
export const scheduleFollowUpSchema = z.object({
  appointmentId: z.string().min(1, "Appointment ID is required"),
  followUpDate: z.coerce.date(),
  followUpReason: z.string().max(MAX_FOLLOWUP_REASON_LENGTH).optional(),
  providerId: z.string().optional(),
});

/** Inferred type for schedule follow-up request */
export type ScheduleFollowUp = z.infer<typeof scheduleFollowUpSchema>;

/**
 * Follow-up list query schema
 *
 * Queries follow-up appointments with optional date range, status, and
 * provider filters. Defaults to current date + upcoming 7 days when
 * no date range is specified.
 *
 * @schema
 *
 * @example
 * ```typescript
 * const query = validateQueryFollowUps({ status: 'SCHEDULED', page: 1 })
 * ```
 */
export const queryFollowUpsSchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  status: z
    .enum(FOLLOWUP_STATUSES, {
      errorMap: () => ({ message: "Invalid follow-up status" }),
    })
    .optional(),
  providerId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

/** Inferred type for follow-up list query */
export type QueryFollowUps = z.infer<typeof queryFollowUpsSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Single follow-up appointment response schema
 *
 * Includes follow-up details, linked originating appointment,
 * patient/provider information, and current status.
 *
 * @schema
 */
export const followUpResponseSchema = z.object({
  id: z.string(),
  appointmentId: z.string(),
  patientId: z.string(),
  patientName: z.string().nullable(),
  providerId: z.string().nullable(),
  providerName: z.string().nullable(),
  followUpDate: z.coerce.date(),
  followUpReason: z.string().nullable(),
  status: z.string(),
  previousAppointmentId: z.string().nullable(),
  consultationType: z.string().nullable(),
  createdAt: z.coerce.date(),
});

/** Inferred type for follow-up response */
export type FollowUpResponse = z.infer<typeof followUpResponseSchema>;

/**
 * Paginated follow-up list response schema
 *
 * Wraps an array of follow-up items with pagination metadata.
 *
 * @schema
 */
export const followUpListResponseSchema = z.object({
  items: z.array(followUpResponseSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

/** Inferred type for follow-up list response */
export type FollowUpListResponse = z.infer<typeof followUpListResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates schedule follow-up input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated schedule follow-up request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const followUp = validateScheduleFollowUp({
 *   appointmentId: 'apt_123',
 *   followUpDate: '2026-02-11',
 *   followUpReason: 'Review blood sugar levels',
 * })
 * ```
 */
export function validateScheduleFollowUp(data: unknown): ScheduleFollowUp {
  return scheduleFollowUpSchema.parse(data);
}

/**
 * Validates follow-up list query input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated follow-up query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const query = validateQueryFollowUps({
 *   status: 'SCHEDULED',
 *   page: 1,
 *   pageSize: 20,
 * })
 * ```
 */
export function validateQueryFollowUps(data: unknown): QueryFollowUps {
  return queryFollowUpsSchema.parse(data);
}
