/**
 * Validation Schemas - Central Export
 *
 * This file re-exports all validation schemas for easier imports
 * across the auth-gateway application.
 *
 * Usage:
 * ```typescript
 * import { LoginRequestSchema, MfaVerifySchema } from '@/lib/validation'
 * ```
 *
 * Requirements:
 * - FR-3.3.1: Centralized validation
 * - FR-3.3.2: Comprehensive error messages
 */

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export {
  // Field-level schemas
  EmailSchema as AuthEmailSchema,
  PasswordSchema as AuthPasswordSchema,
  TokenSchema,
  TenantIdSchema,

  // Login schemas
  LoginRequestSchema,
  type LoginRequest,

  // Logout schemas
  LogoutRequestSchema,
  type LogoutRequest,

  // Helper functions
  validateRequest as validateAuthRequest,
  validateOrThrow as validateAuthOrThrow,
} from "./auth-schemas";

// ============================================================================
// PASSWORD SCHEMAS
// ============================================================================

export {
  // Field-level schemas
  EmailSchema as PasswordEmailSchema,
  PasswordSchema as PasswordFieldSchema,
  ResetTokenSchema,

  // Forgot password schemas
  ForgotPasswordSchema,
  type ForgotPasswordRequest,

  // Reset password schemas
  ResetPasswordSchema,
  type ResetPasswordRequest,

  // Helper functions
  validateRequest as validatePasswordRequest,
  validateOrThrow as validatePasswordOrThrow,
} from "./password-schemas";

// ============================================================================
// ACTIVATION SCHEMAS
// ============================================================================

export {
  // Field-level schemas
  ActivationTokenSchema,
  EmailSchema as ActivationEmailSchema,
  PasswordSchema as ActivationPasswordSchema,
  TenantIdSchema as ActivationTenantIdSchema,

  // Activation schemas
  ActivateAccountSchema,
  type ActivateAccountRequest,

  // Helper functions
  validateRequest as validateActivationRequest,
  validateOrThrow as validateActivationOrThrow,
} from "./activation-schemas";

// ============================================================================
// MFA SCHEMAS
// ============================================================================

export {
  // Field-level schemas
  IdentityIdSchema,
  MfaTokenSchema,
  MfaMethodSchema,

  // MFA verification schemas
  MfaVerifySchema,
  type MfaVerifyRequest,

  // MFA setup schemas
  MfaSetupSchema,
  type MfaSetupRequest,

  // Helper functions
  validateRequest as validateMfaRequest,
  validateOrThrow as validateMfaOrThrow,
} from "./mfa-schemas";

// ============================================================================
// NOTES
// ============================================================================

/**
 * Import examples:
 *
 * // Auth operations
 * import { LoginRequestSchema, LogoutRequestSchema } from '@/lib/validation'
 *
 * // Password operations
 * import { ForgotPasswordSchema, ResetPasswordSchema } from '@/lib/validation'
 *
 * // Activation
 * import { ActivateAccountSchema } from '@/lib/validation'
 *
 * // MFA operations
 * import { MfaVerifySchema, MfaSetupSchema } from '@/lib/validation'
 *
 * // Field-level validators (with prefixes to avoid conflicts)
 * import { AuthEmailSchema, PasswordFieldSchema } from '@/lib/validation'
 */
