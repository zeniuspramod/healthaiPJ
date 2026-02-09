/**
 * Attendance Contract
 * Location: apps/hospital/services/attendance/attendance.contract.ts
 * Requirements: 5.1, 5.4, 5.6
 */

import { z } from 'zod'

// ============================================================================
// ENUMS
// ============================================================================

// Attendance Status (Requirement 5.4)
export const attendanceStatusEnum = z.enum([
  'present',
  'absent',
  'half_day',
  'on_leave',
  'holiday',
  'week_off',
])
export type AttendanceStatus = z.infer<typeof attendanceStatusEnum>

// Approval Status
export const approvalStatusEnum = z.enum(['pending', 'approved', 'rejected'])
export type ApprovalStatus = z.infer<typeof approvalStatusEnum>

// ============================================================================
// CONSTANTS
// ============================================================================

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  half_day: 'Half Day',
  on_leave: 'On Leave',
  holiday: 'Holiday',
  week_off: 'Week Off',
}

export const STANDARD_WORK_HOURS = 8
export const HALF_DAY_HOURS = 4
export const LATE_THRESHOLD_MINUTES = 15
export const EARLY_DEPARTURE_THRESHOLD_MINUTES = 15

// ============================================================================
// VALIDATORS
// ============================================================================

// Time format validation (HH:MM)
export const timeFormatSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format. Use HH:MM (24-hour)')

// Date validation (for attendance date)
export const attendanceDateSchema = z.coerce.date()

// ============================================================================
// PAGINATION
// ============================================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// ============================================================================
// CREATE REQUEST (Manual Entry - Requirement 5.7)
// ============================================================================

export const createAttendanceRequestSchema = z.object({
  staffMemberId: z.string().cuid('Invalid staff member ID'),
  date: attendanceDateSchema,
  checkInTime: z.coerce.date().optional(),
  checkOutTime: z.coerce.date().optional(),
  status: attendanceStatusEnum,
  remarks: z.string().max(500).optional(),
  checkInLocation: z.string().max(200).optional(),
  checkOutLocation: z.string().max(200).optional(),
})

export type CreateAttendanceRequest = z.infer<typeof createAttendanceRequestSchema>

// ============================================================================
// UPDATE REQUEST
// ============================================================================

export const updateAttendanceRequestSchema = z.object({
  checkInTime: z.coerce.date().optional(),
  checkOutTime: z.coerce.date().optional(),
  status: attendanceStatusEnum.optional(),
  remarks: z.string().max(500).optional(),
  checkInLocation: z.string().max(200).optional(),
  checkOutLocation: z.string().max(200).optional(),
})

export type UpdateAttendanceRequest = z.infer<typeof updateAttendanceRequestSchema>

// ============================================================================
// CHECK-IN/CHECK-OUT REQUEST (Requirement 5.1)
// ============================================================================

export const checkInRequestSchema = z.object({
  staffMemberId: z.string().cuid('Invalid staff member ID'),
  checkInTime: z.coerce.date().optional(), // Defaults to now
  location: z.string().max(200).optional(),
  remarks: z.string().max(500).optional(),
})

export type CheckInRequest = z.infer<typeof checkInRequestSchema>

export const checkOutRequestSchema = z.object({
  staffMemberId: z.string().cuid('Invalid staff member ID'),
  checkOutTime: z.coerce.date().optional(), // Defaults to now
  location: z.string().max(200).optional(),
  remarks: z.string().max(500).optional(),
})

export type CheckOutRequest = z.infer<typeof checkOutRequestSchema>

// ============================================================================
// APPROVAL REQUEST (Requirement 5.8)
// ============================================================================

export const approveAttendanceRequestSchema = z.object({
  attendanceId: z.string().cuid('Invalid attendance ID'),
  approved: z.boolean(),
  remarks: z.string().max(500).optional(),
})

export type ApproveAttendanceRequest = z.infer<typeof approveAttendanceRequestSchema>

// ============================================================================
// QUERY SCHEMA (Requirement 5.6 - Date Range)
// ============================================================================

