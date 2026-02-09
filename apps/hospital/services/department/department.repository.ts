/**
 * Department Repository
 * Location: apps/hospital/services/department/department.repository.ts
 * 
 * Data access layer for Department domain.
 * CRITICAL: Every query MUST filter by tenantId for tenant isolation.
 */

import { getHospitalTenantContext } from '@healthai/database'
import type {
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  QueryDepartmentParams,
} from './department.contract'

// =============================================================================
// TYPES
// =============================================================================

interface DepartmentWithRelations {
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
}

interface PaginatedResult<T> {
  data: T[]
  total: number
}

// =============================================================================
// REPOSITORY
// =============================================================================

export class DepartmentRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    data: CreateDepartmentRequest
  ): Promise<DepartmentWithRelations> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.create({
      data: { tenantId, ...data },
      include: {
        _count: { select: { staffMembers: true } },
      },
    })
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(
    tenantId: string,
    id: string
  ): Promise<DepartmentWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.findUnique({
      where: { id, tenantId },
      include: {
        _count: { select: { staffMembers: true } },
      },
    })
  }

  static async findByCode(
    tenantId: string,
    code: string
  ): Promise<DepartmentWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.findUnique({
      where: { tenantId_code: { tenantId, code } },
      include: {
        _count: { select: { staffMembers: true } },
      },
    })
  }

  static async findMany(
    tenantId: string,
    params: QueryDepartmentParams
  ): Promise<PaginatedResult<DepartmentWithRelations>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const {
      page = 1,
      pageSize = 20,
      search,
      isActive,
      sortBy = 'name',
      sortOrder = 'asc',
    } = params

    const where = this.buildWhereClause(tenantId, { search, isActive })

    const [data, total] = await Promise.all([
      db.department.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { staffMembers: true } },
        },
      }),
      db.department.count({ where }),
    ])

    return { data, total }
  }

  static async search(
    tenantId: string,
    query: string,
    limit = 10
  ): Promise<Array<{ id: string; name: string; code: string }>> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { code: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    })
  }

  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.department.count({ where: { id, tenantId } })
    return count > 0
  }

  static async codeExists(
    tenantId: string,
    code: string,
    excludeId?: string
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const where: Record<string, unknown> = { tenantId, code }
    if (excludeId) where.id = { not: excludeId }
    const count = await db.department.count({ where })
    return count > 0
  }

  static async getStaffCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.staffMember.count({
      where: { tenantId, departmentId: id },
    })
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    id: string,
    data: UpdateDepartmentRequest
  ): Promise<DepartmentWithRelations> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.update({
      where: { id, tenantId },
      data: { ...data, updatedAt: new Date() },
      include: {
        _count: { select: { staffMembers: true } },
      },
    })
  }

  static async setHeadOfDepartment(
    tenantId: string,
    id: string,
    headOfDepartmentId: string | null
  ): Promise<DepartmentWithRelations> {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.department.update({
      where: { id, tenantId },
      data: { headOfDepartmentId, updatedAt: new Date() },
      include: {
        _count: { select: { staffMembers: true } },
      },
    })
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async softDelete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId)
    await db.department.update({
      where: { id, tenantId },
      data: { isActive: false, updatedAt: new Date() },
    })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: { search?: string; isActive?: boolean }
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId }

    if (params.isActive !== undefined) {
      where.isActive = params.isActive
    }

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { code: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ]
    }

    return where
  }
}
