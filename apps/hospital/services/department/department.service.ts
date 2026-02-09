/**
 * Department Service
 * Location: apps/hospital/services/department/department.service.ts
 * 
 * Business logic for Department domain.
 * Includes audit logging, validation, and business rules.
 */

import { DepartmentRepository } from './department.repository'
import {
  type CreateDepartmentRequest,
  type UpdateDepartmentRequest,
  type QueryDepartmentParams,
  type DepartmentResponse,
  validateCreateDepartmentRequest,
  validateUpdateDepartmentRequest,
} from './department.contract'
import {
  departmentNotFoundError,
  departmentDuplicateCodeError,
  departmentHasStaffError,
  departmentHeadNotFoundError,
} from './department.errors'
import { AuditLogger } from '@/lib/security'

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

export class DepartmentService {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    userId: string,
    input: CreateDepartmentRequest
  ): Promise<DepartmentResponse> {
    const data = validateCreateDepartmentRequest(input)

    // Check for duplicate code
    const codeExists = await DepartmentRepository.codeExists(tenantId, data.code)
    if (codeExists) {
      throw departmentDuplicateCodeError()
    }

    // Validate head of department if provided
    if (data.headOfDepartmentId) {
      const headExists = await this.validateStaffExists(
        tenantId,
        data.headOfDepartmentId
      )
      if (!headExists) {
        throw departmentHeadNotFoundError()
      }
    }

    const created = await DepartmentRepository.create(tenantId, data)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: 'Department',
      resourceId: created.id,
      newValues: { name: data.name, code: data.code },
      description: `Created department: ${data.name}`,
    })

    return this.toResponse(created)
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async getById(
    tenantId: string,
    id: string
  ): Promise<DepartmentResponse> {
    const entity = await DepartmentRepository.findById(tenantId, id)
    if (!entity) {
      throw departmentNotFoundError(id)
    }
    return this.toResponse(entity)
  }

  static async list(
    tenantId: string,
    params: QueryDepartmentParams
  ): Promise<PaginatedResult<DepartmentResponse>> {
    const { page = 1, pageSize = 20 } = params
    const { data, total } = await DepartmentRepository.findMany(tenantId, params)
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
  ): Promise<Array<{ id: string; label: string; code: string }>> {
    const results = await DepartmentRepository.search(tenantId, query, limit)
    return results.map((item) => ({
      id: item.id,
      label: item.name,
      code: item.code,
    }))
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    userId: string,
    id: string,
    input: UpdateDepartmentRequest
  ): Promise<DepartmentResponse> {
    const data = validateUpdateDepartmentRequest(input)

    const existing = await DepartmentRepository.findById(tenantId, id)
    if (!existing) {
      throw departmentNotFoundError(id)
    }

    // Check for duplicate code on update
    if (data.code && data.code !== existing.code) {
      const codeExists = await DepartmentRepository.codeExists(
        tenantId,
        data.code,
        id
      )
      if (codeExists) {
        throw departmentDuplicateCodeError()
      }
    }

    // Validate head of department if being changed
    if (
      data.headOfDepartmentId &&
      data.headOfDepartmentId !== existing.headOfDepartmentId
    ) {
      const headExists = await this.validateStaffExists(
        tenantId,
        data.headOfDepartmentId
      )
      if (!headExists) {
        throw departmentHeadNotFoundError()
      }
    }

    const updated = await DepartmentRepository.update(tenantId, id, data)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: 'Department',
      resourceId: id,
      oldValues: { name: existing.name, code: existing.code },
      newValues: { name: updated.name, code: updated.code },
      description: `Updated department: ${updated.name}`,
    })

    return this.toResponse(updated)
  }

  static async setHeadOfDepartment(
    tenantId: string,
    userId: string,
    id: string,
    headOfDepartmentId: string | null
  ): Promise<DepartmentResponse> {
    const existing = await DepartmentRepository.findById(tenantId, id)
    if (!existing) {
      throw departmentNotFoundError(id)
    }

    if (headOfDepartmentId) {
      const headExists = await this.validateStaffExists(
        tenantId,
        headOfDepartmentId
      )
      if (!headExists) {
        throw departmentHeadNotFoundError()
      }
    }

    const updated = await DepartmentRepository.setHeadOfDepartment(
      tenantId,
      id,
      headOfDepartmentId
    )

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: 'Department',
      resourceId: id,
      oldValues: { headOfDepartmentId: existing.headOfDepartmentId },
      newValues: { headOfDepartmentId },
      description: `Updated head of department for: ${existing.name}`,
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
    const existing = await DepartmentRepository.findById(tenantId, id)
    if (!existing) {
      throw departmentNotFoundError(id)
    }

    // Check for assigned staff
    const staffCount = await DepartmentRepository.getStaffCount(tenantId, id)
    if (staffCount > 0) {
      throw departmentHasStaffError(staffCount)
    }

    await DepartmentRepository.softDelete(tenantId, id)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: 'Department',
      resourceId: id,
      oldValues: { name: existing.name, code: existing.code },
      description: `Deleted department: ${existing.name}`,
    })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static async validateStaffExists(
    tenantId: string,
    staffId: string
  ): Promise<boolean> {
    const { db } = await import('@healthai/database').then((m) =>
      m.getHospitalTenantContext(tenantId)
    )
    const count = await db.staffMember.count({
      where: { id: staffId, tenantId },
    })
    return count > 0
  }

  private static toResponse(entity: {
    id: string
    tenantId: string
    name: string
    code: string
    description: string | null
    headOfDepartmentId: string | null
    phone: string | null
    email: string | null
    location: string | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    _count?: { staffMembers: number }
    headOfDepartment?: { firstName: string; lastName: string } | null
  }): DepartmentResponse {
    const headName = entity.headOfDepartment
      ? `${entity.headOfDepartment.firstName} ${entity.headOfDepartment.lastName}`
      : null

    return {
      id: entity.id,
      tenantId: entity.tenantId,
      name: entity.name,
      code: entity.code,
      description: entity.description,
      headOfDepartmentId: entity.headOfDepartmentId,
      headOfDepartmentName: headName,
      phone: entity.phone,
      email: entity.email,
      location: entity.location,
      isActive: entity.isActive,
      staffCount: entity._count?.staffMembers ?? 0,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    }
  }
}
