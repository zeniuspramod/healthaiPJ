/**
 * Hospital Portal - Contract Schema Template
 *
 * PURPOSE: Define the data contract for a domain entity
 * This is the SINGLE SOURCE OF TRUTH for request/response shapes
 *
 * PRINCIPLES:
 * - Contract-First: Define schemas BEFORE implementation
 * - Reusable: Schemas are composed and extended
 * - Validated: Runtime validation with Zod
 * - Typed: TypeScript types derived from schemas
 *
 * FILE NAMING: {domain}.contract.ts
 * LOCATION: packages/services/src/hospital/{domain}/{domain}.contract.ts
 * MAX LINES: 200
 */

import { z } from 'zod'

// ============================================================================
// SECTION 1: SHARED VALIDATORS (India-Specific)
// ============================================================================

/**
 * Indian mobile phone number validator
 * Format: 10 digits starting with 6, 7, 8, or 9
 */
export const indianPhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Invalid mobile number. Must be 10 digits starting with 6-9')

/**
 * Aadhaar number validator
 * Format: 12 digits
 */
export const aadhaarSchema = z
  .string()
  .regex(/^\d{12}$/, 'Invalid Aadhaar. Must be 12 digits')
  .optional()

/**
 * ABHA (Ayushman Bharat Health Account) validator
 * Format: 14 digits
 */
export const abhaSchema = z
  .string()
  .regex(/^\d{14}$/, 'Invalid ABHA. Must be 14 digits')
  .optional()

/**
 * Indian pincode validator
 * Format: 6 digits
 */
export const pincodeSchema = z
  .string()
  .regex(/^\d{6}$/, 'Invalid pincode. Must be 6 digits')

/**
 * GST number validator
 * Format: 22AAAAA0000A1Z5
 */
export const gstSchema = z
  .string()
  .regex(
    /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/,
    'Invalid GST number'
  )
  .optional()

/**
 * PAN number validator
 * Format: AAAAA0000A
 */
export const panSchema = z
  .string()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN number')
  .optional()

// ============================================================================
// SECTION 2: COMMON SCHEMAS
// ============================================================================

/**
 * Indian address schema
 */
export const addressSchema = z.object({
  line1: z.string().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  district: z.string().optional(),
  state: z.string().min(1, 'State is required'),
  pincode: pincodeSchema,
  country: z.string().default('India'),
})

/**
 * Pagination request schema
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

/**
 * Date range filter schema
 */
export const dateRangeSchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
})

/**
 * Sort order schema
 */
export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// SECTION 3: DOMAIN-SPECIFIC SCHEMAS
// Replace [Domain] with actual domain name (e.g., Patient, Appointment)
// ============================================================================

/**
 * [Domain] - Create Request Schema
 * Fields required to create a new [domain]
 */
export const create_Domain_RequestSchema = z.object({
  // Required fields
  // name: z.string().min(1, 'Name is required').max(100),
  // phone: indianPhoneSchema,

  // Optional fields
  // email: z.string().email('Invalid email').optional(),
  // aadhaar: aadhaarSchema,
  // abhaNumber: abhaSchema,

  // Nested objects
  // address: addressSchema.optional(),
})

/**
 * [Domain] - Update Request Schema
 * All fields optional for partial updates
 */
export const update_Domain_RequestSchema = create_Domain_RequestSchema.partial()

/**
 * [Domain] - Query/Filter Schema
 * Parameters for listing/searching [domain]s
 */
export const query_Domain_Schema = z
  .object({
    search: z.string().optional(),
    isActive: z.coerce.boolean().optional(),
    // Add domain-specific filters
    // status: z.enum(['active', 'inactive', 'pending']).optional(),
    // departmentId: z.string().uuid().optional(),
  })
  .merge(paginationSchema)
  .merge(dateRangeSchema)
  .merge(sortSchema)

/**
 * [Domain] - Response Schema
 * Shape of [domain] returned from API
 */
export const _Domain_ResponseSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string(),
  // Add all response fields
  // name: z.string(),
  // phone: z.string(),
  // email: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

/**
 * [Domain] - List Response Schema
 * Paginated list of [domain]s
 */
export const _Domain_ListResponseSchema = z.object({
  data: z.array(_Domain_ResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

// ============================================================================
// SECTION 4: TYPE EXPORTS (Derived from Schemas)
// ============================================================================

// Request types
export type Create_Domain_Request = z.infer<typeof create_Domain_RequestSchema>
export type Update_Domain_Request = z.infer<typeof update_Domain_RequestSchema>
export type Query_Domain_Params = z.infer<typeof query_Domain_Schema>

// Response types
export type _Domain_Response = z.infer<typeof _Domain_ResponseSchema>
export type _Domain_ListResponse = z.infer<typeof _Domain_ListResponseSchema>

// Common types
export type Address = z.infer<typeof addressSchema>
export type Pagination = z.infer<typeof paginationSchema>

// ============================================================================
// SECTION 5: VALIDATION HELPERS
// ============================================================================

/**
 * Validate create request
 * @throws ZodError if validation fails
 */
export function validateCreate_Domain_Request(data: unknown): Create_Domain_Request {
  return create_Domain_RequestSchema.parse(data)
}

/**
 * Validate update request
 * @throws ZodError if validation fails
 */
export function validateUpdate_Domain_Request(data: unknown): Update_Domain_Request {
  return update_Domain_RequestSchema.parse(data)
}

/**
 * Validate query parameters
 * @throws ZodError if validation fails
 */
export function validateQuery_Domain_Params(data: unknown): Query_Domain_Params {
  return query_Domain_Schema.parse(data)
}

/**
 * Safe validation (returns result object instead of throwing)
 */
export function safeValidateCreate_Domain_Request(data: unknown) {
  return create_Domain_RequestSchema.safeParse(data)
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [Domain] with actual domain name (e.g., Patient)
[ ] Replace _Domain_ with actual domain name in PascalCase
[ ] Define all required fields in create schema
[ ] Define all optional fields with proper defaults
[ ] Add domain-specific validators
[ ] Export all types
[ ] Keep file under 200 lines
[ ] Add JSDoc comments for complex fields
*/
