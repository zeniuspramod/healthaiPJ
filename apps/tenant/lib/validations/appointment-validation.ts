/**
 * Appointment Validation Schema
 *
 * Validation schemas for Appointment model operations
 * Following template structure from documentation/templates/validation-template.ts
 */

import { z } from "zod"
import { UUIDSchema, DateSchema, RequiredStringSchema, OptionalStringSchema, NonNegativeNumberSchema } from "./common"

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Appointment-specific field validators
 */

// Date fields (alias for consistency)
export const DateTimeSchema = DateSchema

// Duration (in minutes)
export const DurationSchema = z.number().int("Duration must be an integer").positive("Duration must be positive")

// Appointment Type
export const AppointmentTypeSchema = z.enum(
  ["consultation", "follow-up", "emergency", "routine", "telehealth", "surgery", "diagnostic"],
  {
    message: "Invalid appointment type",
  }
)

// Appointment Status
export const AppointmentStatusSchema = z.enum(
  ["scheduled", "confirmed", "in-progress", "completed", "cancelled", "no-show", "rescheduled"],
  {
    message: "Invalid appointment status",
  }
)

// Payment Status
export const PaymentStatusSchema = z.enum(["pending", "partial", "paid"], {
  message: "Invalid payment status",
})

// Buffer Time
export const BufferTimeSchema = z
  .number()
  .int("Buffer time must be an integer")
  .min(0, "Buffer time cannot be negative")
  .default(0)

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new Appointment
 *
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const CreateAppointmentSchema = z.object({
  // Required fields
  patientId: UUIDSchema,
  doctorId: UUIDSchema,
  appointmentDate: DateTimeSchema,
  duration: DurationSchema,
  type: AppointmentTypeSchema,
  status: AppointmentStatusSchema,
  reasonForVisit: z.string().min(1, "Reason for visit is required"),

  // Optional fields
  notes: z.string().optional(),
  roomNumber: z.string().optional(),
  cancellationNotes: z.string().optional(),
  reminderSent: z.boolean().default(false),
  reminderSentAt: DateTimeSchema.optional(),
  checkInTime: DateTimeSchema.optional(),
  checkOutTime: DateTimeSchema.optional(),
  metadata: z.any().optional(), // JSON field

  // Appointment Scheduling Enhancement
  slotId: z.string().optional(),
  paymentStatus: PaymentStatusSchema.default("pending"),
  paymentRequired: z.boolean().default(true),
  bufferTimeAfter: BufferTimeSchema,
})

/**
 * Infer TypeScript type from schema
 */
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating an Appointment
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdateAppointmentSchema = z.object({
  // All fields optional for partial updates
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  appointmentDate: DateTimeSchema.optional(),
  duration: DurationSchema.optional(),
  type: AppointmentTypeSchema.optional(),
  status: AppointmentStatusSchema.optional(),
  reasonForVisit: z.string().min(1, "Reason for visit is required").optional(),
  notes: z.string().optional(),
  roomNumber: z.string().optional(),
  cancellationNotes: z.string().optional(),
  reminderSent: z.boolean().optional(),
  reminderSentAt: DateTimeSchema.optional(),
  checkInTime: DateTimeSchema.optional(),
  checkOutTime: DateTimeSchema.optional(),
  metadata: z.any().optional(),
  slotId: z.string().optional(),
  paymentStatus: PaymentStatusSchema.optional(),
  paymentRequired: z.boolean().optional(),
  bufferTimeAfter: BufferTimeSchema.optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentSchema>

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
export const AppointmentFiltersSchema = z.object({
  // Search
  search: z.string().optional(),

  // Filters
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  status: AppointmentStatusSchema.optional(),
  type: AppointmentTypeSchema.optional(),
  paymentStatus: PaymentStatusSchema.optional(),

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
  sortBy: z.enum(["createdAt", "updatedAt", "appointmentDate", "status"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type AppointmentFilters = z.infer<typeof AppointmentFiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

// No nested schemas needed for Appointment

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
 * Custom validator for appointment date validation
 * Ensures appointment is not in the past
 */
export const ValidateAppointmentDate = z
  .object({
    appointmentDate: DateTimeSchema,
  })
  .refine(
    (data) => {
      const appointmentDate = new Date(data.appointmentDate)
      const now = new Date()
      // Allow appointments scheduled for today or future
      return appointmentDate >= new Date(now.setHours(0, 0, 0, 0))
    },
    {
      message: "Appointment date cannot be in the past",
      path: ["appointmentDate"],
    }
  )

/**
 * Custom validator for check-in/check-out times
 * Ensures check-out time is after check-in time
 */
export const ValidateCheckInOut = z
  .object({
    checkInTime: DateTimeSchema.optional(),
    checkOutTime: DateTimeSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.checkInTime && data.checkOutTime) {
        const checkIn = new Date(data.checkInTime)
        const checkOut = new Date(data.checkOutTime)
        return checkOut > checkIn
      }
      return true
    },
    {
      message: "Check-out time must be after check-in time",
      path: ["checkOutTime"],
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
