/**
 * Role Contract
 * Location: apps/hospital/services/role/role.contract.ts
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.10
 */

import { z } from 'zod'

// ============================================================================
// CONSTANTS
// ============================================================================

export const SYSTEM_ROLE_NAMES = [
  'admin',
  'doctor',
  'nurse',
  'receptionist',
  'billing_staff',
  'lab_technician',
  'pharmacist',
] as const

export const PERMISSION_CATEGORIES = ['clinical', 'administrative', 'financial'] as const

// ============================================================================
// SCHEMAS
// ============================================================================

// Pagination Schema
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

// Create Role Request Schema
export const createRoleRequestSchema = z.object({
  name: z.string().min(2).max(50).regex(/^[a-z_]+$/, 'Name must be lowercase with underscores only'),
  displayName: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
})

// Update Role Request Schema
export const updateRoleRequestSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
})

// Clone Role Request Schema
export const cloneRoleRequestSchema = z.object({
  sourceRoleId: z.string().cuid(),
  name: z.string().min(2).max(50).regex(/^[a-z_]+$/, 'Name must be lowercase with underscores only'),
  displayName: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
})

// Permission Assignment Schema
export const permissionAssignmentSchema = z.object({
  permissionIds: z.array(z.string().cuid()).min(1),
  constraints: z.object({
    departmentIds: z.array(z.string().cuid()).optional(),
  }).optional(),
})

// Query Schema
export const queryRoleSchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  isSystemRole: z.coerce.boolean().optional(),
  sortBy: z.enum(['name', 'displayName', 'createdAt', 'updatedAt']).default('displayName'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
}).merge(paginationSchema)

// Query Permissions Schema
export const queryPermissionsSchema = z.object({
  category: z.enum(PERMISSION_CATEGORIES).optional(),
  resource: z.string().optional(),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
})

// ============================================================================
// RESPONSE TYPES
// ============================================================================

export interface RoleResponse {
  id: string
  tenantId: string
  name: string
  displayName: string
  description: string | null
  isSystemRole: boolean
  isActive: boolean
  userCount: number
  permissionCount: number
  createdAt: Date
  updatedAt: Date
}

export interface RoleDetailResponse extends RoleResponse {
  permissions: PermissionResponse[]
}

export interface PermissionResponse {
  id: string
  resource: string
  action: string
  displayName: string
  description: string | null
  category: string | null
  isActive: boolean
}

export interface PermissionsByCategory {
  clinical: PermissionResponse[]
  administrative: PermissionResponse[]
  financial: PermissionResponse[]
}

export interface UserWithRoleResponse {
  id: string
  firstName: string
  lastName: string
  email: string
  assignedAt: Date
  expiresAt: Date | null
}

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type CreateRoleRequest = z.infer<typeof createRoleRequestSchema>
export type UpdateRoleRequest = z.infer<typeof updateRoleRequestSchema>
export type CloneRoleRequest = z.infer<typeof cloneRoleRequestSchema>
export type PermissionAssignment = z.infer<typeof permissionAssignmentSchema>
export type QueryRoleParams = z.infer<typeof queryRoleSchema>
export type QueryPermissionsParams = z.infer<typeof queryPermissionsSchema>

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateCreateRoleRequest(data: unknown): CreateRoleRequest {
  return createRoleRequestSchema.parse(data)
}

export function validateUpdateRoleRequest(data: unknown): UpdateRoleRequest {
  return updateRoleRequestSchema.parse(data)
}

export function validateCloneRoleRequest(data: unknown): CloneRoleRequest {
  return cloneRoleRequestSchema.parse(data)
}

export function validatePermissionAssignment(data: unknown): PermissionAssignment {
  return permissionAssignmentSchema.parse(data)
}

export function validateQueryRoleParams(data: unknown): QueryRoleParams {
  return queryRoleSchema.parse(data)
}

export function validateQueryPermissionsParams(data: unknown): QueryPermissionsParams {
  return queryPermissionsSchema.parse(data)
}
