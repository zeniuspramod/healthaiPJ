/**
 * Pharmacy Validation Schema
 *
 * Validation schemas for PrescriptionOrder model operations
 * Following template structure from documentation/templates/validation-template.ts
 */

import { z } from "zod"
import {
  UUIDSchema,
  DateSchema,
  RequiredStringSchema,
  OptionalStringSchema,
  PositiveNumberSchema,
  NonNegativeNumberSchema,
} from "./common"

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Pharmacy-specific field validators
 */

// Date fields (alias for consistency)
export const DateTimeSchema = DateSchema

// Medication Code
export const MedicationCodeSchema = z
  .string()
  .min(1, "Medication code is required")
  .max(50, "Medication code must be less than 50 characters")

// Medication Name
export const MedicationNameSchema = z
  .string()
  .min(1, "Medication name is required")
  .max(255, "Medication name must be less than 255 characters")

// Dosage
export const DosageSchema = z.string().min(1, "Dosage is required").max(100, "Dosage must be less than 100 characters")

// Frequency
export const FrequencySchema = z
  .string()
  .min(1, "Frequency is required")
  .max(100, "Frequency must be less than 100 characters")

// Duration
export const DurationSchema = z
  .string()
  .min(1, "Duration is required")
  .max(100, "Duration must be less than 100 characters")

// Quantity
export const QuantitySchema = z.number().int("Quantity must be an integer").positive("Quantity must be positive")

// Refills
export const RefillsSchema = z
  .number()
  .int("Refills must be an integer")
  .min(0, "Refills cannot be negative")
  .default(0)

// Prescription Status
export const PrescriptionStatusSchema = z.enum(
  ["pending", "approved", "dispensed", "completed", "cancelled", "rejected"],
  {
    message: "Invalid prescription status",
  }
)

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new Prescription Order
 *
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const CreatePrescriptionOrderSchema = z.object({
  // Required fields
  patientId: UUIDSchema,
  doctorId: UUIDSchema,
  medicationCode: MedicationCodeSchema,
  medicationName: MedicationNameSchema,
  dosage: DosageSchema,
  frequency: FrequencySchema,
  duration: DurationSchema,
  quantity: QuantitySchema,
  instructions: z.string().min(1, "Instructions are required"),
  status: PrescriptionStatusSchema,

  // Optional fields
  medicationId: UUIDSchema.optional(),
  refills: RefillsSchema,
  prescribedDate: DateTimeSchema.optional(),
  dispensedDate: DateTimeSchema.optional(),
  dispensedBy: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type CreatePrescriptionOrderInput = z.infer<typeof CreatePrescriptionOrderSchema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a Prescription Order
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdatePrescriptionOrderSchema = z.object({
  // All fields optional for partial updates
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  medicationCode: MedicationCodeSchema.optional(),
  medicationName: MedicationNameSchema.optional(),
  medicationId: UUIDSchema.optional(),
  dosage: DosageSchema.optional(),
  frequency: FrequencySchema.optional(),
  duration: DurationSchema.optional(),
  quantity: QuantitySchema.optional(),
  refills: RefillsSchema.optional(),
  instructions: z.string().min(1, "Instructions are required").optional(),
  status: PrescriptionStatusSchema.optional(),
  prescribedDate: DateTimeSchema.optional(),
  dispensedDate: DateTimeSchema.optional(),
  dispensedBy: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type UpdatePrescriptionOrderInput = z.infer<typeof UpdatePrescriptionOrderSchema>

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
export const PrescriptionOrderFiltersSchema = z.object({
  // Search
  search: z.string().optional(),

  // Filters
  patientId: UUIDSchema.optional(),
  doctorId: UUIDSchema.optional(),
  status: PrescriptionStatusSchema.optional(),
  medicationId: UUIDSchema.optional(),
  medicationCode: z.string().optional(),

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
  sortBy: z.enum(["createdAt", "updatedAt", "prescribedDate", "status"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type PrescriptionOrderFilters = z.infer<typeof PrescriptionOrderFiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

/**
 * Schema for dispensing a prescription
 */
export const DispensePrescriptionSchema = z.object({
  prescriptionId: UUIDSchema,
  dispensedBy: z.string().min(1, "Dispenser name is required"),
  dispensedDate: DateTimeSchema,
  notes: z.string().optional(),
})

/**
 * Schema for bulk prescription creation
 */
export const BulkPrescriptionSchema = z.object({
  patientId: UUIDSchema,
  doctorId: UUIDSchema,
  prescriptions: z
    .array(
      z.object({
        medicationCode: MedicationCodeSchema,
        medicationName: MedicationNameSchema,
        dosage: DosageSchema,
        frequency: FrequencySchema,
        duration: DurationSchema,
        quantity: QuantitySchema,
        instructions: z.string().min(1, "Instructions are required"),
        refills: RefillsSchema,
      })
    )
    .min(1, "At least one prescription is required"),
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
 * Custom validator for prescribed date validation
 * Ensures prescribed date is not in the future
 */
export const ValidatePrescribedDate = z
  .object({
    prescribedDate: DateTimeSchema,
  })
  .refine(
    (data) => {
      const prescribedDate = new Date(data.prescribedDate)
      return prescribedDate <= new Date()
    },
    {
      message: "Prescribed date cannot be in the future",
      path: ["prescribedDate"],
    }
  )

/**
 * Custom validator for dispensed date
 * Ensures dispensed date is after prescribed date
 */
export const ValidateDispensedDate = z
  .object({
    prescribedDate: DateTimeSchema,
    dispensedDate: DateTimeSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.dispensedDate) {
        const prescribed = new Date(data.prescribedDate)
        const dispensed = new Date(data.dispensedDate)
        return dispensed >= prescribed
      }
      return true
    },
    {
      message: "Dispensed date must be after or equal to prescribed date",
      path: ["dispensedDate"],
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
    currentStatus: PrescriptionStatusSchema,
    newStatus: PrescriptionStatusSchema,
  })
  .refine(
    (data) => {
      const validTransitions: Record<string, string[]> = {
        pending: ["approved", "cancelled", "rejected"],
        approved: ["dispensed", "cancelled"],
        dispensed: ["completed"],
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

/**
 * Custom validator for refills
 * Ensures refills are reasonable
 */
export const ValidateRefills = z
  .object({
    refills: RefillsSchema,
  })
  .refine(
    (data) => {
      // Maximum 12 refills (1 year of monthly refills)
      return data.refills <= 12
    },
    {
      message: "Refills cannot exceed 12",
      path: ["refills"],
    }
  )
