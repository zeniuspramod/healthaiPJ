/**
 * Clinical Timeline Contract
 * Location: apps/hospital/services/timeline/timeline.contract.ts
 *
 * Zod schemas and types for the clinical timeline domain.
 * The timeline aggregates events from Appointments, MedicalRecords,
 * Prescriptions, Diagnoses, and Documents into a unified chronological view.
 *
 * @module TimelineContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Valid timeline event types for filtering */
export const TIMELINE_EVENT_TYPES = [
  "opd",
  "ipd",
  "emergency",
  "teleconsult",
  "home_visit",
  "lab_order",
  "prescription",
  "diagnosis",
  "document",
] as const;

/** Default page size for timeline queries */
export const DEFAULT_TIMELINE_PAGE_SIZE = 20;

/** Maximum page size for timeline queries */
export const MAX_TIMELINE_PAGE_SIZE = 100;

// =============================================================================
// QUERY SCHEMA
// =============================================================================

/**
 * Timeline query parameters schema
 *
 * Supports filtering by event type, keyword search, date range,
 * and condition grouping with pagination.
 *
 * @schema
 */
export const timelineQuerySchema = z.object({
  type: z.enum(TIMELINE_EVENT_TYPES).optional(),
  keyword: z.string().max(200).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_TIMELINE_PAGE_SIZE)
    .default(DEFAULT_TIMELINE_PAGE_SIZE),
});

export type TimelineQueryParams = z.infer<typeof timelineQuerySchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Single timeline event schema
 *
 * Represents one event in the patient's clinical timeline.
 * Events are normalized from multiple source models.
 *
 * @schema
 */
export const timelineEventSchema = z.object({
  id: z.string(),
  eventType: z.string(),
  eventDate: z.date(),
  title: z.string(),
  description: z.string().nullable(),
  providerId: z.string().nullable(),
  providerName: z.string().nullable(),
  departmentId: z.string().nullable(),
  status: z.string().nullable(),
  metadata: z.record(z.unknown()).nullable(),
});

export type TimelineEvent = z.infer<typeof timelineEventSchema>;

/**
 * Timeline list response with pagination
 *
 * @schema
 */
export const timelineResponseSchema = z.object({
  data: z.array(timelineEventSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

export type TimelineResponse = z.infer<typeof timelineResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates timeline query parameters
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const params = validateTimelineQuery({ type: 'opd', page: 1 })
 * ```
 */
export function validateTimelineQuery(data: unknown): TimelineQueryParams {
  return timelineQuerySchema.parse(data);
}
