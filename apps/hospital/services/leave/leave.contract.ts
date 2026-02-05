/**
 * Leave Contract
 * Location: apps/hospital/services/leave/leave.contract.ts
 * Requirements: 6.1, 6.2, 6.4, 6.5, 6.6
 */

import { z } from 'zod'

// ============================================================================
// ENUMS (Requirement 6.2, 6.4)
// ============================================================================

// Leave Types (Requirement 6.2)
export const leaveTypeEnum = z.enum([
  'casual',
  'sick',
  'earned',
  'maternity',
  'paternity',
  'unpaid',
  'compensatory',
])
export type LeaveType = z.infer<typeof leaveTypeEnum>

// Leave Status (Requirement 6.4)
export const leaveStatusEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'cancelled',
])
export type LeaveStatus = z.infer<typeof leaveStatusEnum>

// ============================================================================
// CONSTANTS
// ============================================================================

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  casual: 'Casual Leave',
  sick: 'Sick Leave',
  earned: 'Earned Leave',
  maternity: 'Maternity Leave',
  paternity: 'Paternity Leave',
  unpaid: 'Unpaid Leave',
  compensatory: 'Compensatory Off',
}

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

// Default leave balance per year (can be configured per tenant)
export const DEFAULT_LEAVE_BALANCE: Record<LeaveType, number> = {
  casual: 12,
  sick: 12,
  earned: 15,
  maternity: 182, // 26 weeks
  paternity: 15,
  unpaid: 0, // Unlimited
  compensatory: 0, // Earned through overtime
}

// Leave types that require medical certificate
export const MEDICAL_CERTIFICATE_REQUIRED_TYPES: LeaveType[] = ['sick']

// Leave types with no balance limit
export const UNLIMITED_LEAVE_TYPES: LeaveType[] = ['unpaid']

// Minimum days for long leave (requires handover)
export const LONG_LEAVE_THRESHOLD_DAYS = 3

// ============================================================================
// VALIDATORS
// ============================================================================

// Indian phone validation
export const indianPhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Invalid mobile number')

// Date validation
export const leaveDateSchema = z.coerce.date()

// ============================================================================
// PAGINATION
// ============================================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// ============================================================================
// APPLY LEAVE REQUEST (Requirement 6.1, 6.3, 6.5)
// ============================================================================

export const applyLeaveRequestSchema = z.object({
  staffMemberId: z.string().cuid('Invalid staff member ID'),
  leaveType: leaveTypeEnum,
  fromDate: leaveDateSchema,
  toDate: leaveDateSchema,
  totalDays: z.number().min(0.5, 'Minimum leave is half day').max(365, 'Maximum leave is 365 days'),
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(1000),
  medicalCertificateUrl: z.string().url().optional(), // Requirement 6.3
  handoverTo: z.string().cuid().optional(), // Requirement 6.5
  handoverNotes: z.string().max(500).optional(),
  contactNumber: indianPhoneSchema.optional(),
  emergencyContact: z.string().max(100).optional(),
})

export type ApplyLeaveRequest = z.infer<typeof applyLeaveRequestSchema>

// ============================================================================
// UPDATE LEAVE REQUEST
// ============================================================================

export const updateLeaveRequestSchema = z.object({
  reason: z.string().min(10).max(1000).optional(),
  medicalCertificateUrl: z.string().url().optional(),
  handoverTo: z.string().cuid().optional(),
  handoverNotes: z.string().max(500).optional(),
  contactNumber: indianPhoneSchema.optional(),
  emergencyContact: z.string().max(100).optional(),
})

export type UpdateLeaveRequest = z.infer<typeof updateLeaveRequestSchema>

// ============================================================================
// APPROVAL REQUEST (Requirement 6.4)
// ============================================================================

export const approveLeaveRequestSchema = z.object({
  leaveId: z.string().cuid('Invalid leave ID'),
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().max(500).optional(),
})

export type ApproveLeaveRequest = z.infer<typeof approveLeaveRequestSchema>

// ============================================================================
// CANCEL LEAVE REQUEST (Requirement 6.9)
// ============================================================================

export const cancelLeaveRequestSchema = z.object({
  leaveId: z.string().cuid('Invalid leave ID'),
  cancellationReason: z.string().min(10, 'Reason must be at least 10 characters').max(500),
})

export type CancelLeaveRequest = z.infer<typeof cancelLeaveRequestSchema>

// ============================================================================
// QUERY SCHEMA
// ============================================================================

