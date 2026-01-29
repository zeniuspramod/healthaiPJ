/**
 * MFA Validation Schemas
 *
 * Centralized validation schemas for Multi-Factor Authentication operations
 * Following validation-template.ts pattern
 *
 * Requirements:
 * - FR-3.3.1: Centralized validation
 * - FR-3.3.2: Comprehensive error messages
 */

import { z } from "zod";

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Identity ID field validator
 * Used for identifying the user during MFA verification
 * Expects CUID format
 */
export const IdentityIdSchema = z.string().cuid("Invalid identity ID");

/**
 * MFA token/code field validator
 * Used for verifying the 6-digit authentication code
 * Must be exactly 6 digits (numbers only)
 */
export const MfaTokenSchema = z
  .string()
  .length(6, "Authentication code must be 6 digits")
  .regex(/^\d+$/, "Authentication code must be numbers only");

/**
 * MFA method field validator
 * Used for specifying the MFA delivery method
 */
export const MfaMethodSchema = z.enum(["sms", "totp", "email"], {
  errorMap: () => ({ message: "Invalid MFA method" }),
});

// ============================================================================
// SECTION 2: MFA VERIFICATION SCHEMAS
// ============================================================================

/**
 * Schema for MFA verification request
 *
 * Validates identity ID and authentication code during MFA verification
 * Used when a user submits their 6-digit MFA code after login
 *
 * @property identityId - User's identity ID (CUID format)
 * @property token - 6-digit authentication code from SMS or authenticator app
 */
export const MfaVerifySchema = z.object({
  identityId: IdentityIdSchema,
  token: MfaTokenSchema,
});

/**
 * Infer TypeScript type from MFA verify schema
 */
export type MfaVerifyRequest = z.infer<typeof MfaVerifySchema>;

/**
 * Schema for MFA setup/enrollment request
 *
 * Validates identity ID and optional method preference
 * Used when a user wants to enable MFA on their account
 *
 * @property identityId - User's identity ID (CUID format)
 * @property method - Optional MFA method preference (sms, totp, email)
 */
export const MfaSetupSchema = z.object({
  identityId: IdentityIdSchema,
  method: MfaMethodSchema.optional(),
});

/**
 * Infer TypeScript type from MFA setup schema
 */
export type MfaSetupRequest = z.infer<typeof MfaSetupSchema>;

// ============================================================================
// SECTION 3: VALIDATION HELPER FUNCTIONS
// ============================================================================

/**
 * Validate request data against schema
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Validation result with typed data or error message
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);

  if (!result.success) {
    // Return the first error message for simplicity
    const firstError = result.error.errors[0];
    return {
      success: false,
      error: firstError.message,
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

/**
 * Validate and throw on error
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Validated and typed data
 * @throws Error if validation fails
 */
export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = validateRequest(schema, data);

  if (!result.success) {
    throw new Error(`Validation error: ${result.error}`);
  }

  return result.data;
}
