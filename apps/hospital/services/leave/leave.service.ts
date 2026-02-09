/**
 * Leave Service
 * Location: apps/hospital/services/leave/leave.service.ts
 * Requirements: 6.1, 6.4, 6.6, 6.7, 6.8, 6.9, 12.1
 */

import { getHospitalTenantContext } from '@healthai/database'
import { LeaveRepository } from './leave.repository'
import {
  type ApplyLeaveRequest,
  type UpdateLeaveRequest,
  type ApproveLeaveRequest,
  type CancelLeaveRequest,
  type QueryLeaveParams,
  type LeaveBalanceQuery,
  type LeaveCalendarQuery,
  type LeaveResponse,
  type LeaveBalanceResponse,
  type LeaveBalanceItem,
  type LeaveCalendarResponse,
  type LeaveCalendarEntry,
  type LeaveType,
  type LeaveStatus,
  validateApplyLeaveRequest,
  validateUpdateLeaveRequest,
  validateApproveLeaveRequest,
  validateCancelLeaveRequest,
  validateLeaveBalanceQuery,
  validateLeaveCalendarQuery,
  DEFAULT_LEAVE_BALANCE,
  LEAVE_TYPE_LABELS,
  requiresMedicalCertificate,
  hasUnlimitedBalance,
  isLongLeave,
} from './leave.contract'
import {
  leaveNotFoundError,
  staffNotFoundError,
  handoverStaffNotFoundError,
  leaveOverlapError,
  insufficientBalanceError,
  invalidDateRangeError,
  pastDateError,
  medicalCertificateRequiredError,
  handoverRequiredError,
  alreadyApprovedError,
  alreadyCancelledError,
  cannotModifyApprovedError,
  cannotCancelPastLeaveError,
  cannotApproveOwnLeaveError,
  rejectionReasonRequiredError,
  leaveAlreadyStartedError,
} from './leave.errors'
import { AuditLogger, AuditResource } from '@/lib/security'


// Types
interface PaginatedResult<T> {
  data: T[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number; hasNext: boolean; hasPrevious: boolean }
}

// Service
export class LeaveService {
  static async apply(tenantId: string, userId: string, input: ApplyLeaveRequest): Promise<LeaveResponse> {
    const data = validateApplyLeaveRequest(input)
    this.validateDateRange(data.fromDate, data.toDate)
    this.validateNotPastDate(data.fromDate)
    await this.validateStaff(tenantId, data.staffMemberId)
    if (data.handoverTo) await this.validateHandoverStaff(tenantId, data.handoverTo)
    this.validateMedicalCertificate(data.leaveType, data.medicalCertificateUrl)
    this.validateHandoverRequired(data.totalDays, data.handoverTo)
    await this.validateNoOverlap(tenantId, data.staffMemberId, data.fromDate, data.toDate)
    await this.validateBalance(tenantId, data)
    const leave = await LeaveRepository.create(tenantId, data)
    await this.logAudit(tenantId, userId, leave.id, 'apply', { leaveType: data.leaveType })
    return this.toResponse(leave)
  }

  static async getById(tenantId: string, id: string): Promise<LeaveResponse> {
    const entity = await LeaveRepository.findById(tenantId, id)
    if (!entity) throw leaveNotFoundError(id)
    return this.toResponse(entity)
  }

  static async list(tenantId: string, params: QueryLeaveParams): Promise<PaginatedResult<LeaveResponse>> {
    const { page = 1, pageSize = 20 } = params
    const { data, total } = await LeaveRepository.findMany(tenantId, params)
    return this.buildPaginatedResult(data, page, pageSize, total)
  }

  static async update(tenantId: string, userId: string, id: string, input: UpdateLeaveRequest): Promise<LeaveResponse> {
    const data = validateUpdateLeaveRequest(input)
    const existing = await this.getExistingPendingLeave(tenantId, id)
    this.validateNotStarted(existing.fromDate, id)
    if (data.handoverTo) await this.validateHandoverStaff(tenantId, data.handoverTo)
    const updated = await LeaveRepository.update(tenantId, id, data)
    await this.logAudit(tenantId, userId, id, 'update', {})
    return this.toResponse(updated)
  }

  static async approve(tenantId: string, userId: string, input: ApproveLeaveRequest): Promise<LeaveResponse> {
    const data = validateApproveLeaveRequest(input)
    const existing = await LeaveRepository.findById(tenantId, data.leaveId)
    if (!existing) throw leaveNotFoundError(data.leaveId)
    this.validateCanApprove(existing, userId, data)
    const updateData = this.buildApprovalData(data, userId)
    const updated = await LeaveRepository.update(tenantId, data.leaveId, updateData)
    await this.logAudit(tenantId, userId, data.leaveId, data.status, {})
    return this.toResponse(updated)
  }

