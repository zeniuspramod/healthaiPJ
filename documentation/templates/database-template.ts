/**
 * Database Operation Template
 * 
 * MANDATORY: All database operations MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. NEVER use raw database queries in API routes
 * 2. ALWAYS use getDiagnosticTenantContext for tenant isolation
 * 3. ALWAYS use transactions for multi-step operations
 * 4. ALWAYS use schema types (no invented fields)
 * 5. ALWAYS handle errors properly
 * 6. Keep database logic in service layer ONLY
 */

import { getDiagnosticTenantContext } from '@healthai/database'
import type { [ModelName]FromSchema } from './schema-types'

// ============================================================================
// SECTION 1: TENANT CONTEXT (Required - ALWAYS)
// ============================================================================

/**
 * Get tenant-specific database context
 * 
 * CRITICAL: This MUST be called for ALL database operations
 * Ensures tenant isolation and data security
 */
async function getTenantDb(tenantId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId)
  return db
}

// ============================================================================
// SECTION 2: SINGLE RECORD OPERATIONS
// ============================================================================

/**
 * Create a single record
 * 
 * Rules:
 * - Use ONLY fields from Prisma schema
 * - Include tenantId in data
 * - Return created record
 */
async function createRecord(
  tenantId: string,
  data: Omit<[ModelName]FromSchema, 'id' | 'createdAt' | 'updatedAt'>
): Promise<[ModelName]FromSchema> {
  const db = await getTenantDb(tenantId)
  
  const record = await db.[model_name].create({
    data: {
      tenantId,
      // [field]: data.[field],
      // RULE: Use ONLY fields from schema
    }
  })
  
  return record
}

/**
 * Find record by ID
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Return null if not found
 */
async function findRecordById(
  tenantId: string,
  id: string
): Promise<[ModelName]FromSchema | null> {
  const db = await getTenantDb(tenantId)
  
  const record = await db.[model_name].findUnique({
    where: {
      id,
      tenantId  // CRITICAL: Always filter by tenantId
    }
  })
  
  return record
}

/**
 * Update record by ID
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Use ONLY fields from schema
 * - Verify record exists first
 */
async function updateRecord(
  tenantId: string,
  id: string,
  data: Partial<Omit<[ModelName]FromSchema, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>>
): Promise<[ModelName]FromSchema> {
  const db = await getTenantDb(tenantId)
  
  // Verify exists
  const existing = await findRecordById(tenantId, id)
  if (!existing) {
    throw new Error('[Model_name] not found')
  }
  
  const updated = await db.[model_name].update({
    where: {
      id,
      tenantId  // CRITICAL: Always filter by tenantId
    },
    data: {
      // [field]: data.[field],
      // RULE: Use ONLY fields from schema
    }
  })
  
  return updated
}

/**
 * Delete record by ID (soft delete preferred)
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Prefer soft delete (isActive: false)
 * - Use hard delete only if necessary
 */
async function deleteRecord(
  tenantId: string,
  id: string
): Promise<[ModelName]FromSchema> {
  const db = await getTenantDb(tenantId)
  
  // Verify exists
  const existing = await findRecordById(tenantId, id)
  if (!existing) {
    throw new Error('[Model_name] not found')
  }
  
  // Soft delete (preferred)
  const deleted = await db.[model_name].update({
    where: {
      id,
      tenantId  // CRITICAL: Always filter by tenantId
    },
    data: {
      isActive: false
    }
  })
  
  // Hard delete (use only if necessary)
  // const deleted = await db.[model_name].delete({
  //   where: {
  //     id,
  //     tenantId  // CRITICAL: Always filter by tenantId
  //   }
  // })
  
  return deleted
}

// ============================================================================
// SECTION 3: MULTIPLE RECORD OPERATIONS
// ============================================================================

/**
 * Find multiple records with filters
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Support pagination
 * - Support sorting
 * - Support filtering
 */
