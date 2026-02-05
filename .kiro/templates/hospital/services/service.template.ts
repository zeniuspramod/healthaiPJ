/**
 * Hospital Portal - Service Template
 *
 * PURPOSE: Business logic layer for a domain entity
 * Orchestrates repositories and enforces business rules
 *
 * PRINCIPLES:
 * - Single Responsibility: One service per domain concern
 * - Thin Services: < 300 lines, delegate to specialized services
 * - No Direct DB Access: Use repositories only
 * - Transaction Aware: Use transactions for multi-step operations
 * - Error Handling: Throw domain-specific errors
 *
 * FILE NAMING: {domain}.service.ts
 * LOCATION: packages/services/src/hospital/{domain}/{domain}.service.ts
 * MAX LINES: 300
 */

import { getHospitalTenantContext } from '@healthai/database'
import { _Domain_Repository } from './_domain_.repository'
import {
  type Create_Domain_Request,
  type Update_Domain_Request,
  type Query_Domain_Params,
  type _Domain_Response,
  validateCreate_Domain_Request,
  validateUpdate_Domain_Request,
} from './_domain_.contract'
import {
  _Domain_Error,
  _Domain_ErrorCodes,
  _domain_NotFoundError,
  _domain_DuplicateError,
  _domain_ValidationError,
} from './_domain_.errors'

// ============================================================================
// SECTION 1: SERVICE RESULT TYPES
// ============================================================================

/**
 * Paginated list result
 */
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

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * _Domain_Service
 *
 * Business logic for [domain] operations
 *
 * Responsibilities:
 * - Validate business rules
 * - Orchestrate repository operations
 * - Handle transactions
 * - Transform data for API responses
 */
