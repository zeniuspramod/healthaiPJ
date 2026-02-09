/**
 * Attendance Repository
 * Location: apps/hospital/services/attendance/attendance.repository.ts
 * Requirements: 5.1, 5.6
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from '@healthai/database'
import type {
  CreateAttendanceRequest,
  UpdateAttendanceRequest,
  QueryAttendanceParams,
  AttendanceSummaryQuery,
} from './attendance.contract'

// ============================================================================
// TYPES
// ============================================================================

interface PaginatedResult<T> {
  data: T[]
  total: number
}

interface AttendanceWithRelations {
  id: string
  tenantId: string
  staffMemberId: string
  date: Date
  checkInTime: Date | null
  checkOutTime: Date | null
  workingHours: number | null
  overtimeHours: number | null
  status: string
  isLate: boolean
  lateByMinutes: number | null
  isEarlyDeparture: boolean
  earlyByMinutes: number | null
  checkInLocation: string | null
  checkOutLocation: string | null
  remarks: string | null
  approvedBy: string | null
  approvedAt: Date | null
  createdAt: Date
  updatedAt: Date
  staffMember?: {
    id: string
    employeeId: string
    firstName: string
    lastName: string
    designation: string
    departmentId: string | null
  }
}

// ============================================================================
// REPOSITORY
// ============================================================================

export class AttendanceRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    data: Omit<CreateAttendanceRequest, 'staffMemberId'> & {
      staffMemberId: string
      workingHours?: number | null
      overtimeHours?: number | null
      isLate?: boolean
      lateByMinutes?: number | null
      isEarlyDeparture?: boolean
      earlyByMinutes?: number | null
    }
  ): Promise<AttendanceWithRelations> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.attendance.create({
      data: {
        tenantId,
        staffMemberId: data.staffMemberId,
        date: data.date,
        checkInTime: data.checkInTime || null,
        checkOutTime: data.checkOutTime || null,
        status: data.status,
        remarks: data.remarks || null,
        checkInLocation: data.checkInLocation || null,
        checkOutLocation: data.checkOutLocation || null,
        workingHours: data.workingHours ?? null,
        overtimeHours: data.overtimeHours ?? 0,
        isLate: data.isLate ?? false,
        lateByMinutes: data.lateByMinutes ?? null,
        isEarlyDeparture: data.isEarlyDeparture ?? false,
        earlyByMinutes: data.earlyByMinutes ?? null,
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

  static async findById(
    tenantId: string,
    id: string
  ): Promise<AttendanceWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.attendance.findUnique({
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
          },
        },
      },
    })
  }

  static async findByStaffAndDate(
    tenantId: string,
    staffMemberId: string,
    date: Date
  ): Promise<AttendanceWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.attendance.findUnique({
      where: {
        tenantId_staffMemberId_date: {
          tenantId,
          staffMemberId,
          date,
        },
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

  static async findMany(
    tenantId: string,
    params: QueryAttendanceParams
  ): Promise<PaginatedResult<AttendanceWithRelations>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const {
      page = 1,
      pageSize = 20,
      sortBy = 'date',
      sortOrder = 'desc',
    } = params

    const where = this.buildWhereClause(tenantId, params)

    const [data, total] = await Promise.all([
      db.attendance.findMany({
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
            },
          },
        },
      }),
      db.attendance.count({ where }),
    ])

    return { data, total }
  }

  static async findByDateRange(
    tenantId: string,
    staffMemberId: string,
    fromDate: Date,
    toDate: Date
  ): Promise<AttendanceWithRelations[]> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.attendance.findMany({
      where: {
        tenantId,
        staffMemberId,
        date: {
          gte: fromDate,
          lte: toDate,
        },
      },
      orderBy: { date: 'asc' },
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

  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.attendance.count({ where: { id, tenantId } })
    return count > 0
  }

  static async existsForStaffAndDate(
    tenantId: string,
    staffMemberId: string,
    date: Date
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.attendance.count({
      where: {
        tenantId,
        staffMemberId,
        date,
      },
    })
    return count > 0
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    id: string,
    data: Partial<UpdateAttendanceRequest> & {
      workingHours?: number | null
      overtimeHours?: number | null
      isLate?: boolean
      lateByMinutes?: number | null
      isEarlyDeparture?: boolean
      earlyByMinutes?: number | null
      approvedBy?: string | null
      approvedAt?: Date | null
    }
  ): Promise<AttendanceWithRelations> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.attendance.update({
      where: { id, tenantId },
      data: {
        ...data,
        updatedAt: new Date(),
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
  // DELETE
  // ---------------------------------------------------------------------------

  static async hardDelete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId)
    await db.attendance.delete({ where: { id, tenantId } })
  }

  // ---------------------------------------------------------------------------
  // AGGREGATIONS (for Summary - Requirement 5.6)
  // ---------------------------------------------------------------------------

  static async getAttendanceSummary(
    tenantId: string,
    params: AttendanceSummaryQuery
  ): Promise<{
    staffMemberId: string
    presentDays: number
    absentDays: number
    halfDays: number
    leaveDays: number
    holidays: number
    weekOffs: number
    totalWorkingHours: number
    totalOvertimeHours: number
    lateDays: number
    earlyDepartureDays: number
    totalLateMinutes: number
    totalEarlyMinutes: number
  }[]> {
    const { db } = await getHospitalTenantContext(tenantId)

    const where: Record<string, unknown> = {
      tenantId,
      date: {
        gte: params.fromDate,
        lte: params.toDate,
      },
    }

    if (params.staffMemberId) {
      where.staffMemberId = params.staffMemberId
    }

    if (params.departmentId) {
      where.staffMember = {
        departmentId: params.departmentId,
      }
    }

    const records = await db.attendance.findMany({
      where,
      select: {
        staffMemberId: true,
        status: true,
        workingHours: true,
        overtimeHours: true,
        isLate: true,
        lateByMinutes: true,
        isEarlyDeparture: true,
        earlyByMinutes: true,
      },
    })

    // Group by staff member and calculate summary
    const summaryMap = new Map<string, {
      staffMemberId: string
      presentDays: number
      absentDays: number
      halfDays: number
      leaveDays: number
      holidays: number
      weekOffs: number
      totalWorkingHours: number
      totalOvertimeHours: number
      lateDays: number
      earlyDepartureDays: number
      totalLateMinutes: number
      totalEarlyMinutes: number
    }>()

    for (const record of records) {
      const existing = summaryMap.get(record.staffMemberId) || {
        staffMemberId: record.staffMemberId,
        presentDays: 0,
        absentDays: 0,
        halfDays: 0,
        leaveDays: 0,
        holidays: 0,
        weekOffs: 0,
        totalWorkingHours: 0,
        totalOvertimeHours: 0,
        lateDays: 0,
        earlyDepartureDays: 0,
        totalLateMinutes: 0,
        totalEarlyMinutes: 0,
      }

      // Count by status
      switch (record.status) {
        case 'present':
          existing.presentDays++
          break
        case 'absent':
          existing.absentDays++
          break
        case 'half_day':
          existing.halfDays++
          break
        case 'on_leave':
          existing.leaveDays++
          break
        case 'holiday':
          existing.holidays++
          break
        case 'week_off':
          existing.weekOffs++
          break
      }

      // Sum hours
      existing.totalWorkingHours += record.workingHours || 0
      existing.totalOvertimeHours += record.overtimeHours || 0

      // Count late/early
      if (record.isLate) {
        existing.lateDays++
        existing.totalLateMinutes += record.lateByMinutes || 0
      }
      if (record.isEarlyDeparture) {
        existing.earlyDepartureDays++
        existing.totalEarlyMinutes += record.earlyByMinutes || 0
      }

      summaryMap.set(record.staffMemberId, existing)
    }

    return Array.from(summaryMap.values())
  }

  // ---------------------------------------------------------------------------
  // QUERY BUILDER
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: QueryAttendanceParams
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {
      tenantId,
      date: {
        gte: params.fromDate,
        lte: params.toDate,
      },
    }

    if (params.staffMemberId) {
      where.staffMemberId = params.staffMemberId
    }

    if (params.departmentId) {
      where.staffMember = {
        departmentId: params.departmentId,
      }
    }

    if (params.status) {
      where.status = params.status
    }

    if (params.isLate !== undefined) {
      where.isLate = params.isLate
    }

    if (params.isEarlyDeparture !== undefined) {
      where.isEarlyDeparture = params.isEarlyDeparture
    }

    if (params.approvalStatus) {
      if (params.approvalStatus === 'approved') {
        where.approvedBy = { not: null }
      } else if (params.approvalStatus === 'pending') {
        where.approvedBy = null
      }
    }

    return where
  }
}
