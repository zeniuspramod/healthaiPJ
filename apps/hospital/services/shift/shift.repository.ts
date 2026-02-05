/**
 * Shift Repository
 * Location: apps/hospital/services/shift/shift.repository.ts
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from '@healthai/database'
import type { CreateShiftRequest, UpdateShiftRequest, QueryShiftParams } from './shift.contract'

// =============================================================================
// TYPES
// =============================================================================

interface PaginatedResult<T> {
  data: T[]
  total: number
}

interface ShiftWithRelations {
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
  department?: {
    id: string
    name: string
    code: string
  } | null
  _count?: {
    staffShifts: number
  }
}

// =============================================================================
// REPOSITORY
// =============================================================================

export class ShiftRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(tenantId: string, data: CreateShiftRequest) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        description: data.description,
        departmentId: data.departmentId,
        startTime: data.startTime,
        endTime: data.endTime,
        duration: data.duration,
        shiftType: data.shiftType,
        daysOfWeek: data.daysOfWeek || [],
        isActive: data.isActive ?? true,
      },
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { staffShifts: true },
        },
      },
    })
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.findUnique({
      where: { id, tenantId },
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { staffShifts: true },
        },
      },
    })
  }

  static async findMany(
    tenantId: string,
    params: QueryShiftParams
  ): Promise<PaginatedResult<ShiftWithRelations>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const {
      page = 1,
      pageSize = 20,
      search,
      departmentId,
      shiftType,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = params

    const where = this.buildWhereClause(tenantId, params)

    const [data, total] = await Promise.all([
      db.shift.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          department: {
            select: { id: true, name: true, code: true },
          },
          _count: {
            select: { staffShifts: true },
          },
        },
      }),
      db.shift.count({ where }),
    ])

    return { data, total }
  }

  static async search(tenantId: string, query: string, limit = 10) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { code: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      select: {
        id: true,
        name: true,
        code: true,
        startTime: true,
        endTime: true,
      },
    })
  }

  static async codeExists(
    tenantId: string,
    code: string,
    excludeId?: string
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.shift.count({
      where: {
        tenantId,
        code: code.toUpperCase(),
        ...(excludeId && { id: { not: excludeId } }),
      },
    })
    return count > 0
  }

  static async getActiveAssignmentCount(
    tenantId: string,
    shiftId: string
  ): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId)
    const now = new Date()
    return db.staffShift.count({
      where: {
        tenantId,
        shiftId,
        isActive: true,
        effectiveFrom: { lte: now },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }],
      },
    })
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(tenantId: string, id: string, data: UpdateShiftRequest) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.update({
      where: { id, tenantId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { staffShifts: true },
        },
      },
    })
  }

  static async setActive(tenantId: string, id: string, isActive: boolean) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.update({
      where: { id, tenantId },
      data: { isActive, updatedAt: new Date() },
    })
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async softDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.update({
      where: { id, tenantId },
      data: { isActive: false, updatedAt: new Date() },
    })
  }

  static async hardDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.shift.delete({ where: { id, tenantId } })
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: QueryShiftParams
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId }

    if (params.isActive !== undefined) {
      where.isActive = params.isActive
    }

    if (params.departmentId) {
      where.departmentId = params.departmentId
    }

    if (params.shiftType) {
      where.shiftType = params.shiftType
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
