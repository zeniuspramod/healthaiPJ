/**
 * Attendance Errors
 * Location: apps/hospital/services/attendance/attendance.errors.ts
 * Requirements: 5.1, 5.7, 5.8
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const AttendanceErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_ATTENDANCE_VAL_INVALID_INPUT',
  VAL_MISSING_REQUIRED: 'HOSP_ATTENDANCE_VAL_MISSING_REQUIRED',
  VAL_INVALID_DATE_RANGE: 'HOSP_ATTENDANCE_VAL_INVALID_DATE_RANGE',
  VAL_CHECKOUT_BEFORE_CHECKIN: 'HOSP_ATTENDANCE_VAL_CHECKOUT_BEFORE_CHECKIN',
  VAL_FUTURE_DATE: 'HOSP_ATTENDANCE_VAL_FUTURE_DATE',
  
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_ATTENDANCE_NF_NOT_FOUND',
  NF_STAFF_NOT_FOUND: 'HOSP_ATTENDANCE_NF_STAFF_NOT_FOUND',
  NF_SHIFT_NOT_FOUND: 'HOSP_ATTENDANCE_NF_SHIFT_NOT_FOUND',
  
  // Conflict (409)
  CONF_DUPLICATE: 'HOSP_ATTENDANCE_CONF_DUPLICATE',
  CONF_ALREADY_CHECKED_IN: 'HOSP_ATTENDANCE_CONF_ALREADY_CHECKED_IN',
  CONF_ALREADY_CHECKED_OUT: 'HOSP_ATTENDANCE_CONF_ALREADY_CHECKED_OUT',
  CONF_NOT_CHECKED_IN: 'HOSP_ATTENDANCE_CONF_NOT_CHECKED_IN',
  
  // Business (422)
  BIZ_INVALID_STATE: 'HOSP_ATTENDANCE_BIZ_INVALID_STATE',
  BIZ_ALREADY_APPROVED: 'HOSP_ATTENDANCE_BIZ_ALREADY_APPROVED',
  BIZ_CANNOT_MODIFY_APPROVED: 'HOSP_ATTENDANCE_BIZ_CANNOT_MODIFY_APPROVED',
  BIZ_STAFF_ON_LEAVE: 'HOSP_ATTENDANCE_BIZ_STAFF_ON_LEAVE',
  
  // Authorization (403)
  AUTH_NOT_AUTHORIZED: 'HOSP_ATTENDANCE_AUTH_NOT_AUTHORIZED',
  AUTH_CANNOT_APPROVE_OWN: 'HOSP_ATTENDANCE_AUTH_CANNOT_APPROVE_OWN',
  
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_ATTENDANCE_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_ATTENDANCE_SYS_UNEXPECTED',
} as const

export type AttendanceErrorCode = typeof AttendanceErrorCodes[keyof typeof AttendanceErrorCodes]

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

export const AttendanceErrorMessages: Record<AttendanceErrorCode, string> = {
  [AttendanceErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [AttendanceErrorCodes.VAL_MISSING_REQUIRED]: 'Required field is missing',
  [AttendanceErrorCodes.VAL_INVALID_DATE_RANGE]: 'Invalid date range: from date must be before to date',
  [AttendanceErrorCodes.VAL_CHECKOUT_BEFORE_CHECKIN]: 'Check-out time cannot be before check-in time',
  [AttendanceErrorCodes.VAL_FUTURE_DATE]: 'Cannot record attendance for future dates',
  [AttendanceErrorCodes.NF_NOT_FOUND]: 'Attendance record not found',
  [AttendanceErrorCodes.NF_STAFF_NOT_FOUND]: 'Staff member not found',
  [AttendanceErrorCodes.NF_SHIFT_NOT_FOUND]: 'Shift assignment not found for staff member',
  [AttendanceErrorCodes.CONF_DUPLICATE]: 'Attendance record already exists for this date',
  [AttendanceErrorCodes.CONF_ALREADY_CHECKED_IN]: 'Staff member has already checked in today',
  [AttendanceErrorCodes.CONF_ALREADY_CHECKED_OUT]: 'Staff member has already checked out today',
  [AttendanceErrorCodes.CONF_NOT_CHECKED_IN]: 'Staff member has not checked in today',
  [AttendanceErrorCodes.BIZ_INVALID_STATE]: 'Operation not allowed in current state',
  [AttendanceErrorCodes.BIZ_ALREADY_APPROVED]: 'Attendance record has already been approved',
  [AttendanceErrorCodes.BIZ_CANNOT_MODIFY_APPROVED]: 'Cannot modify an approved attendance record',
  [AttendanceErrorCodes.BIZ_STAFF_ON_LEAVE]: 'Staff member is on approved leave for this date',
  [AttendanceErrorCodes.AUTH_NOT_AUTHORIZED]: 'Not authorized to perform this action',
  [AttendanceErrorCodes.AUTH_CANNOT_APPROVE_OWN]: 'Cannot approve your own attendance record',
  [AttendanceErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [AttendanceErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class AttendanceError extends Error {
  public readonly code: AttendanceErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: AttendanceErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || AttendanceErrorMessages[code])
    this.name = 'AttendanceError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: AttendanceErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_AUTH_')) return 403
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

export function attendanceNotFoundError(id: string): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.NF_NOT_FOUND,
    `Attendance record with ID ${id} not found`,
    { id }
  )
}

export function attendanceDuplicateError(staffMemberId: string, date: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.CONF_DUPLICATE,
    'Attendance record already exists for this staff member on this date',
    { staffMemberId, date: date.toISOString() }
  )
}

export function staffNotFoundError(staffMemberId: string): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.NF_STAFF_NOT_FOUND,
    'Staff member not found',
    { staffMemberId }
  )
}

export function alreadyCheckedInError(staffMemberId: string, date: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.CONF_ALREADY_CHECKED_IN,
    'Staff member has already checked in today',
    { staffMemberId, date: date.toISOString() }
  )
}

export function alreadyCheckedOutError(staffMemberId: string, date: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.CONF_ALREADY_CHECKED_OUT,
    'Staff member has already checked out today',
    { staffMemberId, date: date.toISOString() }
  )
}

export function notCheckedInError(staffMemberId: string, date: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.CONF_NOT_CHECKED_IN,
    'Staff member has not checked in today',
    { staffMemberId, date: date.toISOString() }
  )
}

export function checkoutBeforeCheckinError(): AttendanceError {
  return new AttendanceError(AttendanceErrorCodes.VAL_CHECKOUT_BEFORE_CHECKIN)
}

export function futureDateError(date: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.VAL_FUTURE_DATE,
    'Cannot record attendance for future dates',
    { date: date.toISOString() }
  )
}

export function alreadyApprovedError(id: string): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.BIZ_ALREADY_APPROVED,
    'Attendance record has already been approved',
    { id }
  )
}

export function cannotModifyApprovedError(id: string): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.BIZ_CANNOT_MODIFY_APPROVED,
    'Cannot modify an approved attendance record',
    { id }
  )
}

export function cannotApproveOwnError(): AttendanceError {
  return new AttendanceError(AttendanceErrorCodes.AUTH_CANNOT_APPROVE_OWN)
}

export function invalidDateRangeError(fromDate: Date, toDate: Date): AttendanceError {
  return new AttendanceError(
    AttendanceErrorCodes.VAL_INVALID_DATE_RANGE,
    'Invalid date range: from date must be before to date',
    { fromDate: fromDate.toISOString(), toDate: toDate.toISOString() }
  )
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

export function isAttendanceError(error: unknown): error is AttendanceError {
  return error instanceof AttendanceError
}
