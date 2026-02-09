/**
 * Staff Shift Assignment Errors
 * Location: apps/hospital/services/shift/staff-shift-assignment.errors.ts
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const StaffShiftAssignmentErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_STAFF_SHIFT_VAL_INVALID_INPUT',
  VAL_INVALID_DATE_RANGE: 'HOSP_STAFF_SHIFT_VAL_INVALID_DATE_RANGE',
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_STAFF_SHIFT_NF_NOT_FOUND',
  NF_STAFF_NOT_FOUND: 'HOSP_STAFF_SHIFT_NF_STAFF_NOT_FOUND',
  NF_SHIFT_NOT_FOUND: 'HOSP_STAFF_SHIFT_NF_SHIFT_NOT_FOUND',
  // Conflict (409)
  CONF_OVERLAP: 'HOSP_STAFF_SHIFT_CONF_OVERLAP',
  CONF_ALREADY_ASSIGNED: 'HOSP_STAFF_SHIFT_CONF_ALREADY_ASSIGNED',
  // Business (422)
  BIZ_SHIFT_INACTIVE: 'HOSP_STAFF_SHIFT_BIZ_SHIFT_INACTIVE',
  BIZ_STAFF_INACTIVE: 'HOSP_STAFF_SHIFT_BIZ_STAFF_INACTIVE',
  BIZ_CANNOT_END_PAST: 'HOSP_STAFF_SHIFT_BIZ_CANNOT_END_PAST',
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_STAFF_SHIFT_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_STAFF_SHIFT_SYS_UNEXPECTED',
} as const

export type StaffShiftAssignmentErrorCode = typeof StaffShiftAssignmentErrorCodes[keyof typeof StaffShiftAssignmentErrorCodes]

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export const StaffShiftAssignmentErrorMessages: Record<StaffShiftAssignmentErrorCode, string> = {
  [StaffShiftAssignmentErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [StaffShiftAssignmentErrorCodes.VAL_INVALID_DATE_RANGE]: 'Invalid date range. End date must be after start date',
  [StaffShiftAssignmentErrorCodes.NF_NOT_FOUND]: 'Staff shift assignment not found',
  [StaffShiftAssignmentErrorCodes.NF_STAFF_NOT_FOUND]: 'Staff member not found',
  [StaffShiftAssignmentErrorCodes.NF_SHIFT_NOT_FOUND]: 'Shift not found',
  [StaffShiftAssignmentErrorCodes.CONF_OVERLAP]: 'Staff member already has an overlapping shift assignment',
  [StaffShiftAssignmentErrorCodes.CONF_ALREADY_ASSIGNED]: 'Staff member is already assigned to this shift',
  [StaffShiftAssignmentErrorCodes.BIZ_SHIFT_INACTIVE]: 'Cannot assign to an inactive shift',
  [StaffShiftAssignmentErrorCodes.BIZ_STAFF_INACTIVE]: 'Cannot assign an inactive staff member',
  [StaffShiftAssignmentErrorCodes.BIZ_CANNOT_END_PAST]: 'Cannot set end date in the past',
  [StaffShiftAssignmentErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [StaffShiftAssignmentErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class StaffShiftAssignmentError extends Error {
  public readonly code: StaffShiftAssignmentErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: StaffShiftAssignmentErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || StaffShiftAssignmentErrorMessages[code])
    this.name = 'StaffShiftAssignmentError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: StaffShiftAssignmentErrorCode): number {
    if (code.includes('_VAL_')) return 400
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

export function assignmentNotFoundError(id: string): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.NF_NOT_FOUND,
    'Staff shift assignment not found',
    { id }
  )
}

export function staffNotFoundError(staffMemberId: string): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.NF_STAFF_NOT_FOUND,
    'Staff member not found',
    { staffMemberId }
  )
}

export function shiftNotFoundError(shiftId: string): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.NF_SHIFT_NOT_FOUND,
    'Shift not found',
    { shiftId }
  )
}

export function overlapError(
  staffMemberId: string,
  existingShiftName: string,
  overlapPeriod: { from: Date; to: Date | null }
): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.CONF_OVERLAP,
    `Staff member already assigned to "${existingShiftName}" during this period`,
    { staffMemberId, existingShiftName, overlapPeriod }
  )
}

export function shiftInactiveError(shiftId: string): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.BIZ_SHIFT_INACTIVE,
    'Cannot assign to an inactive shift',
    { shiftId }
  )
}

export function staffInactiveError(staffMemberId: string): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(
    StaffShiftAssignmentErrorCodes.BIZ_STAFF_INACTIVE,
    'Cannot assign an inactive staff member',
    { staffMemberId }
  )
}

export function invalidDateRangeError(): StaffShiftAssignmentError {
  return new StaffShiftAssignmentError(StaffShiftAssignmentErrorCodes.VAL_INVALID_DATE_RANGE)
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

export function isStaffShiftAssignmentError(error: unknown): error is StaffShiftAssignmentError {
  return error instanceof StaffShiftAssignmentError
}