async function findManyRecords(
  tenantId: string,
  filters: {
    search?: string
    [filterName]?: any
    page?: number
    pageSize?: number
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  } = {}
): Promise<[ModelName]FromSchema[]> {
  const db = await getTenantDb(tenantId)
  
  // Build where clause
  const where: any = {
    tenantId  // CRITICAL: Always filter by tenantId
  }
  
  // Apply filters
  if (filters.[filterName] !== undefined) {
    where.[field] = filters.[filterName]
  }
  
  // Apply search
  if (filters.search) {
    where.OR = [
      { [field1]: { contains: filters.search, mode: 'insensitive' } },
      { [field2]: { contains: filters.search, mode: 'insensitive' } }
    ]
  }
  
  // Pagination
  const page = filters.page || 1
  const pageSize = filters.pageSize || 50
  const skip = (page - 1) * pageSize
  
  // Sorting
  const orderBy: any = {}
  if (filters.sortBy) {
    orderBy[filters.sortBy] = filters.sortOrder || 'asc'
  } else {
    orderBy.createdAt = 'desc'  // Default sort
  }
  
  const records = await db.[model_name].findMany({
    where,
    orderBy,
    skip,
    take: pageSize
  })
  
  return records
}

/**
 * Create multiple records
 * 
 * Rules:
 * - Use createMany for bulk inserts
 * - Include tenantId for all records
 * - Use ONLY fields from schema
 */
