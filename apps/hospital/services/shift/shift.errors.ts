/**
 * Shift Errors
 * Location: apps/hospital/services/shift/shift.errors.ts
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const ShiftErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_SHIFT_VAL_INVALID_INPUT',
  VAL_MISSING_REQUIRED: 'HOSP_SHIFT_VAL_MISSING_REQUIRED',
  VAL_INVALID_TIME_FORMAT: 'HOSP_SHIFT_VAL_INVALID_TIME_FORMAT',
  VAL_INVALID_DURATION: 'HOSP_SHIFT_VAL_INVALID_DURATION',
  VAL_INVALID_DAYS_OF_WEEK: 'HOSP_SHIFT_VAL_INVALID_DAYS_OF_WEEK',
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_SHIFT_NF_NOT_FOUND',
  NF_DEPARTMENT_NOT_FOUND: 'HOSP_SHIFT_NF_DEPARTMENT_NOT_FOUND',
  // Conflict (409)
  CONF_DUPLICATE_CODE: 'HOSP_SHIFT_CONF_DUPLICATE_CODE',
  CONF_DUPLICATE_NAME: 'HOSP_SHIFT_CONF_DUPLICATE_NAME',
  // Business (422)
  BIZ_HAS_ASSIGNMENTS: 'HOSP_SHIFT_BIZ_HAS_ASSIGNMENTS',
  BIZ_CANNOT_DEACTIVATE: 'HOSP_SHIFT_BIZ_CANNOT_DEACTIVATE',
  BIZ_ROTATIONAL_REQUIRES_DAYS: 'HOSP_SHIFT_BIZ_ROTATIONAL_REQUIRES_DAYS',
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_SHIFT_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_SHIFT_SYS_UNEXPECTED',
} as const

export type ShiftErrorCode = typeof ShiftErrorCodes[keyof typeof ShiftErrorCodes]

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

export const ShiftErrorMessages: Record<ShiftErrorCode, string> = {
  [ShiftErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [ShiftErrorCodes.VAL_MISSING_REQUIRED]: 'Required field is missing',
  [ShiftErrorCodes.VAL_INVALID_TIME_FORMAT]: 'Invalid time format. Use HH:MM (24-hour)',
  [ShiftErrorCodes.VAL_INVALID_DURATION]: 'Duration must be between 1 and 24 hours',
  [ShiftErrorCodes.VAL_INVALID_DAYS_OF_WEEK]: 'Invalid days of week specified',
  [ShiftErrorCodes.NF_NOT_FOUND]: 'Shift not found',
  [ShiftErrorCodes.NF_DEPARTMENT_NOT_FOUND]: 'Department not found',
  [ShiftErrorCodes.CONF_DUPLICATE_CODE]: 'A shift with this code already exists',
  [ShiftErrorCodes.CONF_DUPLICATE_NAME]: 'A shift with this name already exists',
  [ShiftErrorCodes.BIZ_HAS_ASSIGNMENTS]: 'Cannot delete shift with active staff assignments',
  [ShiftErrorCodes.BIZ_CANNOT_DEACTIVATE]: 'Cannot deactivate shift with active staff assignments',
  [ShiftErrorCodes.BIZ_ROTATIONAL_REQUIRES_DAYS]: 'Rotational shifts require days of week to be specified',
  [ShiftErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [ShiftErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class ShiftError extends Error {
  public readonly code: ShiftErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(code: ShiftErrorCode, message?: string, details?: Record<string, unknown>) {
    super(message || ShiftErrorMessages[code])
    this.name = 'ShiftError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: ShiftErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_AUTH_')) return 401
    if (code.includes('_PERM_')) return 403
    if (code.includes('_NF_')) return 404
    if (code.includes('_CONF_')) return 409
    if (code.includes('_BIZ_')) return 422
    return 500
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
    }
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

export function shiftNotFoundError(id: string): ShiftError {
  return new ShiftError(ShiftErrorCodes.NF_NOT_FOUND, `Shift not found`, { id })
}

export function shiftDuplicateCodeError(code: string): ShiftError {
  return new ShiftError(ShiftErrorCodes.CONF_DUPLICATE_CODE, `A shift with code '${code}' already exists`, { code })
}

export function shiftDuplicateNameError(name: string): ShiftError {
  return new ShiftError(ShiftErrorCodes.CONF_DUPLICATE_NAME, `A shift with name '${name}' already exists`, { name })
}

export function shiftHasAssignmentsError(id: string, count: number): ShiftError {
  return new ShiftError(
    ShiftErrorCodes.BIZ_HAS_ASSIGNMENTS,
    `Cannot delete shift with ${count} active staff assignments`,
    { id, assignmentCount: count }
  )
}

export function shiftDepartmentNotFoundError(departmentId: string): ShiftError {
  return new ShiftError(ShiftErrorCodes.NF_DEPARTMENT_NOT_FOUND, 'Department not found', { departmentId })
}

export function shiftRotationalRequiresDaysError(): ShiftError {
  return new ShiftError(ShiftErrorCodes.BIZ_ROTATIONAL_REQUIRES_DAYS)
}

export function shiftValidationError(field: string, message: string): ShiftError {
  return new ShiftError(ShiftErrorCodes.VAL_INVALID_INPUT, message, { field })
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

export function isShiftError(error: unknown): error is ShiftError {
  return error instanceof ShiftError
}
