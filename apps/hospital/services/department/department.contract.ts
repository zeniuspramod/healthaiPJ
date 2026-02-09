/**
 * Department Contract
 * Location: apps/hospital/services/department/department.contract.ts
 * 
 * Defines schemas and types for Department domain.
 * All validations follow India-specific requirements.
 */

import { z } from 'zod'

// =============================================================================
// INDIA-SPECIFIC VALIDATORS
// =============================================================================

/** Indian mobile number: 10 digits starting with 6-9 */
export const indianPhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number')
  .optional()

// =============================================================================
// CREATE SCHEMA
// =============================================================================

export const createDepartmentRequestSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters')
    .trim(),
  code: z
    .string()
    .min(2, 'Code must be at least 2 characters')
    .max(20, 'Code must not exceed 20 characters')
    .toUpperCase()
    .trim(),
  description: z.string().max(500).optional(),
  headOfDepartmentId: z.string().cuid().optional(),
  phone: indianPhoneSchema,
  email: z.string().email('Invalid email address').optional(),
  location: z.string().max(200).optional(),
})

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

export const updateDepartmentRequestSchema = createDepartmentRequestSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  })

// =============================================================================
// QUERY SCHEMA
// =============================================================================

export const queryDepartmentSchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['name', 'code', 'createdAt', 'updatedAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const departmentResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable(),
  headOfDepartmentId: z.string().nullable(),
  headOfDepartmentName: z.string().nullable(), // Populated from relation
  phone: z.string().nullable(),
  email: z.string().nullable(),
  location: z.string().nullable(),
  isActive: z.boolean(),
  staffCount: z.number(), // Calculated field
  createdAt: z.date(),
  updatedAt: z.date(),
})

export const departmentListResponseSchema = z.object({
  data: z.array(departmentResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreateDepartmentRequest = z.infer<typeof createDepartmentRequestSchema>
export type UpdateDepartmentRequest = z.infer<typeof updateDepartmentRequestSchema>
export type QueryDepartmentParams = z.infer<typeof queryDepartmentSchema>
export type DepartmentResponse = z.infer<typeof departmentResponseSchema>
export type DepartmentListResponse = z.infer<typeof departmentListResponseSchema>

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateCreateDepartmentRequest(data: unknown): CreateDepartmentRequest {
  return createDepartmentRequestSchema.parse(data)
}

export function validateUpdateDepartmentRequest(data: unknown): UpdateDepartmentRequest {
  return updateDepartmentRequestSchema.parse(data)
}

export function validateQueryDepartmentParams(data: unknown): QueryDepartmentParams {
  return queryDepartmentSchema.parse(data)
}