async function createManyRecords(
  tenantId: string,
  data: Array<Omit<[ModelName]FromSchema, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<{ count: number }> {
  const db = await getTenantDb(tenantId)
  
  const result = await db.[model_name].createMany({
    data: data.map(item => ({
      tenantId,
      // [field]: item.[field],
      // RULE: Use ONLY fields from schema
    }))
  })
  
  return result
}

/**
 * Count records with filters
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Support same filters as findMany
 */
async function countRecords(
  tenantId: string,
  filters: {
    [filterName]?: any
  } = {}
): Promise<number> {
  const db = await getTenantDb(tenantId)
  
  // Build where clause (same as findMany)
  const where: any = {
    tenantId  // CRITICAL: Always filter by tenantId
  }
  
  // Apply filters
  if (filters.[filterName] !== undefined) {
    where.[field] = filters.[filterName]
  }
  
  const count = await db.[model_name].count({ where })
  
  return count
}

// ============================================================================
// SECTION 4: TRANSACTION OPERATIONS (Multi-Step)
// ============================================================================

/**
 * Multi-step operation with transaction
 * 
 * CRITICAL: Use transactions for operations that:
 * - Create/update multiple records
 * - Have dependencies between operations
 * - Need atomicity (all or nothing)
 * 
 * Rules:
 * - Use db.$transaction()
 * - All operations inside transaction
 * - Rollback on any error
 */
async function multiStepOperation(
  tenantId: string,
  data: any
): Promise<any> {
  const db = await getTenantDb(tenantId)
  
  return db.$transaction(async (tx) => {
    // Step 1: [DESCRIPTION]
    const step1Result = await tx.[model1].create({
      data: {
        tenantId,
        // [field]: data.[field]
      }
    })
    
    // Step 2: [DESCRIPTION]
    const step2Result = await tx.[model2].createMany({
      data: data.[items].map((item: any) => ({
        tenantId,
        [foreignKey]: step1Result.id,
        // [field]: item.[field]
      }))
    })
    
    // Step 3: [DESCRIPTION]
    const step3Result = await tx.[model3].update({
      where: {
        id: data.[id],
        tenantId
      },
      data: {
        // [field]: [value]
      }
    })
    
    // Return combined result
    return {
      [result1]: step1Result,
      [result2]: step2Result,
      [result3]: step3Result
    }
  })
}

// ============================================================================
// SECTION 5: RELATION OPERATIONS
// ============================================================================

/**
 * Find record with relations
 * 
 * Rules:
 * - Use include for relations
 * - Always include tenantId in where clause
 * - Be selective (don't include unnecessary relations)
 */
async function findRecordWithRelations(
  tenantId: string,
  id: string,
  options: {
    include[Relation1]?: boolean
    include[Relation2]?: boolean
  } = {}
): Promise<[ModelName]FromSchema | null> {
  const db = await getTenantDb(tenantId)
  
  const include: any = {}
  
  if (options.include[Relation1]) {
    include.[relation1] = true
  }
  
  if (options.include[Relation2]) {
    include.[relation2] = {
      select: {
        // Select specific fields only
        id: true,
        name: true
      }
    }
  }
  
  const record = await db.[model_name].findUnique({
    where: {
      id,
      tenantId  // CRITICAL: Always filter by tenantId
    },
    include
  })
  
  return record
}

// ============================================================================
// SECTION 6: AGGREGATION OPERATIONS
// ============================================================================

/**
 * Aggregate data
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Use appropriate aggregation functions
 */
async function aggregateRecords(
  tenantId: string,
  filters: {
    [filterName]?: any
  } = {}
): Promise<any> {
  const db = await getTenantDb(tenantId)
  
  // Build where clause
  const where: any = {
    tenantId  // CRITICAL: Always filter by tenantId
  }
  
  // Apply filters
  if (filters.[filterName] !== undefined) {
    where.[field] = filters.[filterName]
  }
  
  const result = await db.[model_name].aggregate({
    where,
    _count: true,
    _sum: {
      [numeric_field]: true
    },
    _avg: {
      [numeric_field]: true
    },
    _min: {
      [field]: true
    },
    _max: {
      [field]: true
    }
  })
  
  return result
}

/**
 * Group by with aggregation
 * 
 * Rules:
 * - Always include tenantId in where clause
 * - Group by non-sensitive fields only
 */
async function groupByRecords(
  tenantId: string,
  groupBy: string[],
  filters: {
    [filterName]?: any
  } = {}
): Promise<any[]> {
  const db = await getTenantDb(tenantId)
  
  // Build where clause
  const where: any = {
    tenantId  // CRITICAL: Always filter by tenantId
  }
  
  // Apply filters
  if (filters.[filterName] !== undefined) {
    where.[field] = filters.[filterName]
  }
  
  const result = await db.[model_name].groupBy({
    by: groupBy as any,
    where,
    _count: true,
    _sum: {
      [numeric_field]: true
    }
  })
  
  return result
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Tenant context used
// [ ] Section 2: Single record operations
// [ ] Section 3: Multiple record operations
// [ ] Section 4: Transaction operations (if needed)
// [ ] Section 5: Relation operations (if needed)
// [ ] Section 6: Aggregation operations (if needed)
// [ ] Always use getDiagnosticTenantContext
// [ ] Always filter by tenantId
// [ ] Use ONLY schema fields
// [ ] Transactions for multi-step ops
// [ ] Proper error handling
// [ ] No raw SQL queries

// ============================================================================
// CRITICAL RULES
// ============================================================================
// 1. NEVER use database operations in API routes
//    ✅ Service layer only
//    ❌ API routes
//
// 2. ALWAYS use getDiagnosticTenantContext
//    ✅ const { db } = await getDiagnosticTenantContext(tenantId)
//    ❌ import { db } from '@healthai/database'
//
// 3. ALWAYS filter by tenantId
//    ✅ where: { id, tenantId }
//    ❌ where: { id }
//
// 4. ALWAYS use transactions for multi-step operations
//    ✅ db.$transaction(async (tx) => { ... })
//    ❌ Multiple separate operations
//
// 5. ALWAYS use schema types
//    ✅ [ModelName]FromSchema
//    ❌ Invented fields

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: Lab Result Operations

import { getDiagnosticTenantContext } from '@healthai/database'
import type { LabResultFromSchema } from './schema-types'

export class ResultDatabaseOperations {
  // Create result with items (transaction)
  static async createResultWithItems(
    tenantId: string,
    data: {
      orderId: string
      reportNumber: string
      items: Array<{
        testId: string
        value: string
        unit: string
      }>
    }
  ): Promise<LabResultFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)
    
    return db.$transaction(async (tx) => {
      // Create result
      const result = await tx.labResult.create({
        data: {
          tenantId,
          orderId: data.orderId,
          reportNumber: data.reportNumber,
          status: 'draft'
        }
      })
      
      // Create items
      await tx.labResultItem.createMany({
        data: data.items.map(item => ({
          tenantId,
          resultId: result.id,
          testId: item.testId,
          value: item.value,
          unit: item.unit
        }))
      })
      
      // Update order status
      await tx.labOrder.update({
        where: {
          id: data.orderId,
          tenantId
        },
        data: {
          status: 'completed'
        }
      })
      
      return result
    })
  }
  
  // Find result with items
  static async findResultWithItems(
    tenantId: string,
    id: string
  ): Promise<LabResultFromSchema | null> {
    const { db } = await getDiagnosticTenantContext(tenantId)
    
    const result = await db.labResult.findUnique({
      where: {
        id,
        tenantId
      },
      include: {
        items: true,
        order: {
          select: {
            id: true,
            orderNumber: true,
            patient: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    })
    
    return result
  }
}
*/
