/**
 * Patient Validation Schema
 *
 * Validation schemas for Patient model operations
 * Following template structure from documentation/templates/validation-template.ts
 */

import { z } from "zod"
import {
  EmailSchema,
  PhoneSchema,
  NameSchema,
  DateOfBirthSchema,
  GenderSchema,
  BloodTypeSchema,
  AddressSchema,
  RequiredStringSchema,
  OptionalStringSchema,
  SearchSchema,
  PaginationSchema,
} from "./common"

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Patient-specific field validators
 */

// MRN (Medical Record Number)
export const MRNSchema = z
  .string()
  .min(1, "Medical Record Number is required")
  .max(50, "MRN must be less than 50 characters")

// Re-export common schemas for convenience
export { EmailSchema, PhoneSchema, NameSchema, DateOfBirthSchema, GenderSchema, BloodTypeSchema }

// Communication Method
export const CommunicationMethodSchema = z
  .enum(["email", "phone", "sms", "whatsapp"], {
    message: "Invalid communication method",
  })
  .optional()

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new Patient
 *
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const CreatePatientSchema = z.object({
  // Required fields
  mrn: MRNSchema,
  firstName: NameSchema,
  lastName: NameSchema,
  dateOfBirth: DateOfBirthSchema,
  gender: GenderSchema,
  email: EmailSchema,
  phone: PhoneSchema,
  address: z.string().min(1, "Address is required"),
  emergencyContactName: NameSchema,
  emergencyContactRelationship: z.string().min(1, "Emergency contact relationship is required"),
  emergencyContactPhone: PhoneSchema,

  // Optional fields
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  zipCode: z.string().optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
  insuranceGroupNumber: z.string().optional(),
  bloodType: BloodTypeSchema,
  allergies: z.array(z.string()).default([]),
  familyHistory: z.any().optional(), // JSON field
  primaryLanguage: z.string().optional(),
  photoUrl: z.string().url("Invalid photo URL").optional(),
  advanceDirectives: z.string().optional(),
  preferredCommunicationMethod: CommunicationMethodSchema,
  communicationChannel: z.string().optional(),

  // Indian Healthcare Standards
  abhaId: z.string().optional(),
  abhaAddress: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type CreatePatientInput = z.infer<typeof CreatePatientSchema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a Patient
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdatePatientSchema = z.object({
  // All fields optional for partial updates
  mrn: MRNSchema.optional(),
  firstName: NameSchema.optional(),
  lastName: NameSchema.optional(),
  dateOfBirth: DateOfBirthSchema.optional(),
  gender: GenderSchema.optional(),
  email: EmailSchema.optional(),
  phone: PhoneSchema.optional(),
  address: z.string().min(1, "Address is required").optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  zipCode: z.string().optional(),
  emergencyContactName: NameSchema.optional(),
  emergencyContactRelationship: z.string().min(1, "Emergency contact relationship is required").optional(),
  emergencyContactPhone: PhoneSchema.optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
  insuranceGroupNumber: z.string().optional(),
  bloodType: BloodTypeSchema,
  allergies: z.array(z.string()).optional(),
  familyHistory: z.any().optional(),
  primaryLanguage: z.string().optional(),
  photoUrl: z.string().url("Invalid photo URL").optional(),
  advanceDirectives: z.string().optional(),
  preferredCommunicationMethod: CommunicationMethodSchema,
  communicationChannel: z.string().optional(),
  abhaId: z.string().optional(),
  abhaAddress: z.string().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>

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
export const PatientFiltersSchema = z.object({
  // Search
  search: z.string().optional(),

  // Filters
  gender: GenderSchema.optional(),
  bloodType: BloodTypeSchema,
  city: z.string().optional(),
  state: z.string().optional(),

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
  sortBy: z.enum(["createdAt", "updatedAt", "firstName", "lastName", "mrn"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type PatientFilters = z.infer<typeof PatientFiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

// No nested schemas needed for Patient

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
 * Custom validator for age validation
 * Ensures patient is not born in the future
 */
export const ValidateDateOfBirth = z
  .object({
    dateOfBirth: DateOfBirthSchema,
  })
  .refine(
    (data) => {
      const dob = new Date(data.dateOfBirth)
      return dob <= new Date()
    },
    {
      message: "Date of birth cannot be in the future",
      path: ["dateOfBirth"],
    }
  )
