/**
 * Patient Contract
 * Location: apps/hospital/services/patients/patient.contract.ts
 *
 * Defines Zod schemas and TypeScript types for the Patient domain.
 * Single source of truth for request/response shapes.
 * All validations follow India-specific requirements (DISHA, DPDP, UIDAI).
 *
 * @module PatientContract
 */

import { z } from "zod";

// =============================================================================
// INDIA-SPECIFIC VALIDATORS
// =============================================================================

/** Indian mobile number: 10 digits starting with 6-9 */
const indianPhoneSchema = z
  .string()
  .regex(
    /^[6-9]\d{9}$/,
    "Invalid Indian mobile number. Must be 10 digits starting with 6-9",
  );

/** Aadhaar number: exactly 12 digits */
const aadhaarSchema = z
  .string()
  .regex(/^\d{12}$/, "Invalid Aadhaar format. Must be 12 digits");

/** ABHA ID: exactly 14 digits */
const abhaSchema = z
  .string()
  .regex(/^\d{14}$/, "Invalid ABHA format. Must be 14 digits");

/** Indian pincode: exactly 6 digits */
const pincodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Invalid pincode format. Must be 6 digits");

// =============================================================================
// ENUMS
// =============================================================================

/** Supported gender values aligned with Prisma Gender enum */
const genderEnum = z.enum(["male", "female", "other"]);

/** Marital status options */
const maritalStatusEnum = z.enum(["single", "married", "divorced", "widowed"]);

/** Patient type classification for workflows and pricing */
const patientTypeEnum = z.enum([
  "general",
  "vip",
  "staff",
  "corporate",
  "insurance",
  "government",
]);

/** Registration mode determines required fields and defaults */
const registrationModeEnum = z.enum(["quick", "comprehensive", "emergency"]);

/** Patient record status */
const patientStatusEnum = z.enum(["ACTIVE", "INACTIVE"]);

/** Sortable fields for patient listing */
const sortByEnum = z.enum([
  "firstName",
  "lastName",
  "registrationNumber",
  "createdAt",
  "updatedAt",
]);

// =============================================================================
// CREATE SCHEMA
// =============================================================================

/**
 * Patient creation request schema
 *
 * Validates all fields for patient registration across all modes
 * (quick, comprehensive, emergency). India-specific validations applied.
 *
 * @schema
 */
export const createPatientRequestSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50).trim(),
  middleName: z.string().max(50).trim().optional(),
  lastName: z.string().min(1, "Last name is required").max(50).trim(),
  dateOfBirth: z.coerce.date(),
  gender: genderEnum,
  bloodGroup: z.string().max(5).optional(),
  maritalStatus: maritalStatusEnum.optional(),
  aadhaarNumber: aadhaarSchema.optional(),
  abhaId: abhaSchema.optional(),
  abhaAddress: z.string().max(100).optional(),
  phone: indianPhoneSchema,
  alternatePhone: indianPhoneSchema.optional(),
  email: z.string().email("Invalid email address").optional(),
  whatsappNumber: indianPhoneSchema.optional(),
  address: z
    .string()
    .min(10, "Address must be at least 10 characters")
    .max(200),
  city: z.string().min(2, "City must be at least 2 characters").max(50),
  state: z.string().min(2, "State must be at least 2 characters").max(50),
  pincode: pincodeSchema,
  country: z.string().max(50).default("India"),
  allowWhatsApp: z.boolean().optional().default(true),
  allowSMS: z.boolean().optional().default(true),
  allowEmail: z.boolean().optional().default(true),
  primaryLanguage: z.string().max(10).default("en"),
  allergies: z.string().max(1000).optional(),
  chronicConditions: z.string().max(1000).optional(),
  currentMedications: z.string().max(1000).optional(),
  patientType: patientTypeEnum.default("general"),
  registrationMode: registrationModeEnum,
});

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

/**
 * Patient update request schema
 *
 * All fields optional for partial updates. Registration mode is omitted
 * since it is only set during creation.
 *
 * @schema
 */
export const updatePatientRequestSchema = createPatientRequestSchema
  .omit({ registrationMode: true })
  .partial();

/**
 * Profile enhancement request schema
 *
 * Extends the update schema with an `updatedAt` field for optimistic
 * locking (concurrent edit prevention). The client must send the
 * `updatedAt` timestamp it last read; the server rejects the request
 * with 409 Conflict if the record has been modified since.
 *
 * @schema
 */
export const enhancePatientRequestSchema = updatePatientRequestSchema.extend({
  updatedAt: z.coerce.date({
    required_error: "updatedAt is required for concurrent edit prevention",
  }),
});

// =============================================================================
// WHATSAPP CONSENT SCHEMA
// =============================================================================

/**
 * WhatsApp consent update request schema
 *
 * Validates consent toggle and optional WhatsApp number override.
 * When `allowWhatsApp` is true and no `whatsappNumber` is provided,
 * the service defaults to the patient's phone number.
 *
 * @schema
 */
