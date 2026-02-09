/**
 * Shift Service
 * Location: apps/hospital/services/shift/shift.service.ts
 * 
 * Business logic for Shift domain.
 * Includes audit logging, validation, and business rules.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.8, 12.1
 */

import { ShiftRepository } from './shift.repository'
import {
  type CreateShiftRequest,
  type UpdateShiftRequest,
  type QueryShiftParams,
  type ShiftResponse,
  validateCreateShiftRequest,
  validateUpdateShiftRequest,
  calculateShiftDuration,
} from './shift.contract'
import {
  shiftNotFoundError,
  shiftDuplicateCodeError,
  shiftHasAssignmentsError,
  shiftDepartmentNotFoundError,
  shiftRotationalRequiresDaysError,
} from './shift.errors'
import { AuditLogger, AuditResource } from '@/lib/security'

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

// =============================================================================
// SERVICE
// =============================================================================

export class ShiftService {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    userId: string,
    input: CreateShiftRequest
  ): Promise<ShiftResponse> {
    const data = validateCreateShiftRequest(input)

    // Check for duplicate code (Requirement 3.8)
    const codeExists = await ShiftRepository.codeExists(tenantId, data.code)
    if (codeExists) {
      throw shiftDuplicateCodeError(data.code)
    }

    // Validate department if provided (Requirement 3.3)
    if (data.departmentId) {
      const deptExists = await this.validateDepartmentExists(tenantId, data.departmentId)
      if (!deptExists) {
        throw shiftDepartmentNotFoundError(data.departmentId)
      }
    }

    // Validate rotational shifts have days of week (Requirement 3.4)
    if (data.shiftType === 'rotational' && (!data.daysOfWeek || data.daysOfWeek.length === 0)) {
      throw shiftRotationalRequiresDaysError()
    }

    // Auto-calculate duration if not provided
    const duration = data.duration || calculateShiftDuration(data.startTime, data.endTime)

    const created = await ShiftRepository.create(tenantId, {
      ...data,
      duration,
    })

    // Audit log (Requirement 12.1)
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: created.id,
      newValues: { name: data.name, code: data.code, shiftType: data.shiftType },
      description: `Created shift: ${data.name} (${data.code})`,
    })

    return this.toResponse(created)
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async getById(
    tenantId: string,
    id: string
  ): Promise<ShiftResponse> {
    const entity = await ShiftRepository.findById(tenantId, id)
    if (!entity) {
      throw shiftNotFoundError(id)
    }
    return this.toResponse(entity)
  }

  static async list(
    tenantId: string,
    params: QueryShiftParams
  ): Promise<PaginatedResult<ShiftResponse>> {
    const { page = 1, pageSize = 20 } = params
    const { data, total } = await ShiftRepository.findMany(tenantId, params)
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

  static async search(
    tenantId: string,
    query: string,
    limit = 10
  ): Promise<Array<{ id: string; label: string; code: string; time: string }>> {
    const results = await ShiftRepository.search(tenantId, query, limit)
    return results.map((item) => ({
      id: item.id,
      label: item.name,
      code: item.code,
      time: `${item.startTime} - ${item.endTime}`,
    }))
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    userId: string,
    id: string,
    input: UpdateShiftRequest
  ): Promise<ShiftResponse> {
    const data = validateUpdateShiftRequest(input)

    const existing = await ShiftRepository.findById(tenantId, id)
    if (!existing) {
      throw shiftNotFoundError(id)
    }

    // Validate department if being changed
    if (data.departmentId && data.departmentId !== existing.departmentId) {
      const deptExists = await this.validateDepartmentExists(tenantId, data.departmentId)
      if (!deptExists) {
        throw shiftDepartmentNotFoundError(data.departmentId)
      }
    }

    // Validate rotational shifts have days of week
    const newShiftType = data.shiftType || existing.shiftType
    const newDaysOfWeek = data.daysOfWeek !== undefined ? data.daysOfWeek : existing.daysOfWeek
    if (newShiftType === 'rotational' && (!newDaysOfWeek || newDaysOfWeek.length === 0)) {
      throw shiftRotationalRequiresDaysError()
    }

    // Recalculate duration if times changed
    let duration = data.duration
    if ((data.startTime || data.endTime) && !data.duration) {
      const startTime = data.startTime || existing.startTime
      const endTime = data.endTime || existing.endTime
      duration = calculateShiftDuration(startTime, endTime)
    }

    const updated = await ShiftRepository.update(tenantId, id, {
      ...data,
      ...(duration && { duration }),
    })

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      oldValues: { name: existing.name, shiftType: existing.shiftType },
      newValues: { name: updated.name, shiftType: updated.shiftType },
      description: `Updated shift: ${updated.name}`,
    })

    return this.toResponse(updated)
  }

  static async setActive(
    tenantId: string,
    userId: string,
    id: string,
    isActive: boolean
  ): Promise<ShiftResponse> {
    const existing = await ShiftRepository.findById(tenantId, id)
    if (!existing) {
      throw shiftNotFoundError(id)
    }

    // Check for active assignments before deactivating
    if (!isActive) {
      const assignmentCount = await ShiftRepository.getActiveAssignmentCount(tenantId, id)
      if (assignmentCount > 0) {
        throw shiftHasAssignmentsError(id, assignmentCount)
      }
    }

    const updated = await ShiftRepository.setActive(tenantId, id, isActive)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      oldValues: { isActive: existing.isActive },
      newValues: { isActive },
      description: `${isActive ? 'Activated' : 'Deactivated'} shift: ${existing.name}`,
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
    const existing = await ShiftRepository.findById(tenantId, id)
    if (!existing) {
      throw shiftNotFoundError(id)
    }

    // Check for active assignments
    const assignmentCount = await ShiftRepository.getActiveAssignmentCount(tenantId, id)
    if (assignmentCount > 0) {
      throw shiftHasAssignmentsError(id, assignmentCount)
    }

    await ShiftRepository.softDelete(tenantId, id)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      oldValues: { name: existing.name, code: existing.code },
      description: `Deleted shift: ${existing.name}`,
    })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static async validateDepartmentExists(
    tenantId: string,
    departmentId: string
  ): Promise<boolean> {
    const { db } = await import('@healthai/database').then((m) =>
      m.getHospitalTenantContext(tenantId)
    )
    const count = await db.department.count({
      where: { id: departmentId, tenantId, isActive: true },
    })
    return count > 0
  }

  private static toResponse(entity: {
    id: string
    tenantId: string
    departmentId: string | null
    name: string
    code: string
    description: string | null
    startTime: string
    endTime: string
    duration: number
    shiftType: string
    daysOfWeek: string[]
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    department?: { id: string; name: string; code: string } | null
    _count?: { staffShifts: number }
  }): ShiftResponse {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      departmentId: entity.departmentId,
      name: entity.name,
      code: entity.code,
      description: entity.description,
      startTime: entity.startTime,
      endTime: entity.endTime,
      duration: entity.duration,
      shiftType: entity.shiftType as 'regular' | 'rotational' | 'on_call',
      daysOfWeek: entity.daysOfWeek,
      isActive: entity.isActive,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      department: entity.department || null,
      _count: entity._count,
    }
  }
}
