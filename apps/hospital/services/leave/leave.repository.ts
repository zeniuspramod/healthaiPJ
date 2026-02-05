/**
 * Leave Repository
 * Location: apps/hospital/services/leave/leave.repository.ts
 * CRITICAL: Every query MUST filter by tenantId
 * Requirements: 6.1, 6.6, 6.7, 6.10
 */

import { getHospitalTenantContext } from '@healthai/database'
import type {
  ApplyLeaveRequest,
  UpdateLeaveRequest,
  QueryLeaveParams,
  LeaveBalanceQuery,
  LeaveCalendarQuery,
  LeaveType,
  LeaveStatus,
} from './leave.contract'

// ============================================================================
// TYPES
// ============================================================================

interface PaginatedResult<T> {
  data: T[]
  total: number
}

interface LeaveBalanceSummary {
  leaveType: string
  taken: number
  pending: number
}

// ============================================================================
// REPOSITORY
// ============================================================================

export class LeaveRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    data: ApplyLeaveRequest & { appliedAt?: Date }
  ) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.leave.create({
      data: {
        tenantId,
        staffMemberId: data.staffMemberId,
        leaveType: data.leaveType,
        fromDate: data.fromDate,
        toDate: data.toDate,
        totalDays: data.totalDays,
        reason: data.reason,
        medicalCertificateUrl: data.medicalCertificateUrl,
        handoverTo: data.handoverTo,
        handoverNotes: data.handoverNotes,
        contactNumber: data.contactNumber,
        emergencyContact: data.emergencyContact,
        status: 'pending',
        appliedAt: data.appliedAt || new Date(),
      },
      include: {
        staffMember: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            designation: true,
            departmentId: true,
          },
        },
      },
    })
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.leave.findUnique({
      where: { id, tenantId },
      include: {
        staffMember: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            designation: true,
            departmentId: true,
            userId: true,
          },
        },
      },
    })
  }

  static async findMany(
    tenantId: string,
    params: QueryLeaveParams
  ): Promise<PaginatedResult<unknown>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const {
      page = 1,
      pageSize = 20,
      sortBy = 'appliedAt',
      sortOrder = 'desc',
    } = params

    const where = this.buildWhereClause(tenantId, params)

    const [data, total] = await Promise.all([
      db.leave.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          staffMember: {
            select: {
              id: true,
              employeeId: true,
              firstName: true,
              lastName: true,
              designation: true,
              departmentId: true,
              department: { select: { name: true } },
            },
          },
        },
      }),
      db.leave.count({ where }),
    ])

    return { data, total }
  }

  // ---------------------------------------------------------------------------
  // OVERLAP DETECTION (Requirement 6.7)
  // ---------------------------------------------------------------------------

  static async findOverlappingLeave(
    tenantId: string,
    staffMemberId: string,
    fromDate: Date,
    toDate: Date,
    excludeLeaveId?: string
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    const where: Record<string, unknown> = {
      tenantId,
      staffMemberId,
      status: 'approved',
      OR: [
        // New leave starts during existing leave
        {
          fromDate: { lte: fromDate },
          toDate: { gte: fromDate },
        },
        // New leave ends during existing leave
        {
          fromDate: { lte: toDate },
          toDate: { gte: toDate },
        },
        // New leave completely contains existing leave
        {
          fromDate: { gte: fromDate },
          toDate: { lte: toDate },
        },
      ],
    }

    if (excludeLeaveId) {
      where.id = { not: excludeLeaveId }
    }

    return db.leave.findFirst({ where })
  }

  // ---------------------------------------------------------------------------
  // LEAVE BALANCE (Requirement 6.6)
  // ---------------------------------------------------------------------------

  static async getLeaveBalanceSummary(
    tenantId: string,
    staffMemberId: string,
    year: number
  ): Promise<LeaveBalanceSummary[]> {
    const { db } = await getHospitalTenantContext(tenantId)

    const startOfYear = new Date(year, 0, 1)
    const endOfYear = new Date(year, 11, 31)

    // Get taken leaves (approved)
    const takenLeaves = await db.leave.groupBy({
      by: ['leaveType'],
      where: {
        tenantId,
        staffMemberId,
        status: 'approved',
        fromDate: { gte: startOfYear, lte: endOfYear },
      },
      _sum: { totalDays: true },
    })

    // Get pending leaves
    const pendingLeaves = await db.leave.groupBy({
      by: ['leaveType'],
      where: {
        tenantId,
        staffMemberId,
        status: 'pending',
        fromDate: { gte: startOfYear, lte: endOfYear },
      },
      _sum: { totalDays: true },
    })

    // Combine results
    const balanceMap = new Map<string, LeaveBalanceSummary>()

    for (const leave of takenLeaves) {
      balanceMap.set(leave.leaveType, {
        leaveType: leave.leaveType,
        taken: leave._sum.totalDays || 0,
        pending: 0,
      })
    }

    for (const leave of pendingLeaves) {
      const existing = balanceMap.get(leave.leaveType)
      if (existing) {
        existing.pending = leave._sum.totalDays || 0
      } else {
        balanceMap.set(leave.leaveType, {
          leaveType: leave.leaveType,
          taken: 0,
          pending: leave._sum.totalDays || 0,
        })
      }
    }

    return Array.from(balanceMap.values())
  }

  // ---------------------------------------------------------------------------
  // LEAVE CALENDAR (Requirement 6.10)
  // ---------------------------------------------------------------------------

  static async getLeaveCalendar(
    tenantId: string,
    params: LeaveCalendarQuery
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    const startOfMonth = new Date(params.year, params.month - 1, 1)
    const endOfMonth = new Date(params.year, params.month, 0)

    const where: Record<string, unknown> = {
      tenantId,
      status: { in: ['approved', 'pending'] },
      OR: [
        // Leave starts in this month
        {
          fromDate: { gte: startOfMonth, lte: endOfMonth },
        },
        // Leave ends in this month
        {
          toDate: { gte: startOfMonth, lte: endOfMonth },
        },
        // Leave spans the entire month
        {
          fromDate: { lte: startOfMonth },
          toDate: { gte: endOfMonth },
        },
      ],
    }

    if (params.departmentId) {
      where.staffMember = { departmentId: params.departmentId }
    }

    return db.leave.findMany({
      where,
      include: {
        staffMember: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { fromDate: 'asc' },
    })
  }

  // ---------------------------------------------------------------------------
  // PENDING LEAVES FOR APPROVAL
  // ---------------------------------------------------------------------------

  static async findPendingForApproval(
    tenantId: string,
    departmentId?: string
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    const where: Record<string, unknown> = {
      tenantId,
      status: 'pending',
    }

    if (departmentId) {
      where.staffMember = { departmentId }
    }

    return db.leave.findMany({
      where,
      include: {
        staffMember: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            designation: true,
            departmentId: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { appliedAt: 'asc' },
    })
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    id: string,
    data: Partial<{
      reason: string
      medicalCertificateUrl: string | null
      handoverTo: string | null
      handoverNotes: string | null
      contactNumber: string | null
      emergencyContact: string | null
      status: LeaveStatus
      approvedBy: string | null
      approvedAt: Date | null
      rejectedBy: string | null
      rejectedAt: Date | null
      rejectionReason: string | null
      cancelledAt: Date | null
      cancellationReason: string | null
    }>
  ) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.leave.update({
      where: { id, tenantId },
      data: { ...data, updatedAt: new Date() },
      include: {
        staffMember: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            designation: true,
            departmentId: true,
          },
        },
      },
    })
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async hardDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.leave.delete({ where: { id, tenantId } })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.leave.count({ where: { id, tenantId } })
    return count > 0
  }

  private static buildWhereClause(
    tenantId: string,
    params: QueryLeaveParams
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId }

    if (params.staffMemberId) {
      where.staffMemberId = params.staffMemberId
    }

    if (params.departmentId) {
      where.staffMember = { departmentId: params.departmentId }
    }

    if (params.leaveType) {
      where.leaveType = params.leaveType
    }

    if (params.status) {
      where.status = params.status
    }

    if (params.fromDate || params.toDate) {
      where.fromDate = {}
      if (params.fromDate) {
        (where.fromDate as Record<string, Date>).gte = params.fromDate
      }
      if (params.toDate) {
        (where.fromDate as Record<string, Date>).lte = params.toDate
      }
    }

    return where
  }
}
