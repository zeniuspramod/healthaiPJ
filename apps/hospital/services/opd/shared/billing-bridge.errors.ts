/**
 * Billing Bridge Errors
 * Location: apps/hospital/services/opd/shared/billing-bridge.errors.ts
 *
 * Standardized error codes, messages, and error class for the Billing Bridge.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_BILLING_{CATEGORY}_{SPECIFIC}
 *
 * @module BillingBridgeErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const BillingBridgeErrorCodes = {
  /** Appointment not found for invoice creation */
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_BILLING_NF_APPOINTMENT_NOT_FOUND",
  /** Invoice not found for line item addition */
  NF_INVOICE_NOT_FOUND: "HOSP_OPD_BILLING_NF_INVOICE_NOT_FOUND",
  /** Prescription not found for charge generation */
  NF_PRESCRIPTION_NOT_FOUND: "HOSP_OPD_BILLING_NF_PRESCRIPTION_NOT_FOUND",
  /** Database operation failed */
  SYS_DATABASE_ERROR: "HOSP_OPD_BILLING_SYS_DATABASE_ERROR",
} as const;

export type BillingBridgeErrorCode =
  (typeof BillingBridgeErrorCodes)[keyof typeof BillingBridgeErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

const ERROR_MESSAGES: Record<BillingBridgeErrorCode, string> = {
  [BillingBridgeErrorCodes.NF_APPOINTMENT_NOT_FOUND]:
    "Appointment not found for billing",
  [BillingBridgeErrorCodes.NF_INVOICE_NOT_FOUND]:
    "Invoice not found for line item addition",
  [BillingBridgeErrorCodes.NF_PRESCRIPTION_NOT_FOUND]:
    "Prescription not found for billing",
  [BillingBridgeErrorCodes.SYS_DATABASE_ERROR]:
    "Billing bridge database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Billing Bridge domain error class
 *
 * Provides structured error information with HTTP status code derivation
 * and standard API response formatting.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new BillingBridgeError(
 *   BillingBridgeErrorCodes.NF_APPOINTMENT_NOT_FOUND,
 *   'Appointment not found for billing'
 * )
 * ```
 */
export class BillingBridgeError extends Error {
  public readonly code: BillingBridgeErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new BillingBridgeError instance
   *
   * @param code - Structured error code from BillingBridgeErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: BillingBridgeErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message ?? ERROR_MESSAGES[code]);
    this.name = "BillingBridgeError";
    this.code = code;
    this.statusCode = BillingBridgeError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Billing bridge error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: BillingBridgeErrorCode): number {
    if (code.includes("_NF_")) return 404;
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
      code: BillingBridgeErrorCode;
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
 * Creates an appointment-not-found error for billing context
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns BillingBridgeError with NF_APPOINTMENT_NOT_FOUND code
 */
export function appointmentNotFoundForBillingError(
  appointmentId?: string,
): BillingBridgeError {
  return new BillingBridgeError(
    BillingBridgeErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found for billing",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a prescription-not-found error for billing context
 *
 * @param prescriptionId - Prescription ID that was not found (safe — not PII)
 * @returns BillingBridgeError with NF_PRESCRIPTION_NOT_FOUND code
 */
export function prescriptionNotFoundError(
  prescriptionId?: string,
): BillingBridgeError {
  return new BillingBridgeError(
    BillingBridgeErrorCodes.NF_PRESCRIPTION_NOT_FOUND,
    "Prescription not found for billing",
    prescriptionId ? { prescriptionId } : undefined,
  );
}

/**
 * Creates a database error for the billing bridge context
 *
 * @param operation - The database operation that failed
 * @returns BillingBridgeError with SYS_DATABASE_ERROR code
 */
export function billingDatabaseError(operation?: string): BillingBridgeError {
  return new BillingBridgeError(
    BillingBridgeErrorCodes.SYS_DATABASE_ERROR,
    "Billing bridge database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is a BillingBridgeError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is a BillingBridgeError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isBillingBridgeError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isBillingBridgeError(
  error: unknown,
): error is BillingBridgeError {
  return error instanceof BillingBridgeError;
}
