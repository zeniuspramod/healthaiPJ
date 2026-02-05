/**
 * UserRole Errors
 * Location: apps/hospital/services/user-role/user-role.errors.ts
 * Requirements: 1.2
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const UserRoleErrorCodes = {
  // Not Found (404)
  NF_NOT_FOUND: "HOSP_USER_ROLE_NF_NOT_FOUND",
  // Conflict (409)
  DUP_ALREADY_EXISTS: "HOSP_USER_ROLE_DUP_ALREADY_EXISTS",
  // Validation (400)
  VAL_INVALID_ROLE: "HOSP_USER_ROLE_VAL_INVALID_ROLE",
  VAL_INVALID_USER: "HOSP_USER_ROLE_VAL_INVALID_USER",
  VAL_EXPIRED: "HOSP_USER_ROLE_VAL_EXPIRED",
  // System (500)
  SYS_DATABASE_ERROR: "HOSP_USER_ROLE_SYS_DATABASE_ERROR",
  SYS_UNEXPECTED: "HOSP_USER_ROLE_SYS_UNEXPECTED",
} as const;

export type UserRoleErrorCode =
  (typeof UserRoleErrorCodes)[keyof typeof UserRoleErrorCodes];

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

const ERROR_MESSAGES: Record<UserRoleErrorCode, string> = {
  [UserRoleErrorCodes.NF_NOT_FOUND]: "User role assignment not found",
  [UserRoleErrorCodes.DUP_ALREADY_EXISTS]:
    "User already has this role assigned",
  [UserRoleErrorCodes.VAL_INVALID_ROLE]: "Role does not exist or is inactive",
  [UserRoleErrorCodes.VAL_INVALID_USER]: "User does not exist",
  [UserRoleErrorCodes.VAL_EXPIRED]: "Role assignment has expired",
  [UserRoleErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
  [UserRoleErrorCodes.SYS_UNEXPECTED]: "An unexpected error occurred",
};

// ============================================================================
// ERROR CLASS
// ============================================================================

export class UserRoleError extends Error {
  public readonly code: UserRoleErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  constructor(
    code: UserRoleErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || ERROR_MESSAGES[code]);
    this.name = "UserRoleError";
    this.code = code;
    this.statusCode = this.getStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  private getStatusCode(code: UserRoleErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_DUP_")) return 409;
    if (code.includes("_BIZ_")) return 422;
    return 500;
  }

  toResponse(): {
    success: false;
    error: {
      code: UserRoleErrorCode;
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

export function userRoleNotFoundError(id: string): UserRoleError {
  return new UserRoleError(UserRoleErrorCodes.NF_NOT_FOUND, undefined, {
    userRoleId: id,
  });
}

export function userRoleAlreadyExistsError(
  userId: string,
  roleId: string,
): UserRoleError {
  return new UserRoleError(UserRoleErrorCodes.DUP_ALREADY_EXISTS, undefined, {
    userId,
    roleId,
  });
}

export function invalidRoleError(roleId: string): UserRoleError {
  return new UserRoleError(UserRoleErrorCodes.VAL_INVALID_ROLE, undefined, {
    roleId,
  });
}

export function invalidUserError(userId: string): UserRoleError {
  return new UserRoleError(UserRoleErrorCodes.VAL_INVALID_USER, undefined, {
    userId,
  });
}

export function userRoleExpiredError(userRoleId: string): UserRoleError {
  return new UserRoleError(UserRoleErrorCodes.VAL_EXPIRED, undefined, {
    userRoleId,
  });
}

// ============================================================================
// TYPE GUARD
// ============================================================================

export function isUserRoleError(error: unknown): error is UserRoleError {
  return error instanceof UserRoleError;
}
