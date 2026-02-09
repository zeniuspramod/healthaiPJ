/**
 * Staff Shift Assignment Repository
 * Location: apps/hospital/services/shift/staff-shift-assignment.repository.ts
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from '@healthai/database'
import type {
  CreateStaffShiftAssignment,
  QueryStaffShiftAssignmentParams,
} from './staff-shift-assignment.contract'

// =============================================================================
// TYPES
// =============================================================================

interface PaginatedResult<T> {
  data: T[]
  total: number
}

interface StaffShiftWithRelations {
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
}

interface OverlapCheckResult {
  hasOverlap: boolean
  overlappingAssignment?: {
    id: string
    shiftName: string
    effectiveFrom: Date
    effectiveTo: Date | null
  }
}

// =============================================================================
// REPOSITORY
// =============================================================================

export class StaffShiftAssignmentRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(tenantId: string, data: CreateStaffShiftAssignment) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.create({
      data: {
        tenantId,
        staffMemberId: data.staffMemberId,
        shiftId: data.shiftId,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
        isActive: true,
      },
      include: {
        staffMember: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            category: true,
            departmentId: true,
          },
        },
        shift: {
          select: {
            id: true,
            name: true,
            code: true,
            startTime: true,
            endTime: true,
            shiftType: true,
          },
        },
      },
    })
  }

  static async createMany(tenantId: string, assignments: CreateStaffShiftAssignment[]) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.createMany({
      data: assignments.map((a) => ({
        tenantId,
        staffMemberId: a.staffMemberId,
        shiftId: a.shiftId,
        effectiveFrom: a.effectiveFrom,
        effectiveTo: a.effectiveTo,
        isActive: true,
      })),
      skipDuplicates: true,
    })
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.findUnique({
      where: { id, tenantId },
      include: {
        staffMember: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            category: true,
            departmentId: true,
          },
        },
        shift: {
          select: {
            id: true,
            name: true,
            code: true,
            startTime: true,
            endTime: true,
            shiftType: true,
          },
        },
      },
    })
  }

  static async findMany(
    tenantId: string,
    params: QueryStaffShiftAssignmentParams
  ): Promise<PaginatedResult<StaffShiftWithRelations>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const {
      page = 1,
      pageSize = 20,
      sortBy = 'effectiveFrom',
      sortOrder = 'desc',
    } = params

    const where = this.buildWhereClause(tenantId, params)

    const [data, total] = await Promise.all([
      db.staffShift.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          staffMember: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeId: true,
              category: true,
              departmentId: true,
            },
          },
          shift: {
            select: {
              id: true,
              name: true,
              code: true,
              startTime: true,
              endTime: true,
              shiftType: true,
            },
          },
        },
      }),
      db.staffShift.count({ where }),
    ])

    return { data, total }
  }

  static async findByStaffMember(tenantId: string, staffMemberId: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.findMany({
      where: {
        tenantId,
        staffMemberId,
        isActive: true,
      },
      include: {
        shift: {
          select: {
            id: true,
            name: true,
            code: true,
            startTime: true,
            endTime: true,
            shiftType: true,
          },
        },
      },
      orderBy: { effectiveFrom: 'desc' },
    })
  }

  // ---------------------------------------------------------------------------
  // OVERLAP DETECTION (Requirement 4.5)
  // ---------------------------------------------------------------------------

  static async checkOverlap(
    tenantId: string,
    staffMemberId: string,
    effectiveFrom: Date,
    effectiveTo: Date | null,
    excludeId?: string
  ): Promise<OverlapCheckResult> {
    const { db } = await getHospitalTenantContext(tenantId)

    // Find any overlapping assignments
    const overlapping = await db.staffShift.findFirst({
      where: {
        tenantId,
        staffMemberId,
        isActive: true,
        ...(excludeId && { id: { not: excludeId } }),
        // Overlap logic: existing.from <= new.to AND existing.to >= new.from
        effectiveFrom: effectiveTo ? { lte: effectiveTo } : undefined,
        OR: [
          { effectiveTo: null }, // No end date means ongoing
          { effectiveTo: { gte: effectiveFrom } },
        ],
      },
      include: {
        shift: {
          select: { name: true },
        },
      },
    })

    if (overlapping) {
      return {
        hasOverlap: true,
        overlappingAssignment: {
          id: overlapping.id,
          shiftName: overlapping.shift.name,
          effectiveFrom: overlapping.effectiveFrom,
          effectiveTo: overlapping.effectiveTo,
        },
      }
    }

    return { hasOverlap: false }
  }

  // ---------------------------------------------------------------------------
  // COVERAGE SUMMARY (Requirement 4.7)
  // ---------------------------------------------------------------------------

  static async getCoverageSummary(
    tenantId: string,
    departmentId?: string,
    date?: Date
  ) {
    const { db } = await getHospitalTenantContext(tenantId)
    const targetDate = date || new Date()

    // Get all active shifts for the department
    const shifts = await db.shift.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(departmentId && { departmentId }),
      },
      include: {
        department: {
          select: { id: true, name: true },
        },
        staffShifts: {
          where: {
            isActive: true,
            effectiveFrom: { lte: targetDate },
            OR: [
              { effectiveTo: null },
              { effectiveTo: { gte: targetDate } },
            ],
          },
          include: {
            staffMember: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                employeeId: true,
                category: true,
              },
            },
          },
        },
      },
    })

    return shifts.map((shift) => ({
      shiftId: shift.id,
      shiftName: shift.name,
      shiftCode: shift.code,
      startTime: shift.startTime,
      endTime: shift.endTime,
      departmentId: shift.departmentId,
      departmentName: shift.department?.name || null,
      assignedCount: shift.staffShifts.length,
      staffMembers: shift.staffShifts.map((ss) => ({
        id: ss.staffMember.id,
        name: `${ss.staffMember.firstName} ${ss.staffMember.lastName}`,
        employeeId: ss.staffMember.employeeId,
        category: ss.staffMember.category,
      })),
    }))
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async endAssignment(tenantId: string, id: string, effectiveTo: Date) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.update({
      where: { id, tenantId },
      data: {
        effectiveTo,
        isActive: false,
        updatedAt: new Date(),
      },
    })
  }

  static async setActive(tenantId: string, id: string, isActive: boolean) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.update({
      where: { id, tenantId },
      data: { isActive, updatedAt: new Date() },
    })
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async delete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffShift.delete({ where: { id, tenantId } })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: QueryStaffShiftAssignmentParams
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId }

    if (params.staffMemberId) {
      where.staffMemberId = params.staffMemberId
    }

    if (params.shiftId) {
      where.shiftId = params.shiftId
    }

    if (params.departmentId) {
      where.shift = { departmentId: params.departmentId }
    }

    if (params.isActive !== undefined) {
      where.isActive = params.isActive
    }

    if (params.fromDate || params.toDate) {
      if (params.fromDate && params.toDate) {
        where.OR = [
          {
            effectiveFrom: { lte: params.toDate },
            effectiveTo: { gte: params.fromDate },
          },
          {
            effectiveFrom: { lte: params.toDate },
            effectiveTo: null,
          },
        ]
      } else if (params.fromDate) {
        where.OR = [
          { effectiveTo: { gte: params.fromDate } },
          { effectiveTo: null },
        ]
      } else if (params.toDate) {
        where.effectiveFrom = { lte: params.toDate }
      }
    }

    return where
  }
}
