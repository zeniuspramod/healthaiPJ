/**
 * Staff Provisioning Errors
 * Location: apps/hospital/services/staff-provisioning/staff-provisioning.errors.ts
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.8
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const StaffProvisioningErrorCodes = {
  // Validation (400)
  VAL_EMAIL_REQUIRED: "HOSP_PROV_VAL_EMAIL_REQUIRED",
  VAL_ROLES_REQUIRED: "HOSP_PROV_VAL_ROLES_REQUIRED",
  VAL_INVALID_INPUT: "HOSP_PROV_VAL_INVALID_INPUT",
  // Not Found (404)
  NF_STAFF_NOT_FOUND: "HOSP_PROV_NF_STAFF_NOT_FOUND",
  NF_USER_NOT_FOUND: "HOSP_PROV_NF_USER_NOT_FOUND",
  NF_ROLE_NOT_FOUND: "HOSP_PROV_NF_ROLE_NOT_FOUND",
  // Conflict (409)
  CONF_ALREADY_HAS_ACCESS: "HOSP_PROV_CONF_ALREADY_HAS_ACCESS",
  CONF_NO_ACCESS: "HOSP_PROV_CONF_NO_ACCESS",
  CONF_EMAIL_IN_USE: "HOSP_PROV_CONF_EMAIL_IN_USE",
  CONF_USER_ALREADY_LINKED: "HOSP_PROV_CONF_USER_ALREADY_LINKED",
  // System (500)
  SYS_AUTH_ERROR: "HOSP_PROV_SYS_AUTH_ERROR",
  SYS_ROLLBACK_FAILED: "HOSP_PROV_SYS_ROLLBACK_FAILED",
} as const;

export type StaffProvisioningErrorCode =
  (typeof StaffProvisioningErrorCodes)[keyof typeof StaffProvisioningErrorCodes];

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

export const StaffProvisioningErrorMessages: Record<
  StaffProvisioningErrorCode,
  string
> = {
  [StaffProvisioningErrorCodes.VAL_EMAIL_REQUIRED]:
    "Email is required when granting system access",
  [StaffProvisioningErrorCodes.VAL_ROLES_REQUIRED]:
    "At least one role is required when granting system access",
  [StaffProvisioningErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [StaffProvisioningErrorCodes.NF_STAFF_NOT_FOUND]: "Staff member not found",
  [StaffProvisioningErrorCodes.NF_USER_NOT_FOUND]: "User not found",
  [StaffProvisioningErrorCodes.NF_ROLE_NOT_FOUND]: "Role not found or inactive",
  [StaffProvisioningErrorCodes.CONF_ALREADY_HAS_ACCESS]:
    "Staff member already has system access",
  [StaffProvisioningErrorCodes.CONF_NO_ACCESS]:
    "Staff member does not have system access",
  [StaffProvisioningErrorCodes.CONF_EMAIL_IN_USE]:
    "Email address is already registered",
  [StaffProvisioningErrorCodes.CONF_USER_ALREADY_LINKED]:
    "User is already linked to a staff member",
  [StaffProvisioningErrorCodes.SYS_AUTH_ERROR]:
    "Authentication service operation failed",
  [StaffProvisioningErrorCodes.SYS_ROLLBACK_FAILED]:
    "Rollback after failure also failed",
};

// ============================================================================
// ERROR CLASS
// ============================================================================

export class StaffProvisioningError extends Error {
  public readonly code: StaffProvisioningErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  constructor(
    code: StaffProvisioningErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || StaffProvisioningErrorMessages[code]);
    this.name = "StaffProvisioningError";
    this.code = code;
    this.statusCode = StaffProvisioningError.getStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  private static getStatusCode(code: StaffProvisioningErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    return 500;
  }

  toResponse(): {
    success: false;
    error: {
      code: StaffProvisioningErrorCode;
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

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

export function emailRequiredError(): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.VAL_EMAIL_REQUIRED,
  );
}

export function rolesRequiredError(): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.VAL_ROLES_REQUIRED,
  );
}

export function invalidInputError(
  message: string,
  details?: Record<string, unknown>,
): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.VAL_INVALID_INPUT,
    message,
    details,
  );
}

export function staffNotFoundError(staffId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.NF_STAFF_NOT_FOUND,
    "Staff member not found",
    { staffId },
  );
}

export function userNotFoundError(userId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.NF_USER_NOT_FOUND,
    "User not found",
    { userId },
  );
}

export function roleNotFoundError(roleId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.NF_ROLE_NOT_FOUND,
    "Role not found or inactive",
    { roleId },
  );
}

export function alreadyHasAccessError(staffId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.CONF_ALREADY_HAS_ACCESS,
    "Staff member already has system access",
    { staffId },
  );
}

export function noAccessError(staffId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.CONF_NO_ACCESS,
    "Staff member does not have system access",
    { staffId },
  );
}

export function emailInUseError(): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.CONF_EMAIL_IN_USE,
  );
}

export function userAlreadyLinkedError(userId: string): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.CONF_USER_ALREADY_LINKED,
    "User is already linked to a staff member",
    { userId },
  );
}

export function authServiceError(
  details?: Record<string, unknown>,
): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.SYS_AUTH_ERROR,
    "Authentication service operation failed",
    details,
  );
}

export function rollbackFailedError(
  details?: Record<string, unknown>,
): StaffProvisioningError {
  return new StaffProvisioningError(
    StaffProvisioningErrorCodes.SYS_ROLLBACK_FAILED,
    "Rollback after failure also failed",
    details,
  );
}

// ============================================================================
// TYPE GUARD
// ============================================================================

export function isStaffProvisioningError(
  error: unknown,
): error is StaffProvisioningError {
  return error instanceof StaffProvisioningError;
}
