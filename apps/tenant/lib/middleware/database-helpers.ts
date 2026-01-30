import type { PrismaClient } from '@prisma/client'
import { getDbClient, requiresTenantFilter } from '@/lib/db-client'
import { TenantContext } from './tenant-isolation'

/**
 * Database Query Helpers with Automatic Tenant Filtering
 * 
 * These helpers ensure that ALL database queries are properly filtered by tenantId
 * for shared deployments and provide additional security for isolated deployments.
 */

export interface TenantFilteredQuery<T = any> {
  where?: T
  select?: any
  include?: any
  orderBy?: any
  skip?: number
  take?: number
}

/**
 * Get a database client with tenant context
 */
export async function getTenantDb(tenantId: string): Promise<PrismaClient> {
  return getDbClient()
}

/**
 * Add tenant filter to where clause if required
 */
export async function addTenantFilter<T extends Record<string, any>>(
  tenantId: string,
  where: T = {} as T
): Promise<T> {
  const requiresFilter = await requiresTenantFilter(tenantId)
  
  if (requiresFilter) {
    return {
      ...where,
      tenantId,
    } as T
  }
  
  // For isolated deployments, still add tenantId for additional security
  return {
    ...where,
    tenantId,
  } as T
}

/**
 * Execute a findMany query with automatic tenant filtering
 */
export async function findManyTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  query: TenantFilteredQuery<T> = {}
) {
  const db = await getTenantDb(tenantId)
  const { where, ...options } = query
  
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].findMany({
    where: filteredWhere,
    ...options,
  })
}

/**
 * Execute a findUnique query with automatic tenant filtering
 */
export async function findUniqueTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  query: TenantFilteredQuery<T>
) {
  const db = await getTenantDb(tenantId)
  const { where, ...options } = query
  
  if (!where) {
    throw new Error('where clause is required for findUnique')
  }
  
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].findUnique({
    where: filteredWhere,
    ...options,
  })
}

/**
 * Execute a findFirst query with automatic tenant filtering
 */
export async function findFirstTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  query: TenantFilteredQuery<T> = {}
) {
  const db = await getTenantDb(tenantId)
  const { where, ...options } = query
  
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].findFirst({
    where: filteredWhere,
    ...options,
  })
}

/**
 * Execute a count query with automatic tenant filtering
 */
export async function countTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T = {} as T
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].count({
    where: filteredWhere,
  })
}

/**
 * Execute a create query with automatic tenant assignment
 */
export async function createTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  data: T,
  options: any = {}
) {
  const db = await getTenantDb(tenantId)
  
  // Always add tenantId to data
  const dataWithTenant = {
    ...data,
    tenantId,
  }
  
  return (db as any)[model].create({
    data: dataWithTenant,
    ...options,
  })
}

/**
 * Execute a createMany query with automatic tenant assignment
 */
export async function createManyTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  data: T[],
  options: any = {}
) {
  const db = await getTenantDb(tenantId)
  
  // Add tenantId to all records
  const dataWithTenant = data.map(item => ({
    ...item,
    tenantId,
  }))
  
  return (db as any)[model].createMany({
    data: dataWithTenant,
    ...options,
  })
}

/**
 * Execute an update query with automatic tenant filtering
 */
export async function updateTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T,
  data: any,
  options: any = {}
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].update({
    where: filteredWhere,
    data,
    ...options,
  })
}

/**
 * Execute an updateMany query with automatic tenant filtering
 */
export async function updateManyTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T,
  data: any
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].updateMany({
    where: filteredWhere,
    data,
  })
}

/**
 * Execute a delete query with automatic tenant filtering
 */
export async function deleteTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T,
  options: any = {}
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].delete({
    where: filteredWhere,
    ...options,
  })
}

/**
 * Execute a deleteMany query with automatic tenant filtering
 */
export async function deleteManyTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T = {} as T
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  return (db as any)[model].deleteMany({
    where: filteredWhere,
  })
}

/**
 * Execute an upsert query with automatic tenant filtering and assignment
 */
export async function upsertTenantFiltered<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  where: T,
  create: any,
  update: any,
  options: any = {}
) {
  const db = await getTenantDb(tenantId)
  const filteredWhere = await addTenantFilter(tenantId, where)
  
  // Add tenantId to create data
  const createWithTenant = {
    ...create,
    tenantId,
  }
  
  return (db as any)[model].upsert({
    where: filteredWhere,
    create: createWithTenant,
    update,
    ...options,
  })
}

/**
 * Execute a raw query with tenant context
 * WARNING: Use with caution - ensure manual tenant filtering in raw SQL
 */
export async function executeRawTenantFiltered(
  tenantId: string,
  sql: string,
  values: any[] = []
) {
  const db = await getTenantDb(tenantId)
  
  // Log warning for raw queries
  console.warn('Executing raw SQL query - ensure manual tenant filtering is applied', {
    tenantId,
    sql: sql.substring(0, 100) + (sql.length > 100 ? '...' : ''),
  })
  
  return db.$executeRaw`${sql}`
}

/**
 * Validate that a record belongs to the tenant before operations
 */
export async function validateRecordOwnership<T extends Record<string, any>>(
  tenantId: string,
  model: keyof PrismaClient,
  recordId: string,
  idField: string = 'id'
): Promise<boolean> {
  try {
    const record = await findUniqueTenantFiltered(tenantId, model, {
      where: { [idField]: recordId } as T,
      select: { tenantId: true },
    })
    
    return record && record.tenantId === tenantId
  } catch (error) {
    console.error('Error validating record ownership:', error)
    return false
  }
}

/**
 * Batch operation with tenant filtering
 */
export async function batchOperationTenantFiltered(
  tenantId: string,
  operations: Array<{
    model: keyof PrismaClient
    operation: 'create' | 'update' | 'delete'
    data?: any
    where?: any
  }>
) {
  const db = await getTenantDb(tenantId)
  
  const transactions = operations.map(async (op) => {
    switch (op.operation) {
      case 'create':
        return createTenantFiltered(tenantId, op.model, op.data)
      case 'update':
        return updateTenantFiltered(tenantId, op.model, op.where, op.data)
      case 'delete':
        return deleteTenantFiltered(tenantId, op.model, op.where)
      default:
        throw new Error(`Unsupported operation: ${op.operation}`)
    }
  })
  
  return db.$transaction(transactions)
}

/**
 * Example usage:
 * 
 * // Find patients for a tenant
 * const patients = await findManyTenantFiltered(tenantId, 'patient', {
 *   where: { status: 'active' },
 *   include: { appointments: true },
 *   orderBy: { createdAt: 'desc' },
 * })
 * 
 * // Create a new appointment
 * const appointment = await createTenantFiltered(tenantId, 'appointment', {
 *   patientId: 'patient-id',
 *   doctorId: 'doctor-id',
 *   date: new Date(),
 * })
 * 
 * // Update patient info
 * await updateTenantFiltered(tenantId, 'patient', 
 *   { id: patientId }, 
 *   { phone: newPhone }
 * )
 */