  static async cancel(tenantId: string, userId: string, input: CancelLeaveRequest): Promise<LeaveResponse> {
    const data = validateCancelLeaveRequest(input)
    const existing = await LeaveRepository.findById(tenantId, data.leaveId)
    if (!existing) throw leaveNotFoundError(data.leaveId)
    this.validateCanCancel(existing, data.leaveId)
    const updated = await LeaveRepository.update(tenantId, data.leaveId, { status: 'cancelled', cancelledAt: new Date(), cancellationReason: data.cancellationReason })
    await this.logAudit(tenantId, userId, data.leaveId, 'cancelled', {})
    return this.toResponse(updated)
  }

  static async getLeaveBalance(tenantId: string, params: LeaveBalanceQuery): Promise<LeaveBalanceResponse> {
    const query = validateLeaveBalanceQuery(params)
    const year = query.year || new Date().getFullYear()
    const staffDetails = await this.getStaffDetails(tenantId, query.staffMemberId)
    if (!staffDetails) throw staffNotFoundError(query.staffMemberId)
    const usageSummary = await LeaveRepository.getLeaveBalanceSummary(tenantId, query.staffMemberId, year)
    const balances = this.buildBalances(usageSummary)
    return { staffMemberId: query.staffMemberId, staffName: `${staffDetails.firstName} ${staffDetails.lastName}`, employeeId: staffDetails.employeeId, year, balances }
  }

  static async getLeaveCalendar(tenantId: string, params: LeaveCalendarQuery): Promise<LeaveCalendarResponse> {
    const query = validateLeaveCalendarQuery(params)
    const leaves = await LeaveRepository.getLeaveCalendar(tenantId, query)
    const entries = this.buildCalendarEntries(leaves)
    return { month: query.month, year: query.year, departmentId: query.departmentId ?? null, entries }
  }

  static async delete(tenantId: string, userId: string, id: string): Promise<void> {
    const existing = await LeaveRepository.findById(tenantId, id)
    if (!existing) throw leaveNotFoundError(id)
    if (existing.status !== 'pending') throw cannotModifyApprovedError(id)
    await LeaveRepository.hardDelete(tenantId, id)
    await this.logAudit(tenantId, userId, id, 'delete', {})
  }


  // Private helpers - Validation
  private static validateDateRange(fromDate: Date, toDate: Date): void {
    if (toDate < fromDate) throw invalidDateRangeError(fromDate, toDate)
  }

  private static validateNotPastDate(fromDate: Date): void {
    const today = this.getDateOnly(new Date())
    if (this.getDateOnly(fromDate) < today) throw pastDateError(fromDate)
  }

  private static async validateStaff(tenantId: string, staffMemberId: string): Promise<void> {
    if (!(await this.staffExists(tenantId, staffMemberId))) throw staffNotFoundError(staffMemberId)
  }

  private static async validateHandoverStaff(tenantId: string, handoverTo: string): Promise<void> {
    if (!(await this.staffExists(tenantId, handoverTo))) throw handoverStaffNotFoundError(handoverTo)
  }

  private static validateMedicalCertificate(leaveType: LeaveType, url?: string): void {
    if (requiresMedicalCertificate(leaveType) && !url) throw medicalCertificateRequiredError()
  }

  private static validateHandoverRequired(totalDays: number, handoverTo?: string): void {
    if (isLongLeave(totalDays) && !handoverTo) throw handoverRequiredError(totalDays)
  }

  private static async validateNoOverlap(tenantId: string, staffId: string, from: Date, to: Date): Promise<void> {
    const overlap = await LeaveRepository.findOverlappingLeave(tenantId, staffId, from, to)
    if (overlap) throw leaveOverlapError(from, to, overlap.id)
  }

  private static async validateBalance(tenantId: string, data: ApplyLeaveRequest): Promise<void> {
    if (hasUnlimitedBalance(data.leaveType)) return
    const balance = await this.getLeaveBalance(tenantId, { staffMemberId: data.staffMemberId, year: data.fromDate.getFullYear() })
    const item = balance.balances.find((b) => b.leaveType === data.leaveType)
    if (item && item.available >= 0 && item.available < data.totalDays) {
      throw insufficientBalanceError(data.leaveType, data.totalDays, item.available)
    }
  }

  private static validateNotStarted(fromDate: Date, id: string): void {
    if (this.getDateOnly(fromDate) <= this.getDateOnly(new Date())) throw leaveAlreadyStartedError(id)
  }

  private static validateCanApprove(existing: { status: string; staffMember?: { userId: string | null } }, userId: string, data: ApproveLeaveRequest): void {
    if (existing.status !== 'pending') {
      if (existing.status === 'approved') throw alreadyApprovedError(data.leaveId)
      throw alreadyCancelledError(data.leaveId)
    }
    if (existing.staffMember?.userId === userId) throw cannotApproveOwnLeaveError()
    if (data.status === 'rejected' && !data.rejectionReason) throw rejectionReasonRequiredError()
  }

  private static validateCanCancel(existing: { status: string; fromDate: Date }, leaveId: string): void {
    if (existing.status === 'cancelled') throw alreadyCancelledError(leaveId)
    if (existing.status === 'rejected') throw cannotModifyApprovedError(leaveId)
    if (this.getDateOnly(existing.fromDate) <= this.getDateOnly(new Date())) throw cannotCancelPastLeaveError(leaveId)
  }

