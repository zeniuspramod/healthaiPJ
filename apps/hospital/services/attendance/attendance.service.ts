/**
 * Attendance Service
 * Location: apps/hospital/services/attendance/attendance.service.ts
 * Requirements: 5.1, 5.2, 5.3, 5.5, 5.7, 5.8, 12.1
 * 
 * Business logic for attendance management including:
 * - Check-in/Check-out recording (5.1)
 * - Working hours calculation (5.2)
 * - Overtime calculation (5.3)
 * - Late/Early detection (5.5)
 * - Manual entry (5.7)
 * - Approval workflow (5.8)
 * - Audit logging (12.1)
 */

import { getHospitalTenantContext } from '@healthai/database'
import { AttendanceRepository } from './attendance.repository'
import {
  type CreateAttendanceRequest,
  type UpdateAttendanceRequest,
  type QueryAttendanceParams,
  type CheckInRequest,
  type CheckOutRequest,
  type ApproveAttendanceRequest,
  type AttendanceSummaryQuery,
  type AttendanceResponse,
  type AttendanceSummaryResponse,
  validateCreateAttendanceRequest,
  validateUpdateAttendanceRequest,
  validateCheckInRequest,
  validateCheckOutRequest,
  validateApproveAttendanceRequest,
  validateAttendanceSummaryQuery,
  STANDARD_WORK_HOURS,
  LATE_THRESHOLD_MINUTES,
  EARLY_DEPARTURE_THRESHOLD_MINUTES,
} from './attendance.contract'
import {
  attendanceNotFoundError,
  attendanceDuplicateError,
  staffNotFoundError,
  alreadyCheckedInError,
  alreadyCheckedOutError,
  notCheckedInError,
  checkoutBeforeCheckinError,
  futureDateError,
  alreadyApprovedError,
  cannotModifyApprovedError,
  cannotApproveOwnError,
  invalidDateRangeError,
} from './attendance.errors'
import { AuditLogger, AuditResource } from '@/lib/security'

// ============================================================================
// TYPES
// ============================================================================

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

interface ShiftInfo {
  startTime: string
  endTime: string
  duration: number
}

// ============================================================================
// SERVICE
// ============================================================================

export class AttendanceService {
  // ---------------------------------------------------------------------------
  // CHECK-IN (Requirement 5.1)
  // ---------------------------------------------------------------------------

