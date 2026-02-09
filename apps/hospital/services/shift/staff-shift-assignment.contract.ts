/**
 * Staff Shift Assignment Contract
 * Location: apps/hospital/services/shift/staff-shift-assignment.contract.ts
 * Requirements: 4.1, 4.4, 4.5, 4.7
 */

import { z } from 'zod'

// ============================================================================
// PAGINATION
// ============================================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// ============================================================================
// ASSIGNMENT SCHEMAS
// ============================================================================

// Single assignment (Requirement 4.1)
export const createStaffShiftAssignmentSchema = z.object({
  staffMemberId: z.string().cuid(),
  shiftId: z.string().cuid(),
  effectiveFrom: z.coerce.date(),
  effectiveTo: z.coerce.date().optional(),
})

export type CreateStaffShiftAssignment = z.infer<typeof createStaffShiftAssignmentSchema>

// Bulk assignment (Requirement 4.4)
export const bulkStaffShiftAssignmentSchema = z.object({
  staffMemberIds: z.array(z.string().cuid()).min(1, 'At least one staff member required'),
  shiftId: z.string().cuid(),
  effectiveFrom: z.coerce.date(),
  effectiveTo: z.coerce.date().optional(),
})

export type BulkStaffShiftAssignment = z.infer<typeof bulkStaffShiftAssignmentSchema>

// End assignment
export const endStaffShiftAssignmentSchema = z.object({
  effectiveTo: z.coerce.date(),
})

export type EndStaffShiftAssignment = z.infer<typeof endStaffShiftAssignmentSchema>

// ============================================================================
// QUERY SCHEMAS
// ============================================================================

// Query assignments (Requirement 4.3)
export const queryStaffShiftAssignmentSchema = z.object({
  staffMemberId: z.string().cuid().optional(),
  shiftId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  isActive: z.coerce.boolean().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  sortBy: z.enum(['effectiveFrom', 'createdAt', 'staffMemberId']).default('effectiveFrom'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema)

export type QueryStaffShiftAssignmentParams = z.infer<typeof queryStaffShiftAssignmentSchema>

// Roster query (Requirement 4.3)
export const queryShiftRosterSchema = z.object({
  departmentId: z.string().cuid().optional(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
})

export type QueryShiftRosterParams = z.infer<typeof queryShiftRosterSchema>

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

export const staffShiftAssignmentResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  staffMemberId: z.string(),
  shiftId: z.string(),
  effectiveFrom: z.date(),
  effectiveTo: z.date().nullable(),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
  // Included relations
  staffMember: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    employeeId: z.string(),
    category: z.string(),
    departmentId: z.string().nullable(),
  }).optional(),
  shift: z.object({
    id: z.string(),
    name: z.string(),
    code: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    shiftType: z.string(),
  }).optional(),
})

export type StaffShiftAssignmentResponse = z.infer<typeof staffShiftAssignmentResponseSchema>

export const staffShiftAssignmentListResponseSchema = z.object({
  data: z.array(staffShiftAssignmentResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

export type StaffShiftAssignmentListResponse = z.infer<typeof staffShiftAssignmentListResponseSchema>

// Coverage summary (Requirement 4.7)
export const shiftCoverageSummarySchema = z.object({
  shiftId: z.string(),
  shiftName: z.string(),
  shiftCode: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  departmentId: z.string().nullable(),
  departmentName: z.string().nullable(),
  assignedCount: z.number(),
  staffMembers: z.array(z.object({
    id: z.string(),
    name: z.string(),
    employeeId: z.string(),
    category: z.string(),
  })),
})

export type ShiftCoverageSummary = z.infer<typeof shiftCoverageSummarySchema>

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateCreateStaffShiftAssignment(data: unknown): CreateStaffShiftAssignment {
  return createStaffShiftAssignmentSchema.parse(data)
}

export function validateBulkStaffShiftAssignment(data: unknown): BulkStaffShiftAssignment {
  return bulkStaffShiftAssignmentSchema.parse(data)
}

export function validateQueryStaffShiftAssignmentParams(data: unknown): QueryStaffShiftAssignmentParams {
  return queryStaffShiftAssignmentSchema.parse(data)
}

export function validateQueryShiftRosterParams(data: unknown): QueryShiftRosterParams {
  return queryShiftRosterSchema.parse(data)
}
