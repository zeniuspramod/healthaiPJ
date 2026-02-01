/**
 * Laboratory Validation Schema
 *
 * Validation schemas for LabOrder model operations
 * Following template structure from documentation/templates/validation-template.ts
 */

import { z } from "zod"
import { UUIDSchema, DateSchema, RequiredStringSchema, OptionalStringSchema, PrioritySchema } from "./common"

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Laboratory-specific field validators
 */

// Date fields (alias for consistency)
export const DateTimeSchema = DateSchema

// Order Number
export const OrderNumberSchema = z
  .string()
  .min(1, "Order number is required")
  .max(50, "Order number must be less than 50 characters")
  .optional()

// Test Code
export const TestCodeSchema = z
  .string()
  .min(1, "Test code is required")
  .max(50, "Test code must be less than 50 characters")

// Test Name
export const TestNameSchema = z
  .string()
  .min(1, "Test name is required")
  .max(255, "Test name must be less than 255 characters")

// Lab Order Status
export const LabOrderStatusSchema = z.enum(
  ["pending", "collected", "processing", "completed", "cancelled", "rejected"],
  {
    message: "Invalid lab order status",
  }
)

// Priority
export const PrioritySchema = z.enum(["routine", "urgent", "stat", "asap"], {
  message: "Invalid priority",
})

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new Lab Order
 *
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const CreateLabOrderSchema = z.object({
  // Required fields
  patientId: UUIDSchema,
  doctorId: UUIDSchema,
  testCode: TestCodeSchema,
  testName: TestNameSchema,
  status: LabOrderStatusSchema,
  priority: PrioritySchema,
  orderDate: DateTimeSchema,

  // Optional fields
  orderNumber: OrderNumberSchema,
  clinicalNotes: z.string().optional(),
  expectedCompletionDate: DateTimeSchema.optional(),
  collectionDate: DateTimeSchema.optional(),
  resultDate: DateTimeSchema.optional(),
  result: z.string().optional(),
  notes: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type CreateLabOrderInput = z.infer<typeof CreateLabOrderSchema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a Lab Order
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdateLabOrderSchema = z.object({
  // All fields optional for partial updates
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  testCode: TestCodeSchema.optional(),
  testName: TestNameSchema.optional(),
  status: LabOrderStatusSchema.optional(),
  priority: PrioritySchema.optional(),
  orderDate: DateTimeSchema.optional(),
  orderNumber: OrderNumberSchema,
  clinicalNotes: z.string().optional(),
  expectedCompletionDate: DateTimeSchema.optional(),
  collectionDate: DateTimeSchema.optional(),
  resultDate: DateTimeSchema.optional(),
  result: z.string().optional(),
  notes: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type UpdateLabOrderInput = z.infer<typeof UpdateLabOrderSchema>

// ============================================================================
// SECTION 4: QUERY/FILTER SCHEMAS (Required)
// ============================================================================

/**
 * Schema for query parameters and filters
 *
 * Rules:
 * - All fields optional
 * - Use appropriate types for filters
 * - Support common filter patterns (search, pagination, sorting)
 */
export const LabOrderFiltersSchema = z.object({
  // Search
  search: z.string().optional(),

  // Filters
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  status: LabOrderStatusSchema.optional(),
  priority: PrioritySchema.optional(),
  testCode: z.string().optional(),

  // Date range filters
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),

  // Pagination
  page: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive())
    .optional(),

  pageSize: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100))
    .optional(),

  // Sorting
  sortBy: z.enum(["createdAt", "updatedAt", "orderDate", "status", "priority"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type LabOrderFilters = z.infer<typeof LabOrderFiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

/**
 * Schema for Lab Result Item
 */
export const LabResultItemSchema = z.object({
  parameter: z.string().min(1, "Parameter is required"),
  value: z.string().min(1, "Value is required"),
  unit: z.string().optional(),
  normalRange: z.string().optional(),
  flag: z.string().optional(),
  notes: z.string().optional(),
})

/**
 * Schema for creating a Lab Order with Results
 */
export const LabOrderWithResultsSchema = CreateLabOrderSchema.extend({
  resultItems: z.array(LabResultItemSchema).optional(),
})

// ============================================================================
// SECTION 6: VALIDATION HELPER FUNCTIONS (Optional)
// ============================================================================

/**
 * Validate request data against schema
 *
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validation result
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data)

  if (!result.success) {
    const errors = result.error.issues.map((e: z.ZodIssue) => `${e.path.join(".")}: ${e.message}`).join(", ")

    return {
      success: false,
      error: errors,
    }
  }

  return {
    success: true,
    data: result.data,
  }
}

/**
 * Validate and throw on error
 *
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validated data
 * @throws Error if validation fails
 */
export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = validateRequest(schema, data)

  if (!result.success) {
    throw new Error(`Validation error: ${result.error}`)
  }

  return result.data
}

// ============================================================================
// SECTION 7: CUSTOM VALIDATORS (Optional)
// ============================================================================

/**
 * Custom validator for order date validation
 * Ensures order date is not in the future
 */
export const ValidateOrderDate = z
  .object({
    orderDate: DateTimeSchema,
  })
  .refine(
    (data) => {
      const orderDate = new Date(data.orderDate)
      return orderDate <= new Date()
    },
    {
      message: "Order date cannot be in the future",
      path: ["orderDate"],
    }
  )

/**
 * Custom validator for collection and result dates
 * Ensures result date is after collection date
 */
export const ValidateCollectionResultDates = z
  .object({
    collectionDate: DateTimeSchema.optional(),
    resultDate: DateTimeSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.collectionDate && data.resultDate) {
        const collection = new Date(data.collectionDate)
        const result = new Date(data.resultDate)
        return result >= collection
      }
      return true
    },
    {
      message: "Result date must be after or equal to collection date",
      path: ["resultDate"],
    }
  )

/**
 * Custom validator for date range filters
 * Ensures end date is after start date
 */
export const ValidateDateRange = z
  .object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate)
        const end = new Date(data.endDate)
        return end >= start
      }
      return true
    },
    {
      message: "End date must be after or equal to start date",
      path: ["endDate"],
    }
  )

/**
 * Custom validator for status transitions
 * Ensures valid status transitions
 */
export const ValidateStatusTransition = z
  .object({
    currentStatus: LabOrderStatusSchema,
    newStatus: LabOrderStatusSchema,
  })
  .refine(
    (data) => {
      const validTransitions: Record<string, string[]> = {
        pending: ["collected", "cancelled"],
        collected: ["processing", "cancelled"],
        processing: ["completed", "rejected"],
        completed: [],
        cancelled: [],
        rejected: [],
      }

      const allowedStatuses = validTransitions[data.currentStatus] || []
      return allowedStatuses.includes(data.newStatus)
    },
    {
      message: "Invalid status transition",
      path: ["newStatus"],
    }
  )
