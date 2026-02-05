/**
 * Shift Domain Exports
 * Location: apps/hospital/services/shift/index.ts
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Shift Contract (client-safe)
export {
  shiftTypeEnum,
  dayOfWeekEnum,
  createShiftRequestSchema,
  updateShiftRequestSchema,
  queryShiftSchema,
  shiftResponseSchema,
  shiftListResponseSchema,
  validateCreateShiftRequest,
  validateUpdateShiftRequest,
  validateQueryShiftParams,
  calculateShiftDuration,
  formatTimeDisplay,
  type ShiftType,
  type DayOfWeek,
  type CreateShiftRequest,
  type UpdateShiftRequest,
  type QueryShiftParams,
  type ShiftResponse,
  type ShiftListResponse,
} from './shift.contract'

// Shift Errors (client-safe)
export {
  ShiftErrorCodes,
  ShiftErrorMessages,
  ShiftError,
  shiftNotFoundError,
  shiftDuplicateCodeError,
  shiftDuplicateNameError,
  shiftHasAssignmentsError,
  shiftDepartmentNotFoundError,
  shiftRotationalRequiresDaysError,
  shiftValidationError,
  isShiftError,
  type ShiftErrorCode,
} from './shift.errors'

// Staff Shift Assignment Contract (client-safe)
export {
  createStaffShiftAssignmentSchema,
  bulkStaffShiftAssignmentSchema,
  endStaffShiftAssignmentSchema,
  queryStaffShiftAssignmentSchema,
  staffShiftAssignmentResponseSchema,
  staffShiftAssignmentListResponseSchema,
  validateCreateStaffShiftAssignment,
  validateBulkStaffShiftAssignment,
  validateQueryStaffShiftAssignmentParams,
  type CreateStaffShiftAssignment,
  type BulkStaffShiftAssignment,
  type QueryStaffShiftAssignmentParams,
  type StaffShiftAssignmentResponse,
  type StaffShiftAssignmentListResponse,
} from './staff-shift-assignment.contract'

// Staff Shift Assignment Errors (client-safe)
// Note: shiftNotFoundError is renamed to avoid conflict with shift.errors.ts
export {
  StaffShiftAssignmentErrorCodes,
  StaffShiftAssignmentErrorMessages,
  StaffShiftAssignmentError,
  assignmentNotFoundError,
  staffNotFoundError,
  shiftNotFoundError as assignmentShiftNotFoundError,
  overlapError,
  shiftInactiveError,
  staffInactiveError,
  invalidDateRangeError,
  isStaffShiftAssignmentError,
  type StaffShiftAssignmentErrorCode,
} from './staff-shift-assignment.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { ShiftService } from '@/services/shift/shift.service'
// import { ShiftRepository } from '@/services/shift/shift.repository'
// import { StaffShiftAssignmentService } from '@/services/shift/staff-shift-assignment.service'
// import { StaffShiftAssignmentRepository } from '@/services/shift/staff-shift-assignment.repository'