  private static async getExistingPendingLeave(tenantId: string, id: string) {
    const existing = await LeaveRepository.findById(tenantId, id)
    if (!existing) throw leaveNotFoundError(id)
    if (existing.status !== 'pending') throw cannotModifyApprovedError(id)
    return existing
  }


  // Private helpers - Data
  private static getDateOnly(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate())
  }

  private static async staffExists(tenantId: string, staffMemberId: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    return (await db.staffMember.count({ where: { id: staffMemberId, tenantId, status: 'active' } })) > 0
  }

  private static async getStaffDetails(tenantId: string, staffMemberId: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffMember.findUnique({ where: { id: staffMemberId, tenantId }, select: { firstName: true, lastName: true, employeeId: true } })
  }

  private static buildApprovalData(data: ApproveLeaveRequest, userId: string) {
    return data.status === 'approved'
      ? { status: 'approved' as LeaveStatus, approvedBy: userId, approvedAt: new Date() }
      : { status: 'rejected' as LeaveStatus, rejectedBy: userId, rejectedAt: new Date(), rejectionReason: data.rejectionReason }
  }

  private static buildBalances(usageSummary: { leaveType: string; taken: number; pending: number }[]): LeaveBalanceItem[] {
    return Object.entries(DEFAULT_LEAVE_BALANCE).map(([type, entitled]) => {
      const usage = usageSummary.find((u) => u.leaveType === type)
      const taken = usage?.taken || 0
      const pending = usage?.pending || 0
      const unlimited = hasUnlimitedBalance(type as LeaveType)
      return { leaveType: type as LeaveType, label: LEAVE_TYPE_LABELS[type as LeaveType], entitled: unlimited ? -1 : entitled, taken, pending, available: unlimited ? -1 : Math.max(0, entitled - taken - pending) }
    })
  }

  private static buildCalendarEntries(leaves: Array<{ id: string; staffMemberId: string; leaveType: string; fromDate: Date; toDate: Date; totalDays: number; status: string; staffMember: { firstName: string; lastName: string; employeeId: string; department?: { name: string } | null } }>): LeaveCalendarEntry[] {
    return leaves.map((leave) => ({ id: leave.id, staffMemberId: leave.staffMemberId, staffName: `${leave.staffMember.firstName} ${leave.staffMember.lastName}`, employeeId: leave.staffMember.employeeId, departmentName: leave.staffMember.department?.name ?? null, leaveType: leave.leaveType as LeaveType, fromDate: leave.fromDate, toDate: leave.toDate, totalDays: leave.totalDays, status: leave.status as LeaveStatus }))
  }

  private static buildPaginatedResult(data: unknown[], page: number, pageSize: number, total: number): PaginatedResult<LeaveResponse> {
    const totalPages = Math.ceil(total / pageSize)
    return { data: data.map((item) => this.toResponse(item as Record<string, unknown>)), pagination: { page, pageSize, total, totalPages, hasNext: page < totalPages, hasPrevious: page > 1 } }
  }

  private static async logAudit(tenantId: string, userId: string, resourceId: string, action: string, values: Record<string, unknown>): Promise<void> {
    await AuditLogger.logConfigChange({ tenantId, userId, resource: AuditResource.LEAVE, resourceId, newValues: { action, ...values }, description: `Leave ${action}` })
  }

  private static toResponse(entity: Record<string, unknown>): LeaveResponse {
    const e = entity as { id: string; tenantId: string; staffMemberId: string; leaveType: string; fromDate: Date; toDate: Date; totalDays: number; reason: string; medicalCertificateUrl: string | null; status: string; appliedAt: Date; approvedBy: string | null; approvedAt: Date | null; rejectedBy: string | null; rejectedAt: Date | null; rejectionReason: string | null; cancelledAt: Date | null; cancellationReason: string | null; contactNumber: string | null; emergencyContact: string | null; handoverTo: string | null; handoverNotes: string | null; createdAt: Date; updatedAt: Date; staffMember?: { id: string; employeeId: string; firstName: string; lastName: string; designation: string; departmentId: string | null } }
    return { id: e.id, tenantId: e.tenantId, staffMemberId: e.staffMemberId, leaveType: e.leaveType as LeaveType, fromDate: e.fromDate, toDate: e.toDate, totalDays: e.totalDays, reason: e.reason, medicalCertificateUrl: e.medicalCertificateUrl, status: e.status as LeaveStatus, appliedAt: e.appliedAt, approvedBy: e.approvedBy, approvedAt: e.approvedAt, rejectedBy: e.rejectedBy, rejectedAt: e.rejectedAt, rejectionReason: e.rejectionReason, cancelledAt: e.cancelledAt, cancellationReason: e.cancellationReason, contactNumber: e.contactNumber, emergencyContact: e.emergencyContact, handoverTo: e.handoverTo, handoverNotes: e.handoverNotes, createdAt: e.createdAt, updatedAt: e.updatedAt, staffMember: e.staffMember, handoverPerson: null }
  }
}
