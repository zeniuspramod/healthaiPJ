/**
 * Password Validation Schemas
 *
 * Centralized validation schemas for password-related operations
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
 * Email field validator
 * Used for forgot password operations
 */
export const EmailSchema = z
  .string()
  .min(1, "Email is required")
  .email("Invalid email address")
  .toLowerCase();

/**
 * Password field validator
 * Used for reset password operations
 * Requires minimum 8 characters
 */
export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");

/**
 * Reset token field validator
 * Used for password reset token verification
 * Can be either JWT or opaque token
 */
export const ResetTokenSchema = z.string().min(1, "Reset token is required");

// ============================================================================
// SECTION 2: FORGOT PASSWORD SCHEMAS
// ============================================================================

/**
 * Schema for forgot password request
 *
 * Validates email address for password reset link generation
 *
 * @property email - User's email address to send reset link
 */
export const ForgotPasswordSchema = z.object({
  email: EmailSchema,
});

/**
 * Infer TypeScript type from forgot password schema
 */
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordSchema>;

// ============================================================================
// SECTION 3: RESET PASSWORD SCHEMAS
// ============================================================================

/**
 * Schema for reset password request
 *
 * Validates reset token and new password
 *
 * @property token - Password reset token (JWT or opaque)
 * @property password - New password (minimum 8 characters)
 */
export const ResetPasswordSchema = z.object({
  token: ResetTokenSchema,
  password: PasswordSchema,
});

/**
 * Infer TypeScript type from reset password schema
 */
export type ResetPasswordRequest = z.infer<typeof ResetPasswordSchema>;

// ============================================================================
// SECTION 4: VALIDATION HELPER FUNCTIONS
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