export const whatsAppConsentSchema = z.object({
  allowWhatsApp: z.boolean(),
  whatsappNumber: indianPhoneSchema.optional(),
});

// =============================================================================
// QUERY SCHEMA
// =============================================================================

/**
 * Patient query schema with pagination, sorting, and filtering
 *
 * Supports search by free text, phone, registration number, Aadhaar,
 * patient type, and status with configurable pagination and sort order.
 *
 * @schema
 */
export const queryPatientSchema = z.object({
  search: z.string().max(100).optional(),
  phone: indianPhoneSchema.optional(),
  registrationNumber: z.string().max(50).optional(),
  aadhaarNumber: aadhaarSchema.optional(),
  patientType: patientTypeEnum.optional(),
  status: patientStatusEnum.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: sortByEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

// =============================================================================
// DUPLICATE CHECK SCHEMA
// =============================================================================

/**
 * Duplicate check request schema
 *
 * Validates the phone number used to check for existing patients
 * before creating a new record.
 *
 * @schema
 */
export const checkDuplicateRequestSchema = z.object({
  phone: indianPhoneSchema,
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Patient response schema
 *
 * Shape of a single patient record returned from API endpoints.
 * Sensitive fields (Aadhaar) are returned in masked format only.
 *
 * @schema
 */
export const patientResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  registrationNumber: z.string().nullable(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  lastName: z.string(),
  dateOfBirth: z.coerce.date(),
  gender: genderEnum,
  bloodGroup: z.string().nullable(),
  maritalStatus: z.string().nullable(),
  phone: z.string(),
  alternatePhone: z.string().nullable(),
  email: z.string().nullable(),
  whatsappNumber: z.string().nullable(),
  allowWhatsApp: z.boolean(),
  allowSMS: z.boolean(),
  allowEmail: z.boolean(),
  primaryLanguage: z.string(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
  country: z.string(),
  aadhaarMasked: z.string().nullable(),
  abhaId: z.string().nullable(),
  abhaAddress: z.string().nullable(),
  allergies: z.string().nullable(),
  chronicConditions: z.string().nullable(),
  currentMedications: z.string().nullable(),
  patientType: z.string(),
  profileCompleteness: z.record(z.string(), z.number()),
  status: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

/**
 * Patient list response with pagination metadata
 *
 * @schema
 */
export const patientListResponseSchema = z.object({
  data: z.array(patientResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreatePatientRequest = z.infer<typeof createPatientRequestSchema>;
export type UpdatePatientRequest = z.infer<typeof updatePatientRequestSchema>;
export type EnhancePatientRequest = z.infer<typeof enhancePatientRequestSchema>;
export type WhatsAppConsentRequest = z.infer<typeof whatsAppConsentSchema>;
export type QueryPatientParams = z.infer<typeof queryPatientSchema>;
export type CheckDuplicateRequest = z.infer<typeof checkDuplicateRequestSchema>;
export type PatientResponse = z.infer<typeof patientResponseSchema>;
export type PatientListResponse = z.infer<typeof patientListResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates and parses patient creation request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated creation request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateCreatePatientRequest(req.body)
 * ```
 */
export function validateCreatePatientRequest(
  data: unknown,
): CreatePatientRequest {
  return createPatientRequestSchema.parse(data);
}

/**
 * Validates and parses patient update request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated update request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateUpdatePatientRequest(req.body)
 * ```
 */
export function validateUpdatePatientRequest(
  data: unknown,
): UpdatePatientRequest {
  return updatePatientRequestSchema.parse(data);
}

/**
 * Validates and parses patient query parameters
 *
 * @param data - Raw query parameters to validate
 * @returns Parsed and validated query parameters with defaults
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const params = validateQueryPatientParams(req.query)
 * ```
 */
export function validateQueryPatientParams(data: unknown): QueryPatientParams {
  return queryPatientSchema.parse(data);
}

/**
 * Validates and parses duplicate check request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated duplicate check request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateCheckDuplicateRequest(req.body)
 * ```
 */
export function validateCheckDuplicateRequest(
  data: unknown,
): CheckDuplicateRequest {
  return checkDuplicateRequestSchema.parse(data);
}

/**
 * Validates and parses profile enhancement request data
 *
 * Includes `updatedAt` for optimistic locking (concurrent edit prevention).
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated enhancement request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateEnhancePatientRequest(req.body)
 * ```
 */
export function validateEnhancePatientRequest(
  data: unknown,
): EnhancePatientRequest {
  return enhancePatientRequestSchema.parse(data);
}

/**
 * Validates and parses WhatsApp consent update request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated WhatsApp consent request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateWhatsAppConsentRequest(req.body)
 * ```
 */
export function validateWhatsAppConsentRequest(
  data: unknown,
): WhatsAppConsentRequest {
  return whatsAppConsentSchema.parse(data);
}
