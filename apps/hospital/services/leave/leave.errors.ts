/**
 * Leave Errors
 * Location: apps/hospital/services/leave/leave.errors.ts
 * COMPLIANCE: DISHA - No PII in error messages
 * Requirements: 6.4, 6.7, 6.9
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const LeaveErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_LEAVE_VAL_INVALID_INPUT',
  VAL_INVALID_DATE_RANGE: 'HOSP_LEAVE_VAL_INVALID_DATE_RANGE',
  VAL_PAST_DATE: 'HOSP_LEAVE_VAL_PAST_DATE',
  VAL_MEDICAL_CERT_REQUIRED: 'HOSP_LEAVE_VAL_MEDICAL_CERT_REQUIRED',
  VAL_HANDOVER_REQUIRED: 'HOSP_LEAVE_VAL_HANDOVER_REQUIRED',
  VAL_REJECTION_REASON_REQUIRED: 'HOSP_LEAVE_VAL_REJECTION_REASON_REQUIRED',
  
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_LEAVE_NF_NOT_FOUND',
  NF_STAFF_NOT_FOUND: 'HOSP_LEAVE_NF_STAFF_NOT_FOUND',
  NF_HANDOVER_STAFF_NOT_FOUND: 'HOSP_LEAVE_NF_HANDOVER_STAFF_NOT_FOUND',
  
  // Conflict (409)
  CONF_OVERLAP: 'HOSP_LEAVE_CONF_OVERLAP',
  CONF_ALREADY_APPROVED: 'HOSP_LEAVE_CONF_ALREADY_APPROVED',
  CONF_ALREADY_CANCELLED: 'HOSP_LEAVE_CONF_ALREADY_CANCELLED',
  
  // Business (422)
  BIZ_INSUFFICIENT_BALANCE: 'HOSP_LEAVE_BIZ_INSUFFICIENT_BALANCE',
  BIZ_CANNOT_MODIFY_APPROVED: 'HOSP_LEAVE_BIZ_CANNOT_MODIFY_APPROVED',
  BIZ_CANNOT_CANCEL_PAST: 'HOSP_LEAVE_BIZ_CANNOT_CANCEL_PAST',
  BIZ_CANNOT_APPROVE_OWN: 'HOSP_LEAVE_BIZ_CANNOT_APPROVE_OWN',
  BIZ_INVALID_STATUS_TRANSITION: 'HOSP_LEAVE_BIZ_INVALID_STATUS_TRANSITION',
  BIZ_LEAVE_ALREADY_STARTED: 'HOSP_LEAVE_BIZ_LEAVE_ALREADY_STARTED',
  
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_LEAVE_SYS_DATABASE_ERROR',
  SYS_NOTIFICATION_FAILED: 'HOSP_LEAVE_SYS_NOTIFICATION_FAILED',
  SYS_UNEXPECTED: 'HOSP_LEAVE_SYS_UNEXPECTED',
} as const

export type LeaveErrorCode = typeof LeaveErrorCodes[keyof typeof LeaveErrorCodes]

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

export const LeaveErrorMessages: Record<LeaveErrorCode, string> = {
  [LeaveErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [LeaveErrorCodes.VAL_INVALID_DATE_RANGE]: 'End date must be after or equal to start date',
  [LeaveErrorCodes.VAL_PAST_DATE]: 'Cannot apply leave for past dates',
  [LeaveErrorCodes.VAL_MEDICAL_CERT_REQUIRED]: 'Medical certificate is required for sick leave',
  [LeaveErrorCodes.VAL_HANDOVER_REQUIRED]: 'Handover person is required for leave longer than 3 days',
  [LeaveErrorCodes.VAL_REJECTION_REASON_REQUIRED]: 'Rejection reason is required',
  [LeaveErrorCodes.NF_NOT_FOUND]: 'Leave request not found',
  [LeaveErrorCodes.NF_STAFF_NOT_FOUND]: 'Staff member not found',
  [LeaveErrorCodes.NF_HANDOVER_STAFF_NOT_FOUND]: 'Handover staff member not found',
  [LeaveErrorCodes.CONF_OVERLAP]: 'Leave dates overlap with existing approved leave',
  [LeaveErrorCodes.CONF_ALREADY_APPROVED]: 'Leave request has already been approved',
  [LeaveErrorCodes.CONF_ALREADY_CANCELLED]: 'Leave request has already been cancelled',
  [LeaveErrorCodes.BIZ_INSUFFICIENT_BALANCE]: 'Insufficient leave balance',
  [LeaveErrorCodes.BIZ_CANNOT_MODIFY_APPROVED]: 'Cannot modify an approved leave request',
  [LeaveErrorCodes.BIZ_CANNOT_CANCEL_PAST]: 'Cannot cancel leave that has already started',
  [LeaveErrorCodes.BIZ_CANNOT_APPROVE_OWN]: 'Cannot approve your own leave request',
  [LeaveErrorCodes.BIZ_INVALID_STATUS_TRANSITION]: 'Invalid status transition',
  [LeaveErrorCodes.BIZ_LEAVE_ALREADY_STARTED]: 'Cannot modify leave that has already started',
  [LeaveErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [LeaveErrorCodes.SYS_NOTIFICATION_FAILED]: 'Failed to send notification',
  [LeaveErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class LeaveError extends Error {
  public readonly code: LeaveErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: LeaveErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || LeaveErrorMessages[code])
    this.name = 'LeaveError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: LeaveErrorCode): number {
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

export function leaveNotFoundError(id: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.NF_NOT_FOUND,
    `Leave request with ID ${id} not found`,
    { leaveId: id }
  )
}

export function staffNotFoundError(staffMemberId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.NF_STAFF_NOT_FOUND,
    'Staff member not found',
    { staffMemberId }
  )
}

export function handoverStaffNotFoundError(staffMemberId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.NF_HANDOVER_STAFF_NOT_FOUND,
    'Handover staff member not found',
    { handoverTo: staffMemberId }
  )
}

export function leaveOverlapError(
  fromDate: Date,
  toDate: Date,
  existingLeaveId: string
): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.CONF_OVERLAP,
    'Leave dates overlap with existing approved leave',
    { fromDate, toDate, existingLeaveId }
  )
}

export function insufficientBalanceError(
  leaveType: string,
  requested: number,
  available: number
): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_INSUFFICIENT_BALANCE,
    `Insufficient ${leaveType} leave balance. Requested: ${requested}, Available: ${available}`,
    { leaveType, requested, available }
  )
}

export function invalidDateRangeError(fromDate: Date, toDate: Date): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.VAL_INVALID_DATE_RANGE,
    'End date must be after or equal to start date',
    { fromDate, toDate }
  )
}

export function pastDateError(date: Date): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.VAL_PAST_DATE,
    'Cannot apply leave for past dates',
    { date }
  )
}

export function medicalCertificateRequiredError(): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.VAL_MEDICAL_CERT_REQUIRED,
    'Medical certificate is required for sick leave'
  )
}

export function handoverRequiredError(totalDays: number): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.VAL_HANDOVER_REQUIRED,
    `Handover person is required for leave longer than 3 days`,
    { totalDays }
  )
}

export function alreadyApprovedError(leaveId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.CONF_ALREADY_APPROVED,
    'Leave request has already been approved',
    { leaveId }
  )
}

export function alreadyCancelledError(leaveId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.CONF_ALREADY_CANCELLED,
    'Leave request has already been cancelled',
    { leaveId }
  )
}

export function cannotModifyApprovedError(leaveId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_CANNOT_MODIFY_APPROVED,
    'Cannot modify an approved leave request',
    { leaveId }
  )
}

export function cannotCancelPastLeaveError(leaveId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_CANNOT_CANCEL_PAST,
    'Cannot cancel leave that has already started',
    { leaveId }
  )
}

export function cannotApproveOwnLeaveError(): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_CANNOT_APPROVE_OWN,
    'Cannot approve your own leave request'
  )
}

export function leaveAlreadyStartedError(leaveId: string): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_LEAVE_ALREADY_STARTED,
    'Cannot modify leave that has already started',
    { leaveId }
  )
}

export function rejectionReasonRequiredError(): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.VAL_REJECTION_REASON_REQUIRED,
    'Rejection reason is required when rejecting a leave request'
  )
}

export function invalidStatusTransitionError(
  currentStatus: string,
  targetStatus: string
): LeaveError {
  return new LeaveError(
    LeaveErrorCodes.BIZ_INVALID_STATUS_TRANSITION,
    `Cannot transition from ${currentStatus} to ${targetStatus}`,
    { currentStatus, targetStatus }
  )
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

export function isLeaveError(error: unknown): error is LeaveError {
  return error instanceof LeaveError
}
