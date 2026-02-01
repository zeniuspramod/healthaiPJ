/**
 * Branding Validation Schemas
 *
 * MANDATORY: Follows validation-template.ts structure
 *
 * Zod schemas for tenant branding configuration
 */

import { z } from "zod";

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * GSTIN format validator
 * Format: 2 digits (state code) + 5 letters (PAN) + 4 digits + 1 letter + 1 alphanumeric + Z + 1 alphanumeric
 * Example: 22AAAAA0000A1Z5
 */
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const GSTINSchema = z
  .string()
  .regex(gstinRegex, "Invalid GSTIN format. Example: 22AAAAA0000A1Z5");

/**
 * Postal code validator (6 digits for India)
 */
export const PostalCodeSchema = z
  .string()
  .regex(/^[0-9]{6}$/, "Postal code must be 6 digits");

/**
 * Phone number validator
 */
export const PhoneSchema = z
  .string()
  .min(10, "Phone number must be at least 10 digits")
  .max(15, "Phone number must not exceed 15 digits");

/**
 * Email validator
 */
export const EmailSchema = z.string().email("Invalid email format");

// ============================================================================
// SECTION 2: CREATE/UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating branding configuration
 *
 * Rules:
 * - All fields required except addressLine2
 * - GSTIN must match Indian tax format
 * - Postal code must be 6 digits
 * - Email must be valid format
 * - Phone must be 10-15 digits
 */
export const BrandingConfigSchema = z.object({
  legalName: z
    .string()
    .min(1, "Legal name is required")
    .max(200, "Legal name must be less than 200 characters"),

  addressLine1: z
    .string()
    .min(1, "Address line 1 is required")
    .max(200, "Address line 1 must be less than 200 characters"),

  addressLine2: z
    .string()
    .max(200, "Address line 2 must be less than 200 characters")
    .optional(),

  city: z
    .string()
    .min(1, "City is required")
    .max(100, "City must be less than 100 characters"),

  state: z
    .string()
    .min(1, "State is required")
    .max(100, "State must be less than 100 characters"),

  postalCode: PostalCodeSchema,

  gstin: GSTINSchema,

  phone: PhoneSchema,

  email: EmailSchema,
});

/**
 * Infer TypeScript type from schema
 */
export type BrandingConfigInput = z.infer<typeof BrandingConfigSchema>;

// ============================================================================
// SECTION 3: VALIDATION HELPER FUNCTIONS (Optional)
// ============================================================================

/**
 * Validate branding configuration data
 *
 * @param data - Data to validate
 * @returns Validation result
 */
export function validateBrandingConfig(data: unknown): {
  success: boolean;
  data?: BrandingConfigInput;
  error?: string;
} {
  const result = BrandingConfigSchema.safeParse(data);

  if (!result.success) {
    const errors = result.error.errors
      .map((e) => `${e.path.join(".")}: ${e.message}`)
      .join(", ");

    return {
      success: false,
      error: errors,
    };
  }

  return {
    success: true,
    data: result.data,
  };
}
