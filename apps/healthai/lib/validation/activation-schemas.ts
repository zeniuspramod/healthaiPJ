/**
 * Activation Validation Schemas
 *
 * Centralized validation schemas for account activation operations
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
 * Activation token field validator
 * Used for account activation token verification
 */
export const ActivationTokenSchema = z
  .string()
  .min(1, "Activation token is required");

/**
 * Email field validator
 * Used for account activation email verification
 */
export const EmailSchema = z
  .string()
  .min(1, "Email is required")
  .email("Invalid email address")
  .toLowerCase();

/**
 * Password field validator
 * Used for setting password during activation
 * Requires minimum 8 characters for security
 */
export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");

/**
 * Tenant ID field validator
 * Used for multi-tenant account activation
 * Optional as super admin accounts don't have tenantId
 *
 * Note: Tenant IDs use CUID format (e.g., cmkw95hm50000mktr93f5ctoo)
 * CUID format: starts with 'c' followed by 24 alphanumeric characters
 */
export const TenantIdSchema = z
  .string()
  .regex(/^c[a-z0-9]{24}$/, "Invalid tenant ID format")
  .optional();

// ============================================================================
// SECTION 2: ACTIVATION SCHEMAS
// ============================================================================

/**
 * Schema for account activation request
 *
 * Validates activation token, email, password, and optional tenant ID
 * Used when a user activates their account via email link
 *
 * @property token - Activation token from email link
 * @property email - User's email address
 * @property password - New password to set (minimum 8 characters)
 * @property tenantId - Optional tenant ID for tenant-specific accounts
 */
export const ActivateAccountSchema = z.object({
  token: ActivationTokenSchema,
  email: EmailSchema,
  password: PasswordSchema,
  tenantId: TenantIdSchema,
});

/**
 * Infer TypeScript type from activation schema
 */
export type ActivateAccountRequest = z.infer<typeof ActivateAccountSchema>;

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
