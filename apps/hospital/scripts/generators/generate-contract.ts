/**
 * Contract Generator
 * Generates {domain}.contract.ts following template patterns
 * MAX LINES: 200
 */

import { GeneratorConfig, FILE_LIMITS, FieldInfo } from './types';
import { writeFile } from './utils';

const INDIA_VALIDATORS = ['phone', 'aadhaar', 'abha', 'pincode', 'gst', 'pan'];

function getZodType(field: FieldInfo): string {
  const { name, type, isOptional, isSensitive } = field;
  const lowerName = name.toLowerCase();

  // India-specific validators
  if (lowerName.includes('phone')) return isOptional ? 'indianPhoneSchema.optional()' : 'indianPhoneSchema';
  if (lowerName.includes('aadhaar')) return 'aadhaarSchema';
  if (lowerName.includes('abha')) return 'abhaSchema';
  if (lowerName.includes('pincode')) return isOptional ? 'pincodeSchema.optional()' : 'pincodeSchema';
  if (lowerName.includes('gst')) return 'gstSchema';
  if (lowerName.includes('pan')) return 'panSchema';

  // Standard types
  const baseType = (() => {
    switch (type) {
      case 'String': return 'z.string()';
      case 'Int':
      case 'Float':
      case 'Decimal': return 'z.number()';
      case 'Boolean': return 'z.boolean()';
      case 'DateTime': return 'z.coerce.date()';
      case 'Json': return 'z.record(z.unknown())';
      default: return 'z.string()';
    }
  })();

  return isOptional ? `${baseType}.optional()` : baseType;
}

export function generateContract(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, fields } = config;

  const createFields = fields
    .filter(f => !f.isId && !['createdAt', 'updatedAt', 'deletedAt', 'tenantId'].includes(f.name))
    .map(f => `  ${f.name}: ${getZodType(f)},`)
    .join('\n');

  const responseFields = fields
    .map(f => `  ${f.name}: ${getZodType({ ...f, isOptional: false })},`)
    .join('\n');

  const content = `/**
 * ${pascalName} Contract
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/services/${config.name}/${config.name}.contract.ts
 */

import { z } from 'zod'

// India-Specific Validators
export const indianPhoneSchema = z.string().regex(/^[6-9]\\d{9}$/, 'Invalid mobile number')
export const aadhaarSchema = z.string().regex(/^\\d{12}$/, 'Invalid Aadhaar').optional()
export const abhaSchema = z.string().regex(/^\\d{14}$/, 'Invalid ABHA').optional()
export const pincodeSchema = z.string().regex(/^\\d{6}$/, 'Invalid pincode')
export const gstSchema = z.string().regex(/^\\d{2}[A-Z]{5}\\d{4}[A-Z]{1}[A-Z\\d]{1}[Z]{1}[A-Z\\d]{1}$/, 'Invalid GST').optional()
export const panSchema = z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN').optional()

// Pagination Schema
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// Create Request Schema
export const create${pascalName}RequestSchema = z.object({
${createFields}
})

// Update Request Schema
export const update${pascalName}RequestSchema = create${pascalName}RequestSchema.partial()

// Query Schema
export const query${pascalName}Schema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  sortBy: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).merge(paginationSchema)

// Response Schema
export const ${config.camelName}ResponseSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string(),
${responseFields}
  createdAt: z.date(),
  updatedAt: z.date(),
})

// List Response Schema
export const ${config.camelName}ListResponseSchema = z.object({
  data: z.array(${config.camelName}ResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

// Type Exports
export type Create${pascalName}Request = z.infer<typeof create${pascalName}RequestSchema>
export type Update${pascalName}Request = z.infer<typeof update${pascalName}RequestSchema>
export type Query${pascalName}Params = z.infer<typeof query${pascalName}Schema>
export type ${pascalName}Response = z.infer<typeof ${config.camelName}ResponseSchema>
export type ${pascalName}ListResponse = z.infer<typeof ${config.camelName}ListResponseSchema>

// Validation Helpers
export function validateCreate${pascalName}Request(data: unknown): Create${pascalName}Request {
  return create${pascalName}RequestSchema.parse(data)
}

export function validateUpdate${pascalName}Request(data: unknown): Update${pascalName}Request {
  return update${pascalName}RequestSchema.parse(data)
}

export function validateQuery${pascalName}Params(data: unknown): Query${pascalName}Params {
  return query${pascalName}Schema.parse(data)
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.contract);
}
