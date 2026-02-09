/**
 * Orders Contract
 * Location: apps/hospital/services/opd/orders/orders.contract.ts
 *
 * Zod schemas, TypeScript types, and validation helpers for the OPD Investigation
 * Orders domain. Investigation orders are stored as structured JSON in
 * ConsultationNote.investigationsOrdered. The Billing Bridge reads these to create
 * InvoiceLineItem records with pricing from RateListItem.
 *
 * Schemas:
 * - createOrderSchema: Create investigation orders with batch submission
 * - orderItemSchema: Single investigation order within a batch
 * - orderResponseSchema: Single order record response
 * - duplicateCheckResultSchema: Duplicate detection result for same-test-within-24h
 *
 * @module OrdersContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum character length for clinical indication text */
export const MAX_CLINICAL_INDICATION_LENGTH = 500;

/** Maximum character length for special instructions text */
export const MAX_SPECIAL_INSTRUCTIONS_LENGTH = 500;

/** Maximum number of orders per batch submission */
export const MAX_ORDERS_PER_BATCH = 20;

/** Duplicate detection window in hours */
export const DUPLICATE_CHECK_WINDOW_HOURS = 24;

/** Valid investigation order types */
export const ORDER_TYPES = ["lab", "imaging", "procedure"] as const;

/** Valid investigation category classifications for quick-pick panels */
export const ORDER_CATEGORIES = [
  "common_labs",
  "imaging",
  "specialized",
] as const;

/** Valid urgency levels for investigation orders */
export const ORDER_URGENCIES = ["routine", "urgent", "stat"] as const;

/** Valid order status values */
export const ORDER_STATUSES = [
  "ordered",
  "in_progress",
  "completed",
  "cancelled",
] as const;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * Single investigation order item within a batch request
 *
 * Represents one investigation (lab test, imaging study, or procedure)
 * with type, category, clinical indication, urgency, and optional
 * body region for imaging studies. Maps to a structured JSON entry
 * in ConsultationNote.investigationsOrdered.
 *
 * @schema
 */
export const orderItemSchema = z.object({
  orderType: z.enum(ORDER_TYPES, {
    errorMap: () => ({ message: "Invalid order type" }),
  }),
  testName: z.string().min(1, "Test name is required"),
  testCode: z.string().optional(),
  category: z.enum(ORDER_CATEGORIES, {
    errorMap: () => ({ message: "Invalid order category" }),
  }),
  clinicalIndication: z.string().max(MAX_CLINICAL_INDICATION_LENGTH).optional(),
  urgency: z.enum(ORDER_URGENCIES).default("routine"),
  /** Body region for imaging orders (e.g., "Chest", "Abdomen", "Spine") */
  bodyRegion: z.string().optional(),
  specialInstructions: z
    .string()
    .max(MAX_SPECIAL_INSTRUCTIONS_LENGTH)
    .optional(),
});

export type OrderItem = z.infer<typeof orderItemSchema>;

/**
 * Create investigation orders request schema
 *
 * Batches one or more investigation orders into a single submission.
 * Each order in the array becomes a structured JSON entry stored in
 * ConsultationNote.investigationsOrdered. The Billing Bridge generates
 * InvoiceLineItem records with pricing from RateListItem for each order.
 *
 * @schema
 */
export const createOrderSchema = z.object({
  appointmentId: z.string().min(1, "Appointment ID is required"),
  patientId: z.string().min(1, "Patient ID is required"),
  orders: z
    .array(orderItemSchema)
    .min(1, "At least one order is required")
    .max(MAX_ORDERS_PER_BATCH),
});

export type CreateOrder = z.infer<typeof createOrderSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Single investigation order response schema
 *
 * Returned when orders are created or queried. Contains the order
 * details including generated ID, status, ordering timestamp, and
 * the provider who placed the order.
 *
 * @schema
 */
export const orderResponseSchema = z.object({
  orderId: z.string(),
  orderType: z.enum(ORDER_TYPES),
  testName: z.string(),
  testCode: z.string().nullable(),
  category: z.enum(ORDER_CATEGORIES),
  clinicalIndication: z.string().nullable(),
  urgency: z.enum(ORDER_URGENCIES),
  bodyRegion: z.string().nullable(),
  specialInstructions: z.string().nullable(),
  status: z.enum(ORDER_STATUSES),
  orderedAt: z.date(),
  orderedBy: z.string(),
});

export type OrderResponse = z.infer<typeof orderResponseSchema>;

/**
 * Single duplicate entry within a duplicate check result
 *
 * Identifies a previously ordered investigation that matches a
 * requested test within the duplicate detection window.
 *
 * @schema
 */
export const duplicateEntrySchema = z.object({
  testName: z.string(),
  existingOrderId: z.string(),
  orderedAt: z.date(),
  orderedBy: z.string(),
});

export type DuplicateEntry = z.infer<typeof duplicateEntrySchema>;

/**
 * Duplicate check result schema
 *
 * Returned after checking whether any requested investigations have
 * already been ordered for the same patient within the last 24 hours.
 * Contains a flag indicating duplicates were found and an array of
 * matching duplicate details for user confirmation.
 *
 * @schema
 */
export const duplicateCheckResultSchema = z.object({
  hasDuplicates: z.boolean(),
  duplicates: z.array(duplicateEntrySchema),
});

export type DuplicateCheckResult = z.infer<typeof duplicateCheckResultSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates create order input against the schema
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated create order request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const order = validateCreateOrder({
 *   appointmentId: 'apt_123',
 *   patientId: 'pat_456',
 *   orders: [
 *     { orderType: 'lab', testName: 'CBC', category: 'common_labs', urgency: 'routine' },
 *     { orderType: 'imaging', testName: 'X-Ray Chest', category: 'imaging', bodyRegion: 'Chest' },
 *   ],
 * })
 * ```
 */
export function validateCreateOrder(data: unknown): CreateOrder {
  return createOrderSchema.parse(data);
}
