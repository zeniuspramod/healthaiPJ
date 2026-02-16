/**
 * StaffMember Errors
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/services/staff-member/staff-member.errors.ts
 * COMPLIANCE: DISHA - No PII in error messages
 */

// Error Codes
export const StaffMemberErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_STAFF_MEMBER_VAL_INVALID_INPUT",
  VAL_MISSING_REQUIRED: "HOSP_STAFF_MEMBER_VAL_MISSING_REQUIRED",
  VAL_INVALID_PHONE: "HOSP_STAFF_MEMBER_VAL_INVALID_PHONE",
  VAL_INVALID_AADHAAR: "HOSP_STAFF_MEMBER_VAL_INVALID_AADHAAR",
  VAL_INVALID_PAN: "HOSP_STAFF_MEMBER_VAL_INVALID_PAN",
  VAL_INVALID_PINCODE: "HOSP_STAFF_MEMBER_VAL_INVALID_PINCODE",
  // Not Found (404)
  NF_NOT_FOUND: "HOSP_STAFF_MEMBER_NF_NOT_FOUND",
  NF_TENANT_NOT_FOUND: "HOSP_STAFF_MEMBER_NF_TENANT_NOT_FOUND",
  NF_DEPARTMENT_NOT_FOUND: "HOSP_STAFF_MEMBER_NF_DEPARTMENT_NOT_FOUND",
  NF_USER_NOT_FOUND: "HOSP_STAFF_MEMBER_NF_USER_NOT_FOUND",
  // Conflict (409)
  CONF_DUPLICATE: "HOSP_STAFF_MEMBER_CONF_DUPLICATE",
  CONF_ALREADY_EXISTS: "HOSP_STAFF_MEMBER_CONF_ALREADY_EXISTS",
  CONF_DUPLICATE_EMPLOYEE_ID: "HOSP_STAFF_MEMBER_CONF_DUPLICATE_EMPLOYEE_ID",
  CONF_DUPLICATE_PHONE: "HOSP_STAFF_MEMBER_CONF_DUPLICATE_PHONE",
  CONF_DUPLICATE_EMAIL: "HOSP_STAFF_MEMBER_CONF_DUPLICATE_EMAIL",
  CONF_USER_ALREADY_LINKED: "HOSP_STAFF_MEMBER_CONF_USER_ALREADY_LINKED",
  // Business (422)
  BIZ_INVALID_STATE: "HOSP_STAFF_MEMBER_BIZ_INVALID_STATE",
  BIZ_OPERATION_NOT_ALLOWED: "HOSP_STAFF_MEMBER_BIZ_OPERATION_NOT_ALLOWED",
  BIZ_CANNOT_DELETE_WITH_RECORDS:
    "HOSP_STAFF_MEMBER_BIZ_CANNOT_DELETE_WITH_RECORDS",
  BIZ_INVALID_STATUS_TRANSITION:
    "HOSP_STAFF_MEMBER_BIZ_INVALID_STATUS_TRANSITION",
  // System (500)
  SYS_DATABASE_ERROR: "HOSP_STAFF_MEMBER_SYS_DATABASE_ERROR",
  SYS_UNEXPECTED: "HOSP_STAFF_MEMBER_SYS_UNEXPECTED",
  SYS_ENCRYPTION_ERROR: "HOSP_STAFF_MEMBER_SYS_ENCRYPTION_ERROR",
  SYS_EMPLOYEE_ID_GENERATION_FAILED:
    "HOSP_STAFF_MEMBER_SYS_EMPLOYEE_ID_GENERATION_FAILED",
} as const;

export type StaffMemberErrorCode =
  (typeof StaffMemberErrorCodes)[keyof typeof StaffMemberErrorCodes];

