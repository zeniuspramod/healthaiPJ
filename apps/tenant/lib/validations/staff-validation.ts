/**
 * Staff Validation Schema
 *
 * Validation schemas for User (Staff) model operations
 * Following template structure from documentation/templates/validation-template.ts
 */

import { z } from "zod"
import {
  EmailSchema,
  PhoneSchema,
  NameSchema,
  DateOfBirthSchema,
  AddressSchema,
  PositiveNumberSchema,
  NonNegativeNumberSchema,
} from "./common"

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Staff-specific field validators
 */

// Role
export const RoleSchema = z.enum(["admin", "doctor", "nurse", "receptionist", "patient", "surgeon"], {
  message: "Invalid role",
})

// Consultation Fee
export const ConsultationFeeSchema = PositiveNumberSchema.optional()

// Slot Duration
export const SlotDurationSchema = z
  .number()
  .int("Slot duration must be an integer")
  .positive("Slot duration must be positive")
  .default(30)

// Buffer Time
export const BufferTimeSchema = z
  .number()
  .int("Buffer time must be an integer")
  .min(0, "Buffer time cannot be negative")
  .default(0)

// Max Daily Appointments
export const MaxDailyAppointmentsSchema = z
  .number()
  .int("Max daily appointments must be an integer")
  .positive("Max daily appointments must be positive")
  .optional()

// Re-export common schemas for convenience
export { EmailSchema, PhoneSchema, NameSchema, DateOfBirthSchema, AddressSchema }

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new Staff member (User)
 *
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const CreateStaffSchema = z.object({
  // Required fields
  email: EmailSchema,
  firstName: NameSchema,
  lastName: NameSchema,
  role: RoleSchema,
  phone: PhoneSchema,

  // Optional fields
  patientId: z.string().optional(), // Links to Patient record if role is 'patient'
  avatar: z.string().url("Invalid avatar URL").optional(),
  isActive: z.boolean().default(true),

  // Doctor-specific fields
  consultationFee: ConsultationFeeSchema,
  slotDuration: SlotDurationSchema,
  bufferTime: BufferTimeSchema,
  maxDailyAppointments: MaxDailyAppointmentsSchema,
})

/**
 * Infer TypeScript type from schema
 */
export type CreateStaffInput = z.infer<typeof CreateStaffSchema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a Staff member (User)
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdateStaffSchema = z.object({
  // All fields optional for partial updates
  email: EmailSchema.optional(),
  firstName: NameSchema.optional(),
  lastName: NameSchema.optional(),
  role: RoleSchema.optional(),
  phone: PhoneSchema.optional(),
  patientId: z.string().optional(),
  avatar: z.string().url("Invalid avatar URL").optional(),
  isActive: z.boolean().optional(),

  // Doctor-specific fields
  consultationFee: ConsultationFeeSchema,
  slotDuration: SlotDurationSchema.optional(),
  bufferTime: BufferTimeSchema.optional(),
  maxDailyAppointments: MaxDailyAppointmentsSchema,
})

/**
 * Infer TypeScript type from schema
 */
export type UpdateStaffInput = z.infer<typeof UpdateStaffSchema>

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
export const StaffFiltersSchema = z.object({
  // Search
  search: z.string().optional(),

  // Filters
  role: RoleSchema.optional(),
  isActive: z
    .string()
    .transform((val) => val === "true")
    .pipe(z.boolean())
    .optional(),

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
  sortBy: z.enum(["createdAt", "updatedAt", "firstName", "lastName", "email", "role"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type StaffFilters = z.infer<typeof StaffFiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

// No nested schemas needed for Staff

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
 * Custom validator for doctor-specific fields
 * Ensures doctor role has required fields
 */
export const ValidateDoctorFields = z
  .object({
    role: RoleSchema,
    consultationFee: ConsultationFeeSchema,
    slotDuration: SlotDurationSchema,
  })
  .refine(
    (data) => {
      // If role is doctor, consultationFee should be provided
      if (data.role === "doctor" && !data.consultationFee) {
        return false
      }
      return true
    },
    {
      message: "Consultation fee is required for doctors",
      path: ["consultationFee"],
    }
  )
