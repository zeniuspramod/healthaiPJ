/**
 * OPD Investigation Orders Errors
 * Location: apps/hospital/services/opd/orders/orders.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Investigation
 * Orders domain. Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_ORD_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdOrderErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdOrderErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_ORD_VAL_INVALID_INPUT",
  VAL_INVALID_ORDER: "HOSP_OPD_ORD_VAL_INVALID_ORDER",

  // Not Found (404)
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_ORD_NF_APPOINTMENT_NOT_FOUND",
  NF_CONSULTATION_NOT_FOUND: "HOSP_OPD_ORD_NF_CONSULTATION_NOT_FOUND",

  // Conflict (409)
  CONF_DUPLICATE_ORDER: "HOSP_OPD_ORD_CONF_DUPLICATE_ORDER",

  // Business (422)
  BIZ_ORDER_LIMIT_EXCEEDED: "HOSP_OPD_ORD_BIZ_ORDER_LIMIT_EXCEEDED",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_ORD_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_ORD_SYS_DATABASE_ERROR",
} as const;

export type OpdOrderErrorCode =
  (typeof OpdOrderErrorCodes)[keyof typeof OpdOrderErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdOrderErrorMessages: Record<OpdOrderErrorCode, string> = {
  [OpdOrderErrorCodes.VAL_INVALID_INPUT]: "Invalid order input provided",
  [OpdOrderErrorCodes.VAL_INVALID_ORDER]: "Order contains invalid fields",
  [OpdOrderErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdOrderErrorCodes.NF_CONSULTATION_NOT_FOUND]: "Consultation note not found",
  [OpdOrderErrorCodes.CONF_DUPLICATE_ORDER]:
    "Duplicate investigation order detected within 24 hours",
  [OpdOrderErrorCodes.BIZ_ORDER_LIMIT_EXCEEDED]:
    "Maximum orders per batch exceeded",
  [OpdOrderErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for order operation",
  [OpdOrderErrorCodes.SYS_DATABASE_ERROR]: "Order database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Investigation Orders domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdOrderError(
 *   OpdOrderErrorCodes.CONF_DUPLICATE_ORDER,
 *   'Duplicate investigation order detected within 24 hours'
 * )
 * ```
 */
export class OpdOrderError extends Error {
  public readonly code: OpdOrderErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdOrderError instance
   *
   * @param code - Structured error code from OpdOrderErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdOrderErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdOrderErrorMessages[code]);
    this.name = "OpdOrderError";
    this.code = code;
    this.statusCode = OpdOrderError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Order error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdOrderErrorCode): number {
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
      code: OpdOrderErrorCode;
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
 * Creates an appointment-not-found error for the orders context
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdOrderError with NF_APPOINTMENT_NOT_FOUND code
 */
export function orderAppointmentNotFoundError(
  appointmentId?: string,
): OpdOrderError {
  return new OpdOrderError(
    OpdOrderErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a consultation-not-found error for the orders context
 *
 * @param appointmentId - Appointment ID whose consultation was not found (safe — not PII)
 * @returns OpdOrderError with NF_CONSULTATION_NOT_FOUND code
 */
export function orderConsultationNotFoundError(
  appointmentId?: string,
): OpdOrderError {
  return new OpdOrderError(
    OpdOrderErrorCodes.NF_CONSULTATION_NOT_FOUND,
    "Consultation note not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a duplicate order conflict error
 *
 * @param duplicateCount - Number of duplicate orders detected
 * @returns OpdOrderError with CONF_DUPLICATE_ORDER code
 */
export function duplicateOrderError(duplicateCount?: number): OpdOrderError {
  return new OpdOrderError(
    OpdOrderErrorCodes.CONF_DUPLICATE_ORDER,
    "Duplicate investigation order detected within 24 hours",
    duplicateCount ? { duplicateCount } : undefined,
  );
}

/**
 * Creates an order limit exceeded business error
 *
 * @param maxAllowed - Maximum orders allowed per batch
 * @param requested - Number of orders requested
 * @returns OpdOrderError with BIZ_ORDER_LIMIT_EXCEEDED code
 */
export function orderLimitExceededError(
  maxAllowed?: number,
  requested?: number,
): OpdOrderError {
  const details: Record<string, unknown> = {};
  if (maxAllowed !== undefined) details.maxAllowed = maxAllowed;
  if (requested !== undefined) details.requested = requested;

  return new OpdOrderError(
    OpdOrderErrorCodes.BIZ_ORDER_LIMIT_EXCEEDED,
    "Maximum orders per batch exceeded",
    Object.keys(details).length > 0 ? details : undefined,
  );
}

/**
 * Creates a database error for the orders context
 *
 * @param operation - The database operation that failed
 * @returns OpdOrderError with SYS_DATABASE_ERROR code
 */
export function orderDatabaseError(operation?: string): OpdOrderError {
  return new OpdOrderError(
    OpdOrderErrorCodes.SYS_DATABASE_ERROR,
    "Order database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdOrderError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdOrderError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdOrderError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdOrderError(error: unknown): error is OpdOrderError {
  return error instanceof OpdOrderError;
}
