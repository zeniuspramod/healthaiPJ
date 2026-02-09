/**
 * Staff Shift Assignment Service
 * Location: apps/hospital/services/shift/staff-shift-assignment.service.ts
 * 
 * Business logic for Staff Shift Assignment domain.
 * Requirements: 4.1, 4.4, 4.5, 4.7, 12.1
 */

import { StaffShiftAssignmentRepository } from './staff-shift-assignment.repository'
import {
  type CreateStaffShiftAssignment,
  type BulkStaffShiftAssignment,
  type QueryStaffShiftAssignmentParams,
  type StaffShiftAssignmentResponse,
  type ShiftCoverageSummary,
  validateCreateStaffShiftAssignment,
  validateBulkStaffShiftAssignment,
} from './staff-shift-assignment.contract'
import {
  assignmentNotFoundError,
  staffNotFoundError,
  shiftNotFoundError,
  overlapError,
  shiftInactiveError,
  staffInactiveError,
  invalidDateRangeError,
} from './staff-shift-assignment.errors'
import { AuditLogger, AuditResource } from '@/lib/security'
import { getHospitalTenantContext } from '@healthai/database'

// =============================================================================
// TYPES
// =============================================================================

interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

interface BulkAssignmentResult {
  successful: number
  failed: Array<{
    staffMemberId: string
    reason: string
  }>
}

// =============================================================================
// SERVICE
// =============================================================================

