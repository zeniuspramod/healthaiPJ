/**
 * Emergency Contact Contract
 * Location: apps/hospital/services/emergency-contacts/emergency-contact.contract.ts
 *
 * Defines Zod schemas and TypeScript types for the Emergency Contact domain.
 * Single source of truth for request/response shapes.
 * Validates India-specific phone formats and priority requirements.
 *
 * @module EmergencyContactContract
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

// =============================================================================
// ENUMS
// =============================================================================

/** Supported relationship values for emergency contacts */
const relationshipEnum = z.enum([
  "father",
  "mother",
  "spouse",
  "child",
  "sibling",
  "friend",
  "guardian",
  "relative",
  "other",
]);

// =============================================================================
// CREATE SCHEMA
// =============================================================================

/**
 * Emergency contact creation request schema
 *
 * Validates required fields for adding an emergency contact to a patient.
 * Phone must be a valid Indian mobile number. Priority determines
 * contact order (1 = primary, required for IPD workflow).
 *
 * @schema
 */
export const createEmergencyContactSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).trim(),
  relationship: relationshipEnum,
  phone: indianPhoneSchema,
  alternatePhone: indianPhoneSchema.optional(),
  email: z.string().email("Invalid email address").optional(),
  whatsappNumber: indianPhoneSchema.optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(50).optional(),
  state: z.string().max(50).optional(),
  pincode: z
    .string()
    .regex(/^\d{6}$/, "Invalid pincode format")
    .optional(),
  priority: z.coerce.number().int().min(1).max(10).default(1),
  availableAlways: z.boolean().optional().default(true),
  availableFrom: z.string().max(10).optional(),
  availableTo: z.string().max(10).optional(),
});

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

/**
 * Emergency contact update request schema
 *
 * All fields optional for partial updates.
 *
 * @schema
 */
export const updateEmergencyContactSchema =
  createEmergencyContactSchema.partial();

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Emergency contact response schema
 *
 * Shape of a single emergency contact returned from API endpoints.
 *
 * @schema
 */
export const emergencyContactResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  patientId: z.string(),
  name: z.string(),
  relationship: z.string(),
  phone: z.string(),
  alternatePhone: z.string().nullable(),
  email: z.string().nullable(),
  whatsappNumber: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  pincode: z.string().nullable(),
  priority: z.number(),
  availableAlways: z.boolean(),
  availableFrom: z.string().nullable(),
  availableTo: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

/**
 * Emergency contact list response schema
 *
 * @schema
 */
export const emergencyContactListResponseSchema = z.object({
  data: z.array(emergencyContactResponseSchema),
  total: z.number(),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreateEmergencyContactRequest = z.infer<
  typeof createEmergencyContactSchema
>;
export type UpdateEmergencyContactRequest = z.infer<
  typeof updateEmergencyContactSchema
>;
export type EmergencyContactResponse = z.infer<
  typeof emergencyContactResponseSchema
>;
export type EmergencyContactListResponse = z.infer<
  typeof emergencyContactListResponseSchema
>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates and parses emergency contact creation request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated creation request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateCreateEmergencyContact(req.body)
 * ```
 */
export function validateCreateEmergencyContact(
  data: unknown,
): CreateEmergencyContactRequest {
  return createEmergencyContactSchema.parse(data);
}

/**
 * Validates and parses emergency contact update request data
 *
 * @param data - Raw input data to validate
 * @returns Parsed and validated update request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const validated = validateUpdateEmergencyContact(req.body)
 * ```
 */
export function validateUpdateEmergencyContact(
  data: unknown,
): UpdateEmergencyContactRequest {
  return updateEmergencyContactSchema.parse(data);
}
