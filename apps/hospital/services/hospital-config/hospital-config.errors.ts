/**
 * Hospital Config Errors
 * Location: apps/hospital/services/hospital-config/hospital-config.errors.ts
 * Requirements: 8.1-8.11
 *
 * Domain-specific error codes and error class for Hospital Configuration.
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const HospitalConfigErrorCodes = {
  // Not Found Errors
  NF_NOT_FOUND: "HOSP_CONFIG_NF_NOT_FOUND",

  // Validation Errors
  VAL_INVALID_GSTIN: "HOSP_CONFIG_VAL_INVALID_GSTIN",
  VAL_INVALID_PHONE: "HOSP_CONFIG_VAL_INVALID_PHONE",
  VAL_INVALID_PINCODE: "HOSP_CONFIG_VAL_INVALID_PINCODE",
  VAL_INVALID_TIME_FORMAT: "HOSP_CONFIG_VAL_INVALID_TIME_FORMAT",
  VAL_INVALID_WORKING_HOURS: "HOSP_CONFIG_VAL_INVALID_WORKING_HOURS",

  // Business Logic Errors
  BL_LOGO_UPLOAD_FAILED: "HOSP_CONFIG_BL_LOGO_UPLOAD_FAILED",
  BL_INVALID_LOGO_FORMAT: "HOSP_CONFIG_BL_INVALID_LOGO_FORMAT",
  BL_LOGO_TOO_LARGE: "HOSP_CONFIG_BL_LOGO_TOO_LARGE",

  // System Errors
  SYS_DATABASE_ERROR: "HOSP_CONFIG_SYS_DATABASE_ERROR",
} as const;

export type HospitalConfigErrorCode =
  (typeof HospitalConfigErrorCodes)[keyof typeof HospitalConfigErrorCodes];

// =============================================================================
// ERROR CLASS
// =============================================================================

export class HospitalConfigError extends Error {
  public readonly code: HospitalConfigErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: HospitalConfigErrorCode,
    message: string,
    statusCode: number = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "HospitalConfigError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, HospitalConfigError.prototype);
  }

  toResponse() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

// =============================================================================
// TYPE GUARD
// =============================================================================

export function isHospitalConfigError(
  error: unknown,
): error is HospitalConfigError {
  return error instanceof HospitalConfigError;
}

// =============================================================================
// ERROR FACTORY FUNCTIONS
// =============================================================================

export function configNotFoundError(tenantId: string): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.NF_NOT_FOUND,
    "Hospital configuration not found",
    404,
    { tenantId },
  );
}

export function invalidGstinError(gstin: string): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.VAL_INVALID_GSTIN,
    "Invalid GSTIN format. Must be 15 characters in format: 22AAAAA0000A1Z5",
    400,
    { gstin: gstin.substring(0, 4) + "***" }, // Mask for security
  );
}

export function invalidWorkingHoursError(
  start: string,
  end: string,
): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.VAL_INVALID_WORKING_HOURS,
    "Working hours end time must be after start time",
    400,
    { workingHoursStart: start, workingHoursEnd: end },
  );
}

export function logoUploadFailedError(reason: string): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.BL_LOGO_UPLOAD_FAILED,
    `Logo upload failed: ${reason}`,
    500,
  );
}

export function invalidLogoFormatError(): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.BL_INVALID_LOGO_FORMAT,
    "Invalid logo format. Supported formats: PNG, JPG, JPEG, SVG",
    400,
  );
}

export function logoTooLargeError(maxSizeMB: number): HospitalConfigError {
  return new HospitalConfigError(
    HospitalConfigErrorCodes.BL_LOGO_TOO_LARGE,
    `Logo file too large. Maximum size: ${maxSizeMB}MB`,
    400,
    { maxSizeMB },
  );
}