  static async checkIn(
    tenantId: string,
    userId: string,
    input: CheckInRequest
  ): Promise<AttendanceResponse> {
    const data = validateCheckInRequest(input)
    const checkInTime = data.checkInTime || new Date()
    const today = this.getDateOnly(checkInTime)

    // Validate not future date
    if (today > this.getDateOnly(new Date())) {
      throw futureDateError(today)
    }

    // Validate staff exists
    const staffExists = await this.validateStaffExists(tenantId, data.staffMemberId)
    if (!staffExists) {
      throw staffNotFoundError(data.staffMemberId)
    }

    // Check if already checked in today
    const existing = await AttendanceRepository.findByStaffAndDate(
      tenantId,
      data.staffMemberId,
      today
    )
    if (existing?.checkInTime) {
      throw alreadyCheckedInError(data.staffMemberId, today)
    }

    // Get shift info for late detection
    const shiftInfo = await this.getStaffShiftInfo(tenantId, data.staffMemberId, today)
    const { isLate, lateByMinutes } = this.calculateLateStatus(checkInTime, shiftInfo)

    // Create or update attendance record
    let attendance
    if (existing) {
      attendance = await AttendanceRepository.update(tenantId, existing.id, {
        checkInTime,
        checkInLocation: data.location,
        status: 'present',
        isLate,
        lateByMinutes,
        remarks: data.remarks,
      })
    } else {
      attendance = await AttendanceRepository.create(tenantId, {
        staffMemberId: data.staffMemberId,
        date: today,
        checkInTime,
        checkInLocation: data.location,
        status: 'present',
        isLate,
        lateByMinutes,
        remarks: data.remarks,
      })
    }

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: attendance.id,
      newValues: { action: 'check_in', staffMemberId: data.staffMemberId },
      description: `Staff check-in recorded`,
    })

    return this.toResponse(attendance)
  }

  // ---------------------------------------------------------------------------
  // CHECK-OUT (Requirement 5.1)
  // ---------------------------------------------------------------------------

  static async checkOut(
    tenantId: string,
    userId: string,
    input: CheckOutRequest
  ): Promise<AttendanceResponse> {
    const data = validateCheckOutRequest(input)
    const checkOutTime = data.checkOutTime || new Date()
    const today = this.getDateOnly(checkOutTime)

    // Get existing attendance record
    const existing = await AttendanceRepository.findByStaffAndDate(
      tenantId,
      data.staffMemberId,
      today
    )

    if (!existing || !existing.checkInTime) {
      throw notCheckedInError(data.staffMemberId, today)
    }

    if (existing.checkOutTime) {
      throw alreadyCheckedOutError(data.staffMemberId, today)
    }

    // Validate checkout is after checkin
    if (checkOutTime < existing.checkInTime) {
      throw checkoutBeforeCheckinError()
    }

    // Get shift info for early departure detection
    const shiftInfo = await this.getStaffShiftInfo(tenantId, data.staffMemberId, today)
    const { isEarlyDeparture, earlyByMinutes } = this.calculateEarlyDepartureStatus(
      checkOutTime,
      shiftInfo
    )

    // Calculate working hours and overtime
    const { workingHours, overtimeHours } = this.calculateWorkingHours(
      existing.checkInTime,
      checkOutTime,
      shiftInfo
    )

    // Determine final status
    const status = workingHours < 4 ? 'half_day' : 'present'

    const attendance = await AttendanceRepository.update(tenantId, existing.id, {
      checkOutTime,
      checkOutLocation: data.location,
      workingHours,
      overtimeHours,
      isEarlyDeparture,
      earlyByMinutes,
      status,
      remarks: data.remarks || existing.remarks || undefined,
    })

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: attendance.id,
      newValues: { action: 'check_out', workingHours, overtimeHours },
      description: `Staff check-out recorded`,
    })

    return this.toResponse(attendance)
  }

  // ---------------------------------------------------------------------------
  // MANUAL ENTRY (Requirement 5.7)
  // ---------------------------------------------------------------------------

  static async createManualEntry(
    tenantId: string,
    userId: string,
    input: CreateAttendanceRequest
  ): Promise<AttendanceResponse> {
    const data = validateCreateAttendanceRequest(input)
    const date = this.getDateOnly(data.date)

    // Validate not future date
    if (date > this.getDateOnly(new Date())) {
      throw futureDateError(date)
    }

    // Validate staff exists
    const staffExists = await this.validateStaffExists(tenantId, data.staffMemberId)
    if (!staffExists) {
      throw staffNotFoundError(data.staffMemberId)
    }

    // Check for duplicate
    const exists = await AttendanceRepository.existsForStaffAndDate(
      tenantId,
      data.staffMemberId,
      date
    )
    if (exists) {
      throw attendanceDuplicateError(data.staffMemberId, date)
    }

    // Validate checkout after checkin if both provided
    if (data.checkInTime && data.checkOutTime && data.checkOutTime < data.checkInTime) {
      throw checkoutBeforeCheckinError()
    }

    // Get shift info
    const shiftInfo = await this.getStaffShiftInfo(tenantId, data.staffMemberId, date)

    // Calculate all metrics
    const metrics = this.calculateAllMetrics(
      data.checkInTime || null,
      data.checkOutTime || null,
      shiftInfo
    )

    const attendance = await AttendanceRepository.create(tenantId, {
      staffMemberId: data.staffMemberId,
      date,
      checkInTime: data.checkInTime,
      checkOutTime: data.checkOutTime,
      status: data.status,
      remarks: data.remarks,
      checkInLocation: data.checkInLocation,
      checkOutLocation: data.checkOutLocation,
      ...metrics,
    })

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: attendance.id,
      newValues: { action: 'manual_entry', status: data.status },
      description: `Manual attendance entry created`,
    })

    return this.toResponse(attendance)
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async getById(
    tenantId: string,
    id: string
  ): Promise<AttendanceResponse> {
    const entity = await AttendanceRepository.findById(tenantId, id)
    if (!entity) {
      throw attendanceNotFoundError(id)
    }
    return this.toResponse(entity)
  }

  static async list(
    tenantId: string,
    params: QueryAttendanceParams
  ): Promise<PaginatedResult<AttendanceResponse>> {
    // Validate date range
    if (params.fromDate > params.toDate) {
      throw invalidDateRangeError(params.fromDate, params.toDate)
    }

    const { page = 1, pageSize = 20 } = params
    const { data, total } = await AttendanceRepository.findMany(tenantId, params)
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

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    userId: string,
    id: string,
    input: UpdateAttendanceRequest
  ): Promise<AttendanceResponse> {
    const data = validateUpdateAttendanceRequest(input)

    const existing = await AttendanceRepository.findById(tenantId, id)
    if (!existing) {
      throw attendanceNotFoundError(id)
    }

    // Cannot modify approved records
    if (existing.approvedBy) {
      throw cannotModifyApprovedError(id)
    }

    // Validate checkout after checkin
    const checkInTime = data.checkInTime || existing.checkInTime
    const checkOutTime = data.checkOutTime || existing.checkOutTime
    if (checkInTime && checkOutTime && checkOutTime < checkInTime) {
      throw checkoutBeforeCheckinError()
    }

    // Recalculate metrics if times changed
    let metrics = {}
    if (data.checkInTime || data.checkOutTime) {
      const shiftInfo = await this.getStaffShiftInfo(
        tenantId,
        existing.staffMemberId,
        existing.date
      )
      metrics = this.calculateAllMetrics(checkInTime, checkOutTime, shiftInfo)
    }

    const updated = await AttendanceRepository.update(tenantId, id, {
      ...data,
      ...metrics,
    })

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
      description: `Attendance record updated`,
    })

    return this.toResponse(updated)
  }

  // ---------------------------------------------------------------------------
  // APPROVAL WORKFLOW (Requirement 5.8)
  // ---------------------------------------------------------------------------

  static async approve(
    tenantId: string,
    userId: string,
    input: ApproveAttendanceRequest
  ): Promise<AttendanceResponse> {
    const data = validateApproveAttendanceRequest(input)

    const existing = await AttendanceRepository.findById(tenantId, data.attendanceId)
    if (!existing) {
      throw attendanceNotFoundError(data.attendanceId)
    }

    // Cannot approve already approved
    if (existing.approvedBy) {
      throw alreadyApprovedError(data.attendanceId)
    }

    // Cannot approve own attendance
    const staffUserId = await this.getStaffUserId(tenantId, existing.staffMemberId)
    if (staffUserId === userId) {
      throw cannotApproveOwnError()
    }

    const updated = await AttendanceRepository.update(tenantId, data.attendanceId, {
      approvedBy: data.approved ? userId : (null as string | null),
      approvedAt: data.approved ? new Date() : (null as Date | null),
      remarks: data.remarks || existing.remarks || undefined,
    })

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: data.attendanceId,
      newValues: { approved: data.approved },
      description: `Attendance ${data.approved ? 'approved' : 'rejected'}`,
    })

    return this.toResponse(updated)
  }

  // ---------------------------------------------------------------------------
  // SUMMARY (Requirement 5.6)
  // ---------------------------------------------------------------------------

  static async getSummary(
    tenantId: string,
    params: AttendanceSummaryQuery
  ): Promise<AttendanceSummaryResponse[]> {
    const query = validateAttendanceSummaryQuery(params)

    if (query.fromDate > query.toDate) {
      throw invalidDateRangeError(query.fromDate, query.toDate)
    }

    const summaries = await AttendanceRepository.getAttendanceSummary(tenantId, query)
    const totalDays = this.calculateTotalDays(query.fromDate, query.toDate)

    // Get staff details for each summary
    const results: AttendanceSummaryResponse[] = []
    for (const summary of summaries) {
      const staffDetails = await this.getStaffDetails(tenantId, summary.staffMemberId)
      if (!staffDetails) continue

      const workingDays = summary.presentDays + summary.halfDays * 0.5
      const attendancePercentage = totalDays > 0 ? (workingDays / totalDays) * 100 : 0
      const avgWorkingHours = summary.presentDays > 0
        ? summary.totalWorkingHours / summary.presentDays
        : 0

      results.push({
        staffMemberId: summary.staffMemberId,
        staffName: `${staffDetails.firstName} ${staffDetails.lastName}`,
        employeeId: staffDetails.employeeId,
        departmentName: staffDetails.departmentName ?? null,
        fromDate: query.fromDate,
        toDate: query.toDate,
        totalDays,
        presentDays: summary.presentDays,
        absentDays: summary.absentDays,
        halfDays: summary.halfDays,
        leaveDays: summary.leaveDays,
        holidays: summary.holidays,
        weekOffs: summary.weekOffs,
        totalWorkingHours: summary.totalWorkingHours,
        totalOvertimeHours: summary.totalOvertimeHours,
        averageWorkingHours: Math.round(avgWorkingHours * 100) / 100,
        lateDays: summary.lateDays,
        earlyDepartureDays: summary.earlyDepartureDays,
        totalLateMinutes: summary.totalLateMinutes,
        totalEarlyMinutes: summary.totalEarlyMinutes,
        attendancePercentage: Math.round(attendancePercentage * 100) / 100,
      })
    }

    return results
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async delete(
    tenantId: string,
    userId: string,
    id: string
  ): Promise<void> {
    const existing = await AttendanceRepository.findById(tenantId, id)
    if (!existing) {
      throw attendanceNotFoundError(id)
    }

    if (existing.approvedBy) {
      throw cannotModifyApprovedError(id)
    }

    await AttendanceRepository.hardDelete(tenantId, id)

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: id,
      oldValues: { staffMemberId: existing.staffMemberId, date: existing.date },
      description: `Attendance record deleted`,
    })
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  private static getDateOnly(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate())
  }

  private static calculateTotalDays(fromDate: Date, toDate: Date): number {
    const diffTime = Math.abs(toDate.getTime() - fromDate.getTime())
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  }

  private static async validateStaffExists(
    tenantId: string,
    staffMemberId: string
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.staffMember.count({
      where: { id: staffMemberId, tenantId, status: 'active' },
    })
    return count > 0
  }

  private static async getStaffUserId(
    tenantId: string,
    staffMemberId: string
  ): Promise<string | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    const staff = await db.staffMember.findUnique({
      where: { id: staffMemberId, tenantId },
      select: { userId: true },
    })
    return staff?.userId || null
  }

  private static async getStaffDetails(
    tenantId: string,
    staffMemberId: string
  ): Promise<{
    firstName: string
    lastName: string
    employeeId: string
    departmentName: string | null
  } | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    const staff = await db.staffMember.findUnique({
      where: { id: staffMemberId, tenantId },
      select: {
        firstName: true,
        lastName: true,
        employeeId: true,
        department: { select: { name: true } },
      },
    })
    if (!staff) return null
    return {
      firstName: staff.firstName,
      lastName: staff.lastName,
      employeeId: staff.employeeId,
      departmentName: staff.department?.name ?? null,
    }
  }

  private static async getStaffShiftInfo(
    tenantId: string,
    staffMemberId: string,
    date: Date
  ): Promise<ShiftInfo | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    const assignment = await db.staffShift.findFirst({
      where: {
        tenantId,
        staffMemberId,
        isActive: true,
        effectiveFrom: { lte: date },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
      },
      include: { shift: true },
    })
    if (!assignment?.shift) return null
    return {
      startTime: assignment.shift.startTime,
      endTime: assignment.shift.endTime,
      duration: assignment.shift.duration,
    }
  }

  private static calculateLateStatus(
    checkInTime: Date,
    shiftInfo: ShiftInfo | null
  ): { isLate: boolean; lateByMinutes: number | null } {
    if (!shiftInfo) return { isLate: false, lateByMinutes: null }

    const [shiftHour, shiftMin] = shiftInfo.startTime.split(':').map(Number)
    const shiftStart = new Date(checkInTime)
    shiftStart.setHours(shiftHour, shiftMin, 0, 0)

    const diffMinutes = Math.floor(
      (checkInTime.getTime() - shiftStart.getTime()) / (1000 * 60)
    )

    if (diffMinutes > LATE_THRESHOLD_MINUTES) {
      return { isLate: true, lateByMinutes: diffMinutes }
    }
    return { isLate: false, lateByMinutes: null }
  }

  private static calculateEarlyDepartureStatus(
    checkOutTime: Date,
    shiftInfo: ShiftInfo | null
  ): { isEarlyDeparture: boolean; earlyByMinutes: number | null } {
    if (!shiftInfo) return { isEarlyDeparture: false, earlyByMinutes: null }

    const [shiftHour, shiftMin] = shiftInfo.endTime.split(':').map(Number)
    const shiftEnd = new Date(checkOutTime)
    shiftEnd.setHours(shiftHour, shiftMin, 0, 0)

    const diffMinutes = Math.floor(
      (shiftEnd.getTime() - checkOutTime.getTime()) / (1000 * 60)
    )

    if (diffMinutes > EARLY_DEPARTURE_THRESHOLD_MINUTES) {
      return { isEarlyDeparture: true, earlyByMinutes: diffMinutes }
    }
    return { isEarlyDeparture: false, earlyByMinutes: null }
  }

  private static calculateWorkingHours(
    checkInTime: Date,
    checkOutTime: Date,
    shiftInfo: ShiftInfo | null
  ): { workingHours: number; overtimeHours: number } {
    const diffMs = checkOutTime.getTime() - checkInTime.getTime()
    const workingHours = Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100

    const standardHours = shiftInfo?.duration || STANDARD_WORK_HOURS
    const overtimeHours = Math.max(0, workingHours - standardHours)

    return {
      workingHours: Math.round(workingHours * 100) / 100,
      overtimeHours: Math.round(overtimeHours * 100) / 100,
    }
  }

  private static calculateAllMetrics(
    checkInTime: Date | null,
    checkOutTime: Date | null,
    shiftInfo: ShiftInfo | null
  ): {
    workingHours: number | null
    overtimeHours: number
    isLate: boolean
    lateByMinutes: number | null
    isEarlyDeparture: boolean
    earlyByMinutes: number | null
  } {
    let workingHours: number | null = null
    let overtimeHours = 0
    let isLate = false
    let lateByMinutes: number | null = null
    let isEarlyDeparture = false
    let earlyByMinutes: number | null = null

    if (checkInTime) {
      const lateStatus = this.calculateLateStatus(checkInTime, shiftInfo)
      isLate = lateStatus.isLate
      lateByMinutes = lateStatus.lateByMinutes
    }

    if (checkOutTime) {
      const earlyStatus = this.calculateEarlyDepartureStatus(checkOutTime, shiftInfo)
      isEarlyDeparture = earlyStatus.isEarlyDeparture
      earlyByMinutes = earlyStatus.earlyByMinutes
    }

    if (checkInTime && checkOutTime) {
      const hours = this.calculateWorkingHours(checkInTime, checkOutTime, shiftInfo)
      workingHours = hours.workingHours
      overtimeHours = hours.overtimeHours
    }

    return {
      workingHours,
      overtimeHours,
      isLate,
      lateByMinutes,
      isEarlyDeparture,
      earlyByMinutes,
    }
  }

  private static toResponse(entity: {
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
  }): AttendanceResponse {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      staffMemberId: entity.staffMemberId,
      date: entity.date,
      checkInTime: entity.checkInTime,
      checkOutTime: entity.checkOutTime,
      workingHours: entity.workingHours,
      overtimeHours: entity.overtimeHours,
      status: entity.status as 'present' | 'absent' | 'half_day' | 'on_leave' | 'holiday' | 'week_off',
      isLate: entity.isLate,
      lateByMinutes: entity.lateByMinutes,
      isEarlyDeparture: entity.isEarlyDeparture,
      earlyByMinutes: entity.earlyByMinutes,
      checkInLocation: entity.checkInLocation,
      checkOutLocation: entity.checkOutLocation,
      remarks: entity.remarks,
      approvedBy: entity.approvedBy,
      approvedAt: entity.approvedAt,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      staffMember: entity.staffMember,
    }
  }
}