export class _Domain_Service {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new [domain]
   *
   * Business Rules:
   * - [Rule 1]
   * - [Rule 2]
   *
   * @param tenantId - Hospital tenant ID
   * @param input - [Domain] data
   * @returns Created [domain]
   * @throws _Domain_Error if validation fails or duplicate exists
   */
  static async create(
    tenantId: string,
    input: Create_Domain_Request
  ): Promise<_Domain_Response> {
    // 1. Validate input
    const data = validateCreate_Domain_Request(input)

    // 2. Check for duplicates (if applicable)
    // const existingByPhone = await _Domain_Repository.existsByField(
    //   tenantId,
    //   'phone',
    //   data.phone
    // )
    // if (existingByPhone) {
    //   throw _domain_DuplicateError('phone', data.phone)
    // }

    // 3. Apply business rules
    // const processedData = this.applyBusinessRules(data)

    // 4. Create via repository
    const created = await _Domain_Repository.create(tenantId, data)

    // 5. Post-creation actions (if any)
    // await this.onCreated(tenantId, created)

    return this.toResponse(created)
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get [domain] by ID
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @returns [Domain] response
   * @throws _Domain_Error if not found
   */
  static async getById(
    tenantId: string,
    id: string
  ): Promise<_Domain_Response> {
    const entity = await _Domain_Repository.findById(tenantId, id)

    if (!entity) {
      throw _domain_NotFoundError(id)
    }

    return this.toResponse(entity)
  }

  /**
   * List [domain]s with filters and pagination
   *
   * @param tenantId - Hospital tenant ID
   * @param params - Query parameters
   * @returns Paginated [domain]s
   */
  static async list(
    tenantId: string,
    params: Query_Domain_Params
  ): Promise<PaginatedResult<_Domain_Response>> {
    const { page = 1, pageSize = 20 } = params

    const { data, total } = await _Domain_Repository.findMany(tenantId, params)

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

  /**
   * Search [domain]s for autocomplete
   *
   * @param tenantId - Hospital tenant ID
   * @param query - Search query
   * @param limit - Max results
   * @returns Matching [domain]s
   */
  static async search(
    tenantId: string,
    query: string,
    limit: number = 10
  ): Promise<Array<{ id: string; label: string }>> {
    const results = await _Domain_Repository.search(tenantId, query, limit)

    return results.map((item) => ({
      id: item.id,
      label: item.name, // Adjust based on domain
    }))
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update [domain]
   *
   * Business Rules:
   * - [Rule 1]
   * - [Rule 2]
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @param input - Update data
   * @returns Updated [domain]
   * @throws _Domain_Error if not found or validation fails
   */
  static async update(
    tenantId: string,
    id: string,
    input: Update_Domain_Request
  ): Promise<_Domain_Response> {
    // 1. Validate input
    const data = validateUpdate_Domain_Request(input)

    // 2. Verify exists
    const existing = await _Domain_Repository.findById(tenantId, id)
    if (!existing) {
      throw _domain_NotFoundError(id)
    }

    // 3. Check for duplicates on unique fields (if being updated)
    // if (data.phone && data.phone !== existing.phone) {
    //   const existingByPhone = await _Domain_Repository.existsByField(
    //     tenantId,
    //     'phone',
    //     data.phone,
    //     id // Exclude current record
    //   )
    //   if (existingByPhone) {
    //     throw _domain_DuplicateError('phone', data.phone)
    //   }
    // }

    // 4. Apply business rules
    // this.validateStateTransition(existing, data)

    // 5. Update via repository
    const updated = await _Domain_Repository.update(tenantId, id, data)

    // 6. Post-update actions (if any)
    // await this.onUpdated(tenantId, existing, updated)

    return this.toResponse(updated)
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete [domain] (soft delete)
   *
   * Business Rules:
   * - [Rule 1]
   * - [Rule 2]
   *
   * @param tenantId - Hospital tenant ID
   * @param id - [Domain] ID
   * @throws _Domain_Error if not found or cannot be deleted
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    // 1. Verify exists
    const existing = await _Domain_Repository.findById(tenantId, id)
    if (!existing) {
      throw _domain_NotFoundError(id)
    }

    // 2. Check if can be deleted
    // const canDelete = await this.canDelete(tenantId, existing)
    // if (!canDelete.allowed) {
    //   throw _domain_BusinessError(canDelete.reason)
    // }

    // 3. Soft delete via repository
    await _Domain_Repository.softDelete(tenantId, id)

    // 4. Post-delete actions (if any)
    // await this.onDeleted(tenantId, existing)
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * [Business operation description]
   *
   * Use transactions for multi-step operations
   *
   * @param tenantId - Hospital tenant ID
   * @param params - Operation parameters
   * @returns Operation result
   */
  static async performBusinessOperation(
    tenantId: string,
    // params
  ): Promise<any> {
    const { db } = await getHospitalTenantContext(tenantId)

    // Use transaction for multi-step operations
    return db.$transaction(async (tx) => {
      // Step 1: [Description]
      // const result1 = await tx._domain_.operation()

      // Step 2: [Description]
      // const result2 = await tx._domain_.operation()

      // Return final result
      // return result
    })
  }

  // ==========================================================================
  // PRIVATE HELPER METHODS
  // ==========================================================================

  /**
   * Transform database entity to API response
   */
  private static toResponse(entity: any): _Domain_Response {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      // Map all response fields
      // name: entity.name,
      // phone: entity.phone,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    }
  }

  /**
   * Apply business rules to input data
   */
  // private static applyBusinessRules(data: Create_Domain_Request) {
  //   // Apply transformations, defaults, etc.
  //   return {
  //     ...data,
  //     // Add computed fields
  //   }
  // }

  /**
   * Validate state transition
   */
  // private static validateStateTransition(
  //   existing: any,
  //   update: Update_Domain_Request
  // ): void {
  //   // Check if state transition is allowed
  //   // throw _domain_BusinessError('Invalid state transition')
  // }

  /**
   * Check if entity can be deleted
   */
  // private static async canDelete(
  //   tenantId: string,
  //   entity: any
  // ): Promise<{ allowed: boolean; reason?: string }> {
  //   // Check for dependencies
  //   return { allowed: true }
  // }
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace _Domain_ with actual domain in PascalCase (e.g., Patient)
[ ] Replace _domain_ with actual domain in camelCase (e.g., patient)
[ ] Update import paths for repository, contract, errors
[ ] Implement business rules in create/update methods
[ ] Add domain-specific validation
[ ] Add domain-specific business operations
[ ] Implement toResponse transformation
[ ] Keep file under 300 lines
[ ] Use transactions for multi-step operations
[ ] Throw domain-specific errors
*/
