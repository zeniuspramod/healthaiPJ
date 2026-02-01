/**
 * Common Validation Schemas
 *
 * Shared validation schemas used across multiple features
 * Following DRY principle - single source of truth for common validators
 */

import { z } from "zod"

// ============================================================================
// SECTION 1: COMMON FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Email validation schema
 * Used across: Patient, Staff, and other user-related validations
 */
export const EmailSchema = z.string().email("Invalid email address").toLowerCase().trim()

/**
 * Phone validation schema
 * Supports international phone numbers
 * Used across: Patient, Staff, Emergency contacts
 */
export const PhoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
  .trim()

/**
 * Name validation schema
 * Used for: First name, Last name, Emergency contact names
 */
export const NameSchema = z.string().min(1, "Name is required").max(255, "Name must be less than 255 characters").trim()

/**
 * UUID validation schema
 * Used for: All ID fields that are UUIDs
 */
export const UUIDSchema = z.string().uuid("Invalid ID format")

/**
 * Date validation schema
 * Accepts both string (ISO format) and Date objects
 */
export const DateSchema = z.string().datetime("Invalid date format").or(z.date())

/**
 * Date of Birth validation schema
 * Ensures date is in the past
 */
export const DateOfBirthSchema = z
  .string()
  .datetime("Invalid date format")
  .or(z.date())
  .refine((date) => {
    const dob = typeof date === "string" ? new Date(date) : date
    return dob < new Date()
  }, "Date of birth must be in the past")

/**
 * Gender validation schema
 * Standard gender options
 */
export const GenderSchema = z.enum(["male", "female", "other"], {
  message: "Invalid gender",
})

/**
 * Blood Type validation schema
 * Standard blood type options
 */
export const BloodTypeSchema = z
  .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], {
    message: "Invalid blood type",
  })
  .optional()

/**
 * Address validation schema
 * Basic address string validation
 */
export const AddressSchema = z
  .string()
  .min(1, "Address is required")
  .max(500, "Address must be less than 500 characters")
  .trim()

/**
 * Positive number validation schema
 * Used for: Prices, quantities, fees
 */
export const PositiveNumberSchema = z.number().positive("Must be a positive number")

/**
 * Non-negative number validation schema
 * Used for: Counts, ages, durations
 */
export const NonNegativeNumberSchema = z.number().nonnegative("Must be a non-negative number")

/**
 * Required string validation schema
 * Generic required string field
 */
export const RequiredStringSchema = z.string().min(1, "This field is required").trim()

/**
 * Optional string validation schema
 * Generic optional string field
 */
export const OptionalStringSchema = z.string().trim().optional()

/**
 * URL validation schema
 * Used for: File URLs, external links
 */
export const URLSchema = z.string().url("Invalid URL format")

/**
 * Status enum validation schema
 * Common status values across entities
 */
export const StatusSchema = z.enum(["active", "inactive", "pending", "completed", "cancelled"], {
  message: "Invalid status",
})

/**
 * Priority enum validation schema
 * Common priority values
 */
export const PrioritySchema = z.enum(["low", "normal", "high", "urgent", "emergency"], {
  message: "Invalid priority",
})

// ============================================================================
// SECTION 2: PAGINATION AND FILTERING SCHEMAS
// ============================================================================

/**
 * Pagination parameters schema
 * Used across all list endpoints
 */
export const PaginationSchema = z.object({
  page: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive())
    .optional()
    .default("1"),
  pageSize: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100))
    .optional()
    .default("10"),
})

/**
 * Search query schema
 * Used for search functionality
 */
export const SearchSchema = z.object({
  search: z.string().trim().optional(),
})

/**
 * Date range filter schema
 * Used for filtering by date ranges
 */
export const DateRangeSchema = z
  .object({
    startDate: DateSchema.optional(),
    endDate: DateSchema.optional(),
  })
  .refine((data) => {
    if (data.startDate && data.endDate) {
      const start = typeof data.startDate === "string" ? new Date(data.startDate) : data.startDate
      const end = typeof data.endDate === "string" ? new Date(data.endDate) : data.endDate
      return start <= end
    }
    return true
  }, "Start date must be before or equal to end date")

// ============================================================================
// SECTION 3: VALIDATION HELPER FUNCTIONS
// ============================================================================

/**
 * Validate if a string is a valid phone number
 */
export function isValidPhone(phone: string): boolean {
  return /^\+?[1-9]\d{1,14}$/.test(phone)
}

/**
 * Validate if a string is a valid email
 */
export function isValidEmail(email: string): boolean {
  return z.string().email().safeParse(email).success
}

/**
 * Validate if a string is a valid UUID
 */
export function isValidUUID(id: string): boolean {
  return z.string().uuid().safeParse(id).success
}

/**
 * Sanitize string input (trim and remove extra spaces)
 */
export function sanitizeString(input: string): string {
  return input.trim().replace(/\s+/g, " ")
}

/**
 * Parse and validate date string
 */
export function parseDate(dateString: string): Date | null {
  try {
    const date = new Date(dateString)
    return isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}
