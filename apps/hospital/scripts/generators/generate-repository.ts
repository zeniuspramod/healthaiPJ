/**
 * Repository Generator
 * Generates {domain}.repository.ts following template patterns
 * MAX LINES: 250
 * CRITICAL: Always filter by tenantId for tenant isolation
 */

import { GeneratorConfig, FILE_LIMITS, FieldInfo } from './types';
import { writeFile } from './utils';

function getSearchableFields(fields: FieldInfo[]): string[] {
  return fields
    .filter(f => f.type === 'String' && !f.isSensitive && !f.isId)
    .map(f => f.name)
    .slice(0, 3); // Limit to 3 searchable fields
}

export function generateRepository(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, camelName, schemaName, fields } = config;
  const searchableFields = getSearchableFields(fields);

  const searchOrClause = searchableFields.length > 0
    ? searchableFields.map(f => `        { ${f}: { contains: query, mode: 'insensitive' } },`).join('\n')
    : `        { id: { contains: query } },`;

  const content = `/**
 * ${pascalName} Repository
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/services/${config.name}/${config.name}.repository.ts
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from '@healthai/database'
import type { Create${pascalName}Request, Update${pascalName}Request, Query${pascalName}Params } from './${config.name}.contract'

interface PaginatedResult<T> {
  data: T[]
  total: number
}

export class ${pascalName}Repository {
  // CREATE
  static async create(tenantId: string, data: Create${pascalName}Request) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.create({
      data: { tenantId, ...data },
    })
  }

  static async createMany(tenantId: string, items: Create${pascalName}Request[]) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.createMany({
      data: items.map(item => ({ tenantId, ...item })),
      skipDuplicates: true,
    })
  }

  // READ
  static async findById(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.findUnique({
      where: { id, tenantId }, // CRITICAL: Always filter by tenant
    })
  }

  static async findByField(tenantId: string, field: string, value: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.findFirst({
      where: { tenantId, [field]: value },
    })
  }

  static async findMany(tenantId: string, params: Query${pascalName}Params): Promise<PaginatedResult<any>> {
    const { db } = await getHospitalTenantContext(tenantId)
    const { page = 1, pageSize = 20, search, isActive, fromDate, toDate, sortBy = 'createdAt', sortOrder = 'desc' } = params

    const where = this.buildWhereClause(tenantId, params)

    const [data, total] = await Promise.all([
      db.${schemaName}.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.${schemaName}.count({ where }),
    ])

    return { data, total }
  }

  static async search(tenantId: string, query: string, limit: number = 10) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [
${searchOrClause}
        ],
      },
      take: limit,
      select: { id: true, ${searchableFields[0] ? searchableFields[0] + ': true,' : ''} },
    })
  }

  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const count = await db.${schemaName}.count({ where: { id, tenantId } })
    return count > 0
  }

  static async existsByField(tenantId: string, field: string, value: string, excludeId?: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)
    const where: any = { tenantId, [field]: value }
    if (excludeId) where.id = { not: excludeId }
    const count = await db.${schemaName}.count({ where })
    return count > 0
  }

  // UPDATE
  static async update(tenantId: string, id: string, data: Update${pascalName}Request) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.update({
      where: { id, tenantId }, // CRITICAL: Always filter by tenant
      data: { ...data, updatedAt: new Date() },
    })
  }

  static async updateMany(tenantId: string, ids: string[], data: Partial<Update${pascalName}Request>) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.updateMany({
      where: { id: { in: ids }, tenantId },
      data: { ...data, updatedAt: new Date() },
    })
  }

  // DELETE
  static async softDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.update({
      where: { id, tenantId },
      data: { isActive: false, deletedAt: new Date() },
    })
  }

  static async hardDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId)
    return db.${schemaName}.delete({ where: { id, tenantId } })
  }

  // QUERY BUILDER
  private static buildWhereClause(tenantId: string, params: Query${pascalName}Params): any {
    const where: any = { tenantId }
    if (params.isActive !== undefined) where.isActive = params.isActive
    if (params.search) {
      where.OR = [
${searchOrClause}
      ]
    }
    if (params.fromDate || params.toDate) {
      where.createdAt = {}
      if (params.fromDate) where.createdAt.gte = params.fromDate
      if (params.toDate) where.createdAt.lte = params.toDate
    }
    return where
  }
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.repository);
}