export const queryLeaveSchema = z.object({
  staffMemberId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  leaveType: leaveTypeEnum.optional(),
  status: leaveStatusEnum.optional(),
  fromDate: leaveDateSchema.optional(),
  toDate: leaveDateSchema.optional(),
  sortBy: z.enum(['fromDate', 'appliedAt', 'status', 'createdAt']).default('appliedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema)

export type QueryLeaveParams = z.infer<typeof queryLeaveSchema>

// ============================================================================
// LEAVE BALANCE QUERY (Requirement 6.6)
// ============================================================================

export const leaveBalanceQuerySchema = z.object({
  staffMemberId: z.string().cuid('Invalid staff member ID'),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
})

export type LeaveBalanceQuery = z.infer<typeof leaveBalanceQuerySchema>

// ============================================================================
// LEAVE CALENDAR QUERY (Requirement 6.10)
// ============================================================================

export const leaveCalendarQuerySchema = z.object({
  departmentId: z.string().cuid().optional(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
})

export type LeaveCalendarQuery = z.infer<typeof leaveCalendarQuerySchema>

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

export const leaveResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  staffMemberId: z.string(),
  
  // Leave Details
  leaveType: leaveTypeEnum,
  fromDate: z.date(),
  toDate: z.date(),
  totalDays: z.number(),
  reason: z.string(),
  
  // Medical Certificate (Requirement 6.3)
  medicalCertificateUrl: z.string().nullable(),
  
  // Status (Requirement 6.4)
  status: leaveStatusEnum,
  
  // Approval Workflow
  appliedAt: z.date(),
  approvedBy: z.string().nullable(),
  approvedAt: z.date().nullable(),
  rejectedBy: z.string().nullable(),
  rejectedAt: z.date().nullable(),
  rejectionReason: z.string().nullable(),
  
  // Cancellation (Requirement 6.9)
  cancelledAt: z.date().nullable(),
  cancellationReason: z.string().nullable(),
  
  // Contact During Leave
  contactNumber: z.string().nullable(),
  emergencyContact: z.string().nullable(),
  
  // Handover (Requirement 6.5)
  handoverTo: z.string().nullable(),
  handoverNotes: z.string().nullable(),
  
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
  
  handoverPerson: z.object({
    id: z.string(),
    employeeId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }).nullable().optional(),
})

export type LeaveResponse = z.infer<typeof leaveResponseSchema>

export const leaveListResponseSchema = z.object({
  data: z.array(leaveResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

export type LeaveListResponse = z.infer<typeof leaveListResponseSchema>

// ============================================================================
// LEAVE BALANCE RESPONSE (Requirement 6.6)
// ============================================================================

export const leaveBalanceItemSchema = z.object({
  leaveType: leaveTypeEnum,
  label: z.string(),
  entitled: z.number(),
  taken: z.number(),
  pending: z.number(),
  available: z.number(),
})

export type LeaveBalanceItem = z.infer<typeof leaveBalanceItemSchema>

export const leaveBalanceResponseSchema = z.object({
  staffMemberId: z.string(),
  staffName: z.string(),
  employeeId: z.string(),
  year: z.number(),
  balances: z.array(leaveBalanceItemSchema),
})

export type LeaveBalanceResponse = z.infer<typeof leaveBalanceResponseSchema>

// ============================================================================
// LEAVE CALENDAR RESPONSE (Requirement 6.10)
// ============================================================================

export const leaveCalendarEntrySchema = z.object({
  id: z.string(),
  staffMemberId: z.string(),
  staffName: z.string(),
  employeeId: z.string(),
  departmentName: z.string().nullable(),
  leaveType: leaveTypeEnum,
  fromDate: z.date(),
  toDate: z.date(),
  totalDays: z.number(),
  status: leaveStatusEnum,
})

export type LeaveCalendarEntry = z.infer<typeof leaveCalendarEntrySchema>

export const leaveCalendarResponseSchema = z.object({
  month: z.number(),
  year: z.number(),
  departmentId: z.string().nullable(),
  entries: z.array(leaveCalendarEntrySchema),
})

export type LeaveCalendarResponse = z.infer<typeof leaveCalendarResponseSchema>

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateApplyLeaveRequest(data: unknown): ApplyLeaveRequest {
  return applyLeaveRequestSchema.parse(data)
}

export function validateUpdateLeaveRequest(data: unknown): UpdateLeaveRequest {
  return updateLeaveRequestSchema.parse(data)
}

export function validateApproveLeaveRequest(data: unknown): ApproveLeaveRequest {
  return approveLeaveRequestSchema.parse(data)
}

export function validateCancelLeaveRequest(data: unknown): CancelLeaveRequest {
  return cancelLeaveRequestSchema.parse(data)
}

export function validateQueryLeaveParams(data: unknown): QueryLeaveParams {
  return queryLeaveSchema.parse(data)
}

export function validateLeaveBalanceQuery(data: unknown): LeaveBalanceQuery {
  return leaveBalanceQuerySchema.parse(data)
}

export function validateLeaveCalendarQuery(data: unknown): LeaveCalendarQuery {
  return leaveCalendarQuerySchema.parse(data)
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate total days between two dates (inclusive)
 */
export function calculateLeaveDays(fromDate: Date, toDate: Date): number {
  const diffTime = Math.abs(toDate.getTime() - fromDate.getTime())
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
}

/**
 * Check if leave type requires medical certificate
 */
export function requiresMedicalCertificate(leaveType: LeaveType): boolean {
  return MEDICAL_CERTIFICATE_REQUIRED_TYPES.includes(leaveType)
}

/**
 * Check if leave type has unlimited balance
 */
export function hasUnlimitedBalance(leaveType: LeaveType): boolean {
  return UNLIMITED_LEAVE_TYPES.includes(leaveType)
}

/**
 * Check if leave is considered long leave (requires handover)
 */
export function isLongLeave(totalDays: number): boolean {
  return totalDays >= LONG_LEAVE_THRESHOLD_DAYS
}

/**
 * Format leave dates for display (DD/MM/YYYY)
 */
export function formatLeaveDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0')
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}
