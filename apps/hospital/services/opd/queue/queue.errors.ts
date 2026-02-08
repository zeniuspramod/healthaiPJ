/**
 * OPD Queue Errors
 * Location: apps/hospital/services/opd/queue/queue.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Queue domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_QUEUE_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdQueueErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdQueueErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_QUEUE_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_TOKEN_NOT_FOUND: "HOSP_OPD_QUEUE_NF_TOKEN_NOT_FOUND",
  NF_PATIENT_NOT_FOUND: "HOSP_OPD_QUEUE_NF_PATIENT_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_CALLED: "HOSP_OPD_QUEUE_CONF_ALREADY_CALLED",

  // Business (422)
  BIZ_INVALID_TRANSITION: "HOSP_OPD_QUEUE_BIZ_INVALID_TRANSITION",
  BIZ_NO_WAITING_TOKENS: "HOSP_OPD_QUEUE_BIZ_NO_WAITING_TOKENS",
  BIZ_WALKIN_REGISTRATION_FAILED:
    "HOSP_OPD_QUEUE_BIZ_WALKIN_REGISTRATION_FAILED",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_QUEUE_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_QUEUE_SYS_DATABASE_ERROR",
} as const;

export type OpdQueueErrorCode =
  (typeof OpdQueueErrorCodes)[keyof typeof OpdQueueErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdQueueErrorMessages: Record<OpdQueueErrorCode, string> = {
  [OpdQueueErrorCodes.VAL_INVALID_INPUT]: "Invalid queue input provided",
  [OpdQueueErrorCodes.NF_TOKEN_NOT_FOUND]: "Queue token not found",
  [OpdQueueErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [OpdQueueErrorCodes.CONF_ALREADY_CALLED]:
    "Queue token has already been called",
  [OpdQueueErrorCodes.BIZ_INVALID_TRANSITION]:
    "Invalid queue token status transition",
  [OpdQueueErrorCodes.BIZ_NO_WAITING_TOKENS]:
    "No waiting tokens available for this provider",
  [OpdQueueErrorCodes.BIZ_WALKIN_REGISTRATION_FAILED]:
    "Walk-in registration failed",
  [OpdQueueErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for queue operation",
  [OpdQueueErrorCodes.SYS_DATABASE_ERROR]: "Queue database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Queue domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdQueueError(
 *   OpdQueueErrorCodes.NF_TOKEN_NOT_FOUND,
 *   'Queue token not found'
 * )
 * ```
 */
export class OpdQueueError extends Error {
  public readonly code: OpdQueueErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdQueueError instance
   *
   * @param code - Structured error code from OpdQueueErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdQueueErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdQueueErrorMessages[code]);
    this.name = "OpdQueueError";
    this.code = code;
    this.statusCode = OpdQueueError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Queue error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdQueueErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    if (code.includes("_BIZ_")) return 422;
    if (code.includes("_AUTH_")) return 403;
    return 500;
  }

  /**
   * Converts the error to a standard API response format
   *
   * @returns Structured error response object
   */
  toResponse(): {
    success: false;
    error: {
      code: OpdQueueErrorCode;
      message: string;
      details?: Record<string, unknown>;
      timestamp: string;
    };
  } {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: this.timestamp.toISOString(),
      },
    };
  }
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

/**
 * Creates a token-not-found error
 *
 * @param tokenId - Token ID that was not found (safe — not PII)
 * @returns OpdQueueError with NF_TOKEN_NOT_FOUND code
 */
export function tokenNotFoundError(tokenId?: string): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.NF_TOKEN_NOT_FOUND,
    "Queue token not found",
    tokenId ? { tokenId } : undefined,
  );
}

/**
 * Creates an invalid status transition error
 *
 * @param currentStatus - Current token status
 * @param targetStatus - Attempted target status
 * @returns OpdQueueError with BIZ_INVALID_TRANSITION code
 */
export function invalidTransitionError(
  currentStatus?: string,
  targetStatus?: string,
): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.BIZ_INVALID_TRANSITION,
    "Invalid queue token status transition",
    { currentStatus, targetStatus },
  );
}

/**
 * Creates a no-waiting-tokens error
 *
 * @param providerId - Provider ID with no waiting tokens (safe — not PII)
 * @returns OpdQueueError with BIZ_NO_WAITING_TOKENS code
 */
export function noWaitingTokensError(providerId?: string): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.BIZ_NO_WAITING_TOKENS,
    "No waiting tokens available for this provider",
    providerId ? { providerId } : undefined,
  );
}

/**
 * Creates a database error for the queue context
 *
 * @param operation - The database operation that failed
 * @returns OpdQueueError with SYS_DATABASE_ERROR code
 */
export function queueDatabaseError(operation?: string): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.SYS_DATABASE_ERROR,
    "Queue database operation failed",
    operation ? { operation } : undefined,
  );
}

/**
 * Creates a walk-in registration failed error
 *
 * @param reason - Optional reason for the failure (no PII)
 * @returns OpdQueueError with BIZ_WALKIN_REGISTRATION_FAILED code
 *
 * @example
 * ```typescript
 * throw walkInRegistrationFailedError('Provider not available')
 * ```
 */
export function walkInRegistrationFailedError(reason?: string): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.BIZ_WALKIN_REGISTRATION_FAILED,
    "Walk-in registration failed",
    reason ? { reason } : undefined,
  );
}

/**
 * Creates a patient-not-found error
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns OpdQueueError with NF_PATIENT_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw patientNotFoundError('pat_123')
 * ```
 */
export function patientNotFoundError(patientId?: string): OpdQueueError {
  return new OpdQueueError(
    OpdQueueErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdQueueError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdQueueError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdQueueError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdQueueError(error: unknown): error is OpdQueueError {
  return error instanceof OpdQueueError;
}