export const queryAttendanceSchema = z.object({
  staffMemberId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  status: attendanceStatusEnum.optional(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  isLate: z.coerce.boolean().optional(),
  isEarlyDeparture: z.coerce.boolean().optional(),
  approvalStatus: approvalStatusEnum.optional(),
  sortBy: z.enum(['date', 'staffMemberId', 'status', 'createdAt']).default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema)

export type QueryAttendanceParams = z.infer<typeof queryAttendanceSchema>

// ============================================================================
// SUMMARY QUERY SCHEMA (Requirement 5.6)
// ============================================================================

export const attendanceSummaryQuerySchema = z.object({
  staffMemberId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
})

export type AttendanceSummaryQuery = z.infer<typeof attendanceSummaryQuerySchema>

// ============================================================================
// EXPORT QUERY SCHEMA (Requirement 5.9)
// ============================================================================

export const attendanceExportQuerySchema = z.object({
  staffMemberId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  format: z.enum(['csv', 'excel']).default('csv'),
})

export type AttendanceExportQuery = z.infer<typeof attendanceExportQuerySchema>

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

export const attendanceResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  staffMemberId: z.string(),
  
  // Date and Times
  date: z.date(),
  checkInTime: z.date().nullable(),
  checkOutTime: z.date().nullable(),
  
  // Calculated Fields (Requirement 5.2, 5.3)
  workingHours: z.number().nullable(),
  overtimeHours: z.number().nullable(),
  
  // Status (Requirement 5.4)
  status: attendanceStatusEnum,
  
  // Late/Early Flags (Requirement 5.5)
  isLate: z.boolean(),
  lateByMinutes: z.number().nullable(),
  isEarlyDeparture: z.boolean(),
  earlyByMinutes: z.number().nullable(),
  
  // Location
  checkInLocation: z.string().nullable(),
  checkOutLocation: z.string().nullable(),
  
  // Notes
  remarks: z.string().nullable(),
  
  // Approval (Requirement 5.8)
  approvedBy: z.string().nullable(),
  approvedAt: z.date().nullable(),
  
  // Timestamps
  createdAt: z.date(),
  updatedAt: z.date(),
  
  // Included Relations
  staffMember: z.object({
    id: z.string(),
    employeeId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    designation: z.string(),
    departmentId: z.string().nullable(),
  }).optional(),
})

export type AttendanceResponse = z.infer<typeof attendanceResponseSchema>

export const attendanceListResponseSchema = z.object({
  data: z.array(attendanceResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

export type AttendanceListResponse = z.infer<typeof attendanceListResponseSchema>

// ============================================================================
// SUMMARY RESPONSE SCHEMA (Requirement 5.6)
// ============================================================================

export const attendanceSummaryResponseSchema = z.object({
  staffMemberId: z.string(),
  staffName: z.string(),
  employeeId: z.string(),
  departmentName: z.string().nullable(),
  
  // Period
  fromDate: z.date(),
  toDate: z.date(),
  totalDays: z.number(),
  
  // Attendance Counts
  presentDays: z.number(),
  absentDays: z.number(),
  halfDays: z.number(),
  leaveDays: z.number(),
  holidays: z.number(),
  weekOffs: z.number(),
  
  // Hours
  totalWorkingHours: z.number(),
  totalOvertimeHours: z.number(),
  averageWorkingHours: z.number(),
  
  // Late/Early Stats
  lateDays: z.number(),
  earlyDepartureDays: z.number(),
  totalLateMinutes: z.number(),
  totalEarlyMinutes: z.number(),
  
  // Attendance Percentage
  attendancePercentage: z.number(),
})

export type AttendanceSummaryResponse = z.infer<typeof attendanceSummaryResponseSchema>

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateCreateAttendanceRequest(data: unknown): CreateAttendanceRequest {
  return createAttendanceRequestSchema.parse(data)
}

export function validateUpdateAttendanceRequest(data: unknown): UpdateAttendanceRequest {
  return updateAttendanceRequestSchema.parse(data)
}

export function validateQueryAttendanceParams(data: unknown): QueryAttendanceParams {
  return queryAttendanceSchema.parse(data)
}

export function validateCheckInRequest(data: unknown): CheckInRequest {
  return checkInRequestSchema.parse(data)
}

export function validateCheckOutRequest(data: unknown): CheckOutRequest {
  return checkOutRequestSchema.parse(data)
}

export function validateApproveAttendanceRequest(data: unknown): ApproveAttendanceRequest {
  return approveAttendanceRequestSchema.parse(data)
}

export function validateAttendanceSummaryQuery(data: unknown): AttendanceSummaryQuery {
  return attendanceSummaryQuerySchema.parse(data)
}

export function validateAttendanceExportQuery(data: unknown): AttendanceExportQuery {
  return attendanceExportQuerySchema.parse(data)
}
