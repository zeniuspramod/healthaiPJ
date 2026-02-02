/**
 * Auth Validation Schemas
 *
 * Centralized validation schemas for authentication operations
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
 * Used across all authentication operations
 */
export const EmailSchema = z
  .string()
  .min(1, "Email is required")
  .email("Invalid email address")
  .toLowerCase();

/**
 * Password field validator
 * Used for login and password reset operations
 */
export const PasswordSchema = z.string().min(1, "Password is required");

/**
 * Token field validator
 * Used for activation and password reset tokens
 */
export const TokenSchema = z.string().min(1, "Token is required");

/**
 * Tenant ID field validator
 * Used for multi-tenant operations
 *
 * Note: Tenant IDs use CUID format (e.g., cmkw95hm50000mktr93f5ctoo)
 * CUID format: starts with 'c' followed by 24 alphanumeric characters
 */
export const TenantIdSchema = z
  .string()
  .regex(/^c[a-z0-9]{24}$/, "Invalid tenant ID format");

// ============================================================================
// SECTION 2: LOGIN SCHEMAS
// ============================================================================

/**
 * Schema for login request
 *
 * Validates user credentials for authentication
 *
 * @property email - User's email address
 * @property password - User's password
 */
export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
});

/**
 * Infer TypeScript type from login schema
 */
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

// ============================================================================
// SECTION 3: LOGOUT SCHEMAS
// ============================================================================

/**
 * Schema for logout request
 *
 * Logout typically doesn't require body parameters as the token
 * is extracted from cookies or headers. This schema is provided
 * for consistency and future extensibility.
 */
export const LogoutRequestSchema = z.object({
  // No body parameters required for logout
  // Token is extracted from cookies/headers
});

/**
 * Infer TypeScript type from logout schema
 */
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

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