// Error Messages (NO PII - DISHA Compliance)
export const StaffMemberErrorMessages: Record<StaffMemberErrorCode, string> = {
  [StaffMemberErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [StaffMemberErrorCodes.VAL_MISSING_REQUIRED]: "Required field is missing",
  [StaffMemberErrorCodes.VAL_INVALID_PHONE]: "Invalid mobile number format",
  [StaffMemberErrorCodes.VAL_INVALID_AADHAAR]: "Invalid Aadhaar format",
  [StaffMemberErrorCodes.VAL_INVALID_PAN]: "Invalid PAN format",
  [StaffMemberErrorCodes.VAL_INVALID_PINCODE]: "Invalid pincode format",
  [StaffMemberErrorCodes.NF_NOT_FOUND]: "Staff member not found",
  [StaffMemberErrorCodes.NF_TENANT_NOT_FOUND]: "Hospital tenant not found",
  [StaffMemberErrorCodes.NF_DEPARTMENT_NOT_FOUND]: "Department not found",
  [StaffMemberErrorCodes.NF_USER_NOT_FOUND]: "User account not found",
  [StaffMemberErrorCodes.CONF_DUPLICATE]: "Staff member already exists",
  [StaffMemberErrorCodes.CONF_ALREADY_EXISTS]:
    "A staff member with this identifier already exists",
  [StaffMemberErrorCodes.CONF_DUPLICATE_EMPLOYEE_ID]:
    "Employee ID already exists",
  [StaffMemberErrorCodes.CONF_DUPLICATE_PHONE]:
    "Phone number already registered",
  [StaffMemberErrorCodes.CONF_DUPLICATE_EMAIL]: "Email already registered",
  [StaffMemberErrorCodes.CONF_USER_ALREADY_LINKED]:
    "User account already linked to another staff member",
  [StaffMemberErrorCodes.BIZ_INVALID_STATE]:
    "Operation not allowed in current state",
  [StaffMemberErrorCodes.BIZ_OPERATION_NOT_ALLOWED]:
    "This operation is not allowed",
  [StaffMemberErrorCodes.BIZ_CANNOT_DELETE_WITH_RECORDS]:
    "Cannot delete staff member with existing records",
  [StaffMemberErrorCodes.BIZ_INVALID_STATUS_TRANSITION]:
    "Invalid status transition",
  [StaffMemberErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
  [StaffMemberErrorCodes.SYS_UNEXPECTED]: "An unexpected error occurred",
  [StaffMemberErrorCodes.SYS_ENCRYPTION_ERROR]: "Encryption operation failed",
  [StaffMemberErrorCodes.SYS_EMPLOYEE_ID_GENERATION_FAILED]:
    "Failed to generate unique employee ID",
};

// Error Class
export class StaffMemberError extends Error {
  public readonly code: StaffMemberErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  constructor(
    code: StaffMemberErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || StaffMemberErrorMessages[code]);
    this.name = "StaffMemberError";
    this.code = code;
    this.statusCode = this.getStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  private getStatusCode(code: StaffMemberErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_AUTH_")) return 401;
    if (code.includes("_PERM_")) return 403;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    if (code.includes("_BIZ_")) return 422;
    return 500;
  }

  toResponse() {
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

// Factory Functions
export function staffMemberNotFoundError(id: string): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.NF_NOT_FOUND,
    `Staff member with ID ${id} not found`,
    { id },
  );
}

export function staffMemberDuplicateError(field: string): StaffMemberError {
  const codeMap: Record<string, StaffMemberErrorCode> = {
    phone: StaffMemberErrorCodes.CONF_DUPLICATE_PHONE,
    email: StaffMemberErrorCodes.CONF_DUPLICATE_EMAIL,
    employeeId: StaffMemberErrorCodes.CONF_DUPLICATE_EMPLOYEE_ID,
  };
  const code = codeMap[field] || StaffMemberErrorCodes.CONF_DUPLICATE;
  return new StaffMemberError(
    code,
    `Staff member with this ${field} already exists`,
    { field },
  );
}

export function staffMemberValidationError(
  field: string,
  message: string,
): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.VAL_INVALID_INPUT,
    message,
    { field },
  );
}

export function departmentNotFoundError(id: string): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.NF_DEPARTMENT_NOT_FOUND,
    "Department not found",
    { departmentId: id },
  );
}

export function userAlreadyLinkedError(): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.CONF_USER_ALREADY_LINKED,
    "User account already linked to another staff member",
  );
}

export function encryptionError(): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.SYS_ENCRYPTION_ERROR,
    "Failed to encrypt sensitive data",
  );
}

/**
 * Creates an error for employee ID generation failure
 *
 * @param maxRetries - Maximum number of retries attempted
 * @returns StaffMemberError with employee ID generation failure code
 *
 * @example
 * ```typescript
 * throw employeeIdGenerationFailedError(5)
 * ```
 */
export function employeeIdGenerationFailedError(
  maxRetries: number,
): StaffMemberError {
  return new StaffMemberError(
    StaffMemberErrorCodes.SYS_EMPLOYEE_ID_GENERATION_FAILED,
    `Failed to generate unique employee ID after ${maxRetries} attempts. Please try again.`,
    { maxRetries },
  );
}

// Type Guards
export function isStaffMemberError(error: unknown): error is StaffMemberError {
  return error instanceof StaffMemberError;
}
