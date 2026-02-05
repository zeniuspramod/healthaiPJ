/**
 * Hospital Portal - Repository Template
 *
 * PURPOSE: Data access layer for a domain entity
 * Handles all database operations with tenant isolation
 *
 * PRINCIPLES:
 * - Single Responsibility: CRUD operations only, NO business logic
 * - Tenant Isolation: Every query MUST filter by tenantId
 * - Type Safety: Full TypeScript coverage
 * - Composable: Query builders for complex filters
 *
 * FILE NAMING: {domain}.repository.ts
 * LOCATION: packages/services/src/hospital/{domain}/{domain}.repository.ts
 * MAX LINES: 250
 */

import { getHospitalTenantContext } from '@healthai/database'
import type {
  Create_Domain_Request,
  Update_Domain_Request,
  Query_Domain_Params,
} from './_domain_.contract'

// ============================================================================
// SECTION 1: TYPES
// ============================================================================

/**
 * Database client type from hospital context
 */
type HospitalDb = Awaited<ReturnType<typeof getHospitalTenantContext>>['db']

/**
 * Prisma where clause type for [domain]
 */
interface _Domain_WhereClause {
  tenantId: string
  id?: string
  isActive?: boolean
  OR?: Array<Record<string, unknown>>
  createdAt?: {
    gte?: Date
    lte?: Date
  }
  // Add domain-specific filters
}

/**
 * Repository result with pagination
 */
interface PaginatedResult<T> {
  data: T[]
  total: number
}

// ============================================================================
// SECTION 2: REPOSITORY CLASS
// ============================================================================

/**
 * _Domain_Repository
 *
 * Data access layer for [domain] entity
 * All methods enforce tenant isolation
 */
export class _Domain_Repository {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new [domain]
   *
   * @param tenantId - Hospital tenant ID
   * @param data - [Domain] data
   * @returns Created [domain]
   */
  static async create(tenantId: string, data: Create_Domain_Request) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.create({
      data: {
        tenantId,
        ...data,
        // Map fields explicitly if needed
        // name: data.name,
        // phone: data.phone,
      },
    })
  }

  /**
   * Create multiple [domain]s in a batch
   *
   * @param tenantId - Hospital tenant ID
   * @param items - Array of [domain] data
   * @returns Count of created records
   */
  static async createMany(tenantId: string, items: Create_Domain_Request[]) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.createMany({
      data: items.map((item) => ({
        tenantId,
        ...item,
      })),
      skipDuplicates: true,
    })
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find [domain] by ID
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @returns [Domain] or null
   */
  static async findById(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.findUnique({
      where: {
        id,
        tenantId, // CRITICAL: Always filter by tenant
      },
      // Include related data if needed
      // include: {
      //   department: true,
      // },
    })
  }

  /**
   * Find [domain] by unique field
   *
   * @param tenantId - Hospital tenant ID
   * @param field - Field name
   * @param value - Field value
   * @returns [Domain] or null
   */
  static async findByField(tenantId: string, field: string, value: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.findFirst({
      where: {
        tenantId,
        [field]: value,
      },
    })
  }

  /**
   * Find multiple [domain]s with filters and pagination
   *
   * @param tenantId - Hospital tenant ID
   * @param params - Query parameters
   * @returns Paginated [domain]s
   */
  static async findMany(
    tenantId: string,
    params: Query_Domain_Params
  ): Promise<PaginatedResult<any>> {
    const { db } = await getHospitalTenantContext(tenantId)

    const {
      page = 1,
      pageSize = 20,
      search,
      isActive,
      fromDate,
      toDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = params

    // Build where clause
    const where = this.buildWhereClause(tenantId, params)

    // Execute count and data queries in parallel
    const [data, total] = await Promise.all([
      db._domain_.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        // include: { ... },
      }),
      db._domain_.count({ where }),
    ])

    return { data, total }
  }

  /**
   * Search [domain]s for autocomplete
   * Optimized for typeahead with limited fields
   *
   * @param tenantId - Hospital tenant ID
   * @param query - Search query
   * @param limit - Max results
   * @returns Matching [domain]s
   */
  static async search(tenantId: string, query: string, limit: number = 10) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          // Add other searchable fields
        ],
      },
      take: limit,
      select: {
        id: true,
        name: true,
        phone: true,
        // Select only needed fields for performance
      },
    })
  }

  /**
   * Check if [domain] exists
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @returns Boolean
   */
  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)

    const count = await db._domain_.count({
      where: { id, tenantId },
    })

    return count > 0
  }

  /**
   * Check if [domain] with field value exists
   *
   * @param tenantId - Hospital tenant ID
   * @param field - Field name
   * @param value - Field value
   * @param excludeId - ID to exclude (for updates)
   * @returns Boolean
   */
  static async existsByField(
    tenantId: string,
    field: string,
    value: string,
    excludeId?: string
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)

    const where: any = {
      tenantId,
      [field]: value,
    }

    if (excludeId) {
      where.id = { not: excludeId }
    }

    const count = await db._domain_.count({ where })
    return count > 0
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update [domain]
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @param data - Update data
   * @returns Updated [domain]
   */
  static async update(tenantId: string, id: string, data: Update_Domain_Request) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.update({
      where: {
        id,
        tenantId, // CRITICAL: Always filter by tenant
      },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    })
  }

  /**
   * Update multiple [domain]s
   *
   * @param tenantId - Hospital tenant ID
   * @param ids - Array of [domain] IDs
   * @param data - Update data
   * @returns Count of updated records
   */
  static async updateMany(
    tenantId: string,
    ids: string[],
    data: Partial<Update_Domain_Request>
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.updateMany({
      where: {
        id: { in: ids },
        tenantId,
      },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    })
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Soft delete [domain]
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @returns Soft deleted [domain]
   */
  static async softDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.update({
      where: { id, tenantId },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    })
  }

  /**
   * Hard delete [domain]
   * Use with caution - prefer soft delete
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   */
  static async hardDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db._domain_.delete({
      where: { id, tenantId },
    })
  }

  // ==========================================================================
  // QUERY BUILDERS (Private)
  // ==========================================================================

  /**
   * Build where clause from query parameters
   */
  private static buildWhereClause(
    tenantId: string,
    params: Query_Domain_Params
  ): _Domain_WhereClause {
    const where: _Domain_WhereClause = { tenantId }

    // Active filter
    if (params.isActive !== undefined) {
      where.isActive = params.isActive
    }

    // Search filter
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search } },
        // Add other searchable fields
      ]
    }

    // Date range filter
    if (params.fromDate || params.toDate) {
      where.createdAt = {}
      if (params.fromDate) where.createdAt.gte = params.fromDate
      if (params.toDate) where.createdAt.lte = params.toDate
    }

    // Add domain-specific filters
    // if (params.departmentId) where.departmentId = params.departmentId
    // if (params.status) where.status = params.status

    return where
  }
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace _Domain_ with actual domain in PascalCase (e.g., Patient)
[ ] Replace _domain_ with actual Prisma model name (e.g., patient)
[ ] Update import path for contract types
[ ] Add domain-specific fields to where clause
[ ] Add domain-specific includes if needed
[ ] Add domain-specific search fields
[ ] Keep file under 250 lines
[ ] NO business logic - only data access
*/