export class StaffShiftAssignmentService {
  // ---------------------------------------------------------------------------
  // CREATE (Requirement 4.1)
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    userId: string,
    input: CreateStaffShiftAssignment
  ): Promise<StaffShiftAssignmentResponse> {
    const data = validateCreateStaffShiftAssignment(input)

    // Validate date range
    if (data.effectiveTo && data.effectiveTo <= data.effectiveFrom) {
      throw invalidDateRangeError()
    }

    // Validate staff member exists and is active
    const staff = await this.getStaffMember(tenantId, data.staffMemberId)
    if (!staff) {
      throw staffNotFoundError(data.staffMemberId)
    }
    if (staff.status !== 'active') {
      throw staffInactiveError(data.staffMemberId)
    }

    // Validate shift exists and is active
    const shift = await this.getShift(tenantId, data.shiftId)
    if (!shift) {
      throw shiftNotFoundError(data.shiftId)
    }
    if (!shift.isActive) {
      throw shiftInactiveError(data.shiftId)
    }

    // Check for overlapping assignments (Requirement 4.5)
    const overlapCheck = await StaffShiftAssignmentRepository.checkOverlap(
      tenantId,
      data.staffMemberId,
      data.effectiveFrom,
      data.effectiveTo || null
    )
    if (overlapCheck.hasOverlap && overlapCheck.overlappingAssignment) {
      throw overlapError(
        data.staffMemberId,
        overlapCheck.overlappingAssignment.shiftName,
        {
          from: overlapCheck.overlappingAssignment.effectiveFrom,
          to: overlapCheck.overlappingAssignment.effectiveTo,
        }
      )
    }

    const created = await StaffShiftAssignmentRepository.create(tenantId, data)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: created.id,
      newValues: {
        staffMemberId: data.staffMemberId,
        shiftId: data.shiftId,
        effectiveFrom: data.effectiveFrom,
      },
      description: `Assigned staff to shift: ${shift.name}`,
    })

    return this.toResponse(created)
  }

  // ---------------------------------------------------------------------------
  // BULK ASSIGNMENT (Requirement 4.4)
  // ---------------------------------------------------------------------------

  static async bulkAssign(
    tenantId: string,
    userId: string,
    input: BulkStaffShiftAssignment
  ): Promise<BulkAssignmentResult> {
    const data = validateBulkStaffShiftAssignment(input)

    // Validate date range
    if (data.effectiveTo && data.effectiveTo <= data.effectiveFrom) {
      throw invalidDateRangeError()
    }

    // Validate shift exists and is active
    const shift = await this.getShift(tenantId, data.shiftId)
    if (!shift) {
      throw shiftNotFoundError(data.shiftId)
    }
    if (!shift.isActive) {
      throw shiftInactiveError(data.shiftId)
    }

    const result: BulkAssignmentResult = {
      successful: 0,
      failed: [],
    }

    const validAssignments: CreateStaffShiftAssignment[] = []

    // Validate each staff member
    for (const staffMemberId of data.staffMemberIds) {
      // Check staff exists and is active
      const staff = await this.getStaffMember(tenantId, staffMemberId)
      if (!staff) {
        result.failed.push({ staffMemberId, reason: 'Staff member not found' })
        continue
      }
      if (staff.status !== 'active') {
        result.failed.push({ staffMemberId, reason: 'Staff member is not active' })
        continue
      }

      // Check for overlaps
      const overlapCheck = await StaffShiftAssignmentRepository.checkOverlap(
        tenantId,
        staffMemberId,
        data.effectiveFrom,
        data.effectiveTo || null
      )
      if (overlapCheck.hasOverlap) {
        result.failed.push({
          staffMemberId,
          reason: `Already assigned to ${overlapCheck.overlappingAssignment?.shiftName}`,
        })
        continue
      }

      validAssignments.push({
        staffMemberId,
        shiftId: data.shiftId,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
      })
    }

    // Create valid assignments
    if (validAssignments.length > 0) {
      const createResult = await StaffShiftAssignmentRepository.createMany(
        tenantId,
        validAssignments
      )
      result.successful = createResult.count
    }

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: data.shiftId,
      newValues: {
        bulkAssignment: true,
        totalRequested: data.staffMemberIds.length,
        successful: result.successful,
        failed: result.failed.length,
      },
      description: `Bulk assigned ${result.successful} staff to shift: ${shift.name}`,
    })

    return result
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async getById(
    tenantId: string,
    id: string
  ): Promise<StaffShiftAssignmentResponse> {
    const entity = await StaffShiftAssignmentRepository.findById(tenantId, id)
    if (!entity) {
      throw assignmentNotFoundError(id)
    }
    return this.toResponse(entity)
  }

  static async list(
    tenantId: string,
    params: QueryStaffShiftAssignmentParams
  ): Promise<PaginatedResult<StaffShiftAssignmentResponse>> {
    const { page = 1, pageSize = 20 } = params
    const { data, total } = await StaffShiftAssignmentRepository.findMany(tenantId, params)
    const totalPages = Math.ceil(total / pageSize)

    return {
      data: data.map((item) => this.toResponse(item)),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    }
  }

  static async getByStaffMember(
    tenantId: string,
    staffMemberId: string
  ): Promise<StaffShiftAssignmentResponse[]> {
    const assignments = await StaffShiftAssignmentRepository.findByStaffMember(
      tenantId,
      staffMemberId
    )
    return assignments.map((item) => this.toResponse(item))
  }

  // ---------------------------------------------------------------------------
  // COVERAGE SUMMARY (Requirement 4.7)
  // ---------------------------------------------------------------------------

  static async getCoverageSummary(
    tenantId: string,
    departmentId?: string,
    date?: Date
  ): Promise<ShiftCoverageSummary[]> {
    return StaffShiftAssignmentRepository.getCoverageSummary(
      tenantId,
      departmentId,
      date
    )
  }

  // ---------------------------------------------------------------------------
  // END ASSIGNMENT (Requirement 4.6)
  // ---------------------------------------------------------------------------

  static async endAssignment(
    tenantId: string,
    userId: string,
    id: string,
    effectiveTo: Date
  ): Promise<StaffShiftAssignmentResponse> {
    const existing = await StaffShiftAssignmentRepository.findById(tenantId, id)
    if (!existing) {
      throw assignmentNotFoundError(id)
    }

    const updated = await StaffShiftAssignmentRepository.endAssignment(
      tenantId,
      id,
      effectiveTo
    )

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      oldValues: { effectiveTo: existing.effectiveTo, isActive: existing.isActive },
      newValues: { effectiveTo, isActive: false },
      description: `Ended shift assignment for staff`,
    })

    return this.toResponse(updated)
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async delete(
    tenantId: string,
    userId: string,
    id: string
  ): Promise<void> {
    const existing = await StaffShiftAssignmentRepository.findById(tenantId, id)
    if (!existing) {
      throw assignmentNotFoundError(id)
    }

    await StaffShiftAssignmentRepository.delete(tenantId, id)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      oldValues: {
        staffMemberId: existing.staffMemberId,
        shiftId: existing.shiftId,
      },
      description: `Deleted shift assignment`,
    })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static async getStaffMember(tenantId: string, staffMemberId: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffMember.findUnique({
      where: { id: staffMemberId, tenantId },
      select: { id: true, status: true, firstName: true, lastName: true },
    })
  }

  private static async getShift(tenantId: string, shiftId: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.findUnique({
      where: { id: shiftId, tenantId },
      select: { id: true, name: true, isActive: true },
    })
  }

  private static toResponse(entity: {
    id: string
    tenantId: string
    staffMemberId: string
    shiftId: string
    effectiveFrom: Date
    effectiveTo: Date | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    staffMember?: {
      id: string
      firstName: string
      lastName: string
      employeeId: string
      category: string
      departmentId: string | null
    }
    shift?: {
      id: string
      name: string
      code: string
      startTime: string
      endTime: string
      shiftType: string
    }
  }): StaffShiftAssignmentResponse {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      staffMemberId: entity.staffMemberId,
      shiftId: entity.shiftId,
      effectiveFrom: entity.effectiveFrom,
      effectiveTo: entity.effectiveTo,
      isActive: entity.isActive,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      staffMember: entity.staffMember,
      shift: entity.shift,
    }
  }
}
