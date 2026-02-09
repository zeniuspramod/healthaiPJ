/**
 * Queue Contract
 * Location: apps/hospital/services/opd/queue/queue.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Queue domain.
 * Uses existing QueueToken + Appointment Prisma models for real-time queue management.
 *
 * Schemas:
 * - queryQueueSchema: Query params for fetching today's queue
 * - callNextSchema: Request to call the next patient
 * - updateTokenStatusSchema: Request to update a token's status
 * - queueTokenResponseSchema: Queue token response with wait time estimate
 * - queueDashboardResponseSchema: Grouped queue response for dashboard
 *
 * @module QueueContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Valid queue types for OPD tokens */
export const QUEUE_TYPES = [
  "opd",
  "follow_up",
  "emergency",
  "teleconsult",
] as const;

/** Valid token statuses matching QueueToken.status field */
export const TOKEN_STATUSES = [
  "waiting",
  "called",
  "in_consultation",
  "completed",
  "cancelled",
  "no_show",
] as const;

/** Valid priority levels for queue tokens */
export const TOKEN_PRIORITIES = ["normal", "urgent", "emergency"] as const;

/** Delay threshold in minutes beyond estimated wait time */
export const DELAY_THRESHOLD_MINUTES = 15;

/** Number of positions ahead to trigger near-turn notification */
export const NEAR_TURN_THRESHOLD = 3;

// =============================================================================
// QUERY SCHEMA
// =============================================================================

/**
 * Query params for fetching today's queue
 *
 * Supports filtering by date, queue type, department, provider, and status.
 * Defaults to today's date when no date is provided.
 *
 * @schema
 */
export const queryQueueSchema = z.object({
  date: z.coerce.date().optional(),
  queueType: z.enum(QUEUE_TYPES).optional(),
  departmentId: z.string().optional(),
  providerId: z.string().optional(),
  status: z.enum(TOKEN_STATUSES).optional(),
});

export type QueryQueue = z.infer<typeof queryQueueSchema>;

// =============================================================================
// CALL NEXT SCHEMA
// =============================================================================

/**
 * Request to call the next highest-priority waiting patient
 *
 * Requires the provider ID to select from that provider's queue.
 * Optional counter number for room/counter assignment.
 *
 * @schema
 */
export const callNextSchema = z.object({
  providerId: z.string().min(1, "Provider ID is required"),
  counterNumber: z.string().optional(),
});

export type CallNextRequest = z.infer<typeof callNextSchema>;

// =============================================================================
// UPDATE TOKEN STATUS SCHEMA
// =============================================================================

/**
 * Request to update a token's status
 *
 * Validates the target status and optional counter assignment.
 * Status transitions are validated in the service layer.
 *
 * @schema
 */
export const updateTokenStatusSchema = z.object({
  status: z.enum(TOKEN_STATUSES, {
    errorMap: () => ({ message: "Invalid token status" }),
  }),
  counterNumber: z.string().optional(),
});

export type UpdateTokenStatus = z.infer<typeof updateTokenStatusSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Queue token response with wait time estimate and delay indicator
 *
 * Returned for individual token operations and as items in the dashboard response.
 * Includes computed fields: estimatedWaitMinutes and isDelayed.
 *
 * @schema
 */
export const queueTokenResponseSchema = z.object({
  id: z.string(),
  tokenNumber: z.string(),
  displayToken: z.string(),
  patientId: z.string(),
  patientName: z.string().nullable(),
  providerId: z.string().nullable(),
  providerName: z.string().nullable(),
  departmentId: z.string().nullable(),
  queueType: z.string(),
  status: z.string(),
  priority: z.string(),
  isEmergency: z.boolean(),
  isPriority: z.boolean(),
  counterNumber: z.string().nullable(),
  estimatedWaitMinutes: z.number().nullable(),
  isDelayed: z.boolean(),
  issueTime: z.date(),
  calledAt: z.date().nullable(),
  completedAt: z.date().nullable(),
});

export type QueueTokenResponse = z.infer<typeof queueTokenResponseSchema>;

/**
 * Grouped queue response for the dashboard view
 *
 * Tokens are grouped by status (waiting, called, in_consultation, completed)
 * with a summary section containing aggregate metrics.
 *
 * @schema
 */
export const queueDashboardResponseSchema = z.object({
  waiting: z.array(queueTokenResponseSchema),
  called: z.array(queueTokenResponseSchema),
  inConsultation: z.array(queueTokenResponseSchema),
  completed: z.array(queueTokenResponseSchema),
  summary: z.object({
    totalToday: z.number(),
    waitingCount: z.number(),
    avgWaitMinutes: z.number().nullable(),
    longestWaitMinutes: z.number().nullable(),
  }),
});

export type QueueDashboardResponse = z.infer<
  typeof queueDashboardResponseSchema
>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates queue query parameters against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated query parameters
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const params = validateQueueQuery({ queueType: 'opd', providerId: 'doc1' })
 * ```
 */
export function validateQueueQuery(data: unknown): QueryQueue {
  return queryQueueSchema.parse(data);
}

/**
 * Validates a call-next request against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated call-next request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const req = validateCallNextRequest({ providerId: 'doc1', counterNumber: 'R-3' })
 * ```
 */
export function validateCallNextRequest(data: unknown): CallNextRequest {
  return callNextSchema.parse(data);
}

/**
 * Validates a token status update request against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated status update request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const req = validateUpdateTokenStatus({ status: 'in_consultation' })
 * ```
 */
export function validateUpdateTokenStatus(data: unknown): UpdateTokenStatus {
  return updateTokenStatusSchema.parse(data);
}
