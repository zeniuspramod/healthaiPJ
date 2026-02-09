/**
 * Hospital Config Contract
 * Location: apps/hospital/services/hospital-config/hospital-config.contract.ts
 * Requirements: 8.1-8.11
 *
 * Defines schemas and types for Hospital Configuration domain.
 * All validations follow India-specific requirements.
 */

import { z } from "zod";

// =============================================================================
// INDIA-SPECIFIC VALIDATORS
// =============================================================================

/** Indian mobile number: 10 digits starting with 6-9 */
export const indianPhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number")
  .optional()
  .nullable();

/** Indian pincode: 6 digits */
export const indianPincodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Invalid Indian pincode (must be 6 digits)")
  .optional()
  .nullable();

/** GSTIN: 15 character alphanumeric */
export const gstinSchema = z
  .string()
  .regex(
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
    "Invalid GSTIN format",
  )
  .optional()
  .nullable();

// =============================================================================
// ENUMS
// =============================================================================

export const hospitalTypeEnum = z.enum([
  "general",
  "specialty",
  "multi-specialty",
  "teaching",
]);

export const timezoneEnum = z.enum(["Asia/Kolkata", "UTC"]);

export const dateFormatEnum = z.enum([
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "YYYY-MM-DD",
]);

export const currencyEnum = z.enum(["INR", "USD"]);

// =============================================================================
// UPDATE SCHEMA (No create - TenantConfig is created during tenant provisioning)
// =============================================================================

export const updateHospitalConfigRequestSchema = z.object({
  // Branding
  tenantName: z.string().min(2).max(200).optional(),
  legalName: z.string().max(200).optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),

  // Contact Information
  addressLine1: z.string().max(200).optional().nullable(),
  addressLine2: z.string().max(200).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  postalCode: indianPincodeSchema,
  phone: indianPhoneSchema,
  email: z.string().email("Invalid email address").optional().nullable(),
  gstin: gstinSchema,

  // Operations
  timezone: timezoneEnum.optional(),
  workingHoursStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)")
    .optional(),
  workingHoursEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)")
    .optional(),
  appointmentDuration: z.coerce.number().int().min(5).max(120).optional(),

  // Localization
  currency: currencyEnum.optional(),
  dateFormat: dateFormatEnum.optional(),
  primaryLanguage: z.string().max(10).optional(),

  // Hospital Type
  hospitalType: hospitalTypeEnum.optional().nullable(),
  bedCapacity: z.coerce.number().int().min(0).optional().nullable(),

  // Facilities
  hasEmergency: z.boolean().optional(),
  hasICU: z.boolean().optional(),
  hasNICU: z.boolean().optional(),
  hasPICU: z.boolean().optional(),
  hasOperationTheater: z.boolean().optional(),
  hasLaboratory: z.boolean().optional(),
  hasPharmacy: z.boolean().optional(),
  hasRadiology: z.boolean().optional(),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const hospitalConfigResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  tenantName: z.string(),

  // Branding
  legalName: z.string().nullable(),
  logoUrl: z.string().nullable(),

  // Contact Information
  addressLine1: z.string().nullable(),
  addressLine2: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postalCode: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  gstin: z.string().nullable(),

  // Operations
  timezone: z.string(),
  workingHoursStart: z.string(),
  workingHoursEnd: z.string(),
  appointmentDuration: z.number(),

  // Localization
  currency: z.string(),
  dateFormat: z.string(),
  primaryLanguage: z.string(),

  // Hospital Type
  hospitalType: z.string().nullable(),
  bedCapacity: z.number().nullable(),

  // Facilities
  hasEmergency: z.boolean(),
  hasICU: z.boolean(),
  hasNICU: z.boolean(),
  hasPICU: z.boolean(),
  hasOperationTheater: z.boolean(),
  hasLaboratory: z.boolean(),
  hasPharmacy: z.boolean(),
  hasRadiology: z.boolean(),

  // Timestamps
  createdAt: z.date(),
  updatedAt: z.date(),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type UpdateHospitalConfigRequest = z.infer<
  typeof updateHospitalConfigRequestSchema
>;
export type HospitalConfigResponse = z.infer<
  typeof hospitalConfigResponseSchema
>;
export type HospitalType = z.infer<typeof hospitalTypeEnum>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateUpdateHospitalConfigRequest(
  data: unknown,
): UpdateHospitalConfigRequest {
  return updateHospitalConfigRequestSchema.parse(data);
}
