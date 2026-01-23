/**
 * Service Layer Template
 * 
 * MANDATORY: All service classes MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Fill in the [PLACEHOLDERS]
 * 3. Use ONLY types from schema-types.ts
 * 4. Do NOT invent new fields
 * 5. Do NOT add fields not in Prisma schema
 * 6. Use transactions for multi-step operations
 * 7. Keep methods focused (single responsibility)
 */

import { getDiagnosticTenantContext } from '@healthai/database'
import type { [ModelName]FromSchema } from './schema-types'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 * Use ONLY fields that exist in Prisma schema
 */
export interface Create[ModelName]Input {
  // [FIELD_NAME]: [TYPE]
  // Example: name: string
  // RULE: All fields must exist in Prisma schema
}

export interface Update[ModelName]Input {
  // [FIELD_NAME]?: [TYPE]
  // Example: name?: string
  // RULE: All fields must exist in Prisma schema
}

export interface [ModelName]Filters {
  // [FILTER_NAME]?: [TYPE]
  // Example: isActive?: boolean
  // Example: search?: string
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * [ModelName]Service
 * 
 * Purpose: [WHAT_THIS_SERVICE_DOES]
 * 
 * Responsibilities:
 * - [RESPONSIBILITY_1]
 * - [RESPONSIBILITY_2]
 * - [RESPONSIBILITY_3]
 * 
 * Business Rules:
 * - [RULE_1]
 * - [RULE_2]
 * - [RULE_3]
 */
export class [ModelName]Service {
  
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new [model_name]
   * 
   * @param tenantId - Tenant identifier
   * @param data - [Model_name] data
   * @returns Created [model_name]
   * 
   * Business Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   * 
   * Validations:
   * - [VALIDATION_1]
   * - [VALIDATION_2]
   * 
   * Side Effects:
   * - [SIDE_EFFECT_1]
   * - [SIDE_EFFECT_2]
   */
  static async create(
    tenantId: string,
    data: Create[ModelName]Input
  ): Promise<[ModelName]FromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Validation (if needed)
    // if (!data.[field]) {
    //   throw new Error('[Field] is required')
    // }

    // Business logic (if needed)
    // const [computed_value] = this.[helper_method](data)

    // Database operation
    const [model_name] = await db.[model_name].create({
      data: {
        tenantId,
        // [FIELD_NAME]: data.[field_name],
        // RULE: Use ONLY fields from Prisma schema
      }
    })

    // Side effects (if needed)
    // await this.[emit_event]([model_name])

    return [model_name]
  }

  /**
   * Create multiple [model_name]s
   * 
   * @param tenantId - Tenant identifier
   * @param data - Array of [model_name] data
   * @returns Count of created records
   */
  static async createMany(
    tenantId: string,
    data: Create[ModelName]Input[]
  ): Promise<{ count: number }> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    const result = await db.[model_name].createMany({
      data: data.map(item => ({
        tenantId,
        // [FIELD_NAME]: item.[field_name],
      }))
    })

    return result
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find [model_name] by ID
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @returns [Model_name] or null
   */
  static async findById(
    tenantId: string,
    id: string
  ): Promise<[ModelName]FromSchema | null> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    const [model_name] = await db.[model_name].findUnique({
      where: { id, tenantId }
    })

    return [model_name]
  }

  /**
   * Find multiple [model_name]s with filters
   * 
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of [model_name]s
   */
  static async findMany(
    tenantId: string,
    filters: [ModelName]Filters = {}
  ): Promise<[ModelName]FromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Build where clause
    const where: any = { tenantId }

    // Apply filters
    // if (filters.[filter_name] !== undefined) {
    //   where.[field_name] = filters.[filter_name]
    // }

    // if (filters.search) {
    //   where.OR = [
    //     { [field1]: { contains: filters.search, mode: 'insensitive' } },
    //     { [field2]: { contains: filters.search, mode: 'insensitive' } }
    //   ]
    // }

    const [model_name]s = await db.[model_name].findMany({
      where,
      orderBy: { createdAt: 'desc' }
    })

    return [model_name]s
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update [model_name]
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @param data - Update data
   * @returns Updated [model_name]
   * 
   * Business Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   */
  static async update(
    tenantId: string,
    id: string,
    data: Update[ModelName]Input
  ): Promise<[ModelName]FromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Verify exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error('[Model_name] not found')
    }

    // Business logic (if needed)
    // if (data.[field] && existing.[field] !== data.[field]) {
    //   // Handle change
    // }

    // Update
    const updated = await db.[model_name].update({
      where: { id, tenantId },
      data: {
        // [FIELD_NAME]: data.[field_name],
        // RULE: Use ONLY fields from Prisma schema
      }
    })

    return updated
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete [model_name] (soft delete preferred)
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @returns Deleted [model_name]
   */
  static async delete(
    tenantId: string,
    id: string
  ): Promise<[ModelName]FromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Verify exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error('[Model_name] not found')
    }

    // Soft delete (preferred)
    const deleted = await db.[model_name].update({
      where: { id, tenantId },
      data: { isActive: false }
    })

    // Hard delete (use only if necessary)
    // const deleted = await db.[model_name].delete({
    //   where: { id, tenantId }
    // })

    return deleted
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * [Business_operation_name]
   * 
   * @param tenantId - Tenant identifier
   * @param [params] - Operation parameters
   * @returns [Result]
   * 
   * Business Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   * 
   * Example: verifyResult, calculateDiscount, generateReport
   */
  static async [businessOperation](
    tenantId: string,
    // [params]
  ): Promise<[ReturnType]> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    // Use transaction for multi-step operations
    return db.$transaction(async (tx) => {
      // Step 1: [DESCRIPTION]
      // const [result1] = await tx.[model].operation()

      // Step 2: [DESCRIPTION]
      // const [result2] = await tx.[model].operation()

      // Step 3: [DESCRIPTION]
      // return [final_result]
    })
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * [Helper_method_name]
   * 
   * @param [params] - Helper parameters
   * @returns [Result]
   * 
   * Purpose: [WHAT_THIS_HELPER_DOES]
   */
  private static [helperMethod](
    // [params]
  ): [ReturnType] {
    // Helper logic
    // Example: generateReportNumber, calculateTotal, formatData
  }
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Type definitions complete
// [ ] Section 2: Service class complete
// [ ] All types from schema-types.ts
// [ ] No invented fields
// [ ] CRUD operations implemented
// [ ] Business logic methods implemented
// [ ] Transactions used for multi-step ops
// [ ] Error handling present
// [ ] JSDoc comments complete
// [ ] Helper methods private
// [ ] Tenant isolation enforced

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: LabTestService

import { getDiagnosticTenantContext } from '@healthai/database'
import type { TestFromSchema } from './schema-types'

export interface CreateTestInput {
  name: string
  code: string
  price: number
  isActive: boolean
}

export interface TestFilters {
  isActive?: boolean
  includeParameters?: boolean
}

export class LabTestService {
  static async create(
    tenantId: string,
    data: CreateTestInput
  ): Promise<TestFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    const test = await db.test.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        price: data.price,
        isActive: data.isActive
      }
    })

    return test
  }

  static async findMany(
    tenantId: string,
    filters: TestFilters = {}
  ): Promise<TestFromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    const where: any = { tenantId }
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive
    }

    const tests = await db.test.findMany({
      where,
      ...(filters.includeParameters && { include: { parameters: true } }),
      orderBy: { name: 'asc' }
    })

    return tests
  }
}
*/
