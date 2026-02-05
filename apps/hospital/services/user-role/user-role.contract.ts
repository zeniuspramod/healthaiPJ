/**
 * UserRole Contract
 * Location: apps/hospital/services/user-role/user-role.contract.ts
 * Requirements: 1.1, 1.2, 1.3
 *
 * Defines the data contract for UserRole operations including:
 * - Role assignment to users
 * - Role revocation from users
 * - UserRole response shapes
 */

import { z } from "zod";

// ============================================================================
// CONSTANTS
// ============================================================================

export const USER_ROLE_SORT_FIELDS = [
  "assignedAt",
  "expiresAt",
  "roleName",
] as const;

// ============================================================================
// SCHEMAS
// ============================================================================

/**
 * Pagination Schema
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * Assign UserRole Request Schema
 * Used when assigning a role to a user
 */
export const assignUserRoleRequestSchema = z.object({
  userId: z.string().cuid("Invalid user ID format"),
  roleId: z.string().cuid("Invalid role ID format"),
  expiresAt: z.coerce.date().optional(),
});

/**
 * Revoke UserRole Request Schema
 * Used when revoking a role from a user
 */
export const revokeUserRoleRequestSchema = z.object({
  reason: z
    .string()
    .min(1, "Reason is required")
    .max(500, "Reason must be 500 characters or less"),
});

/**
 * Query UserRole Schema
 * Parameters for listing user roles
 */
export const queryUserRoleSchema = z
  .object({
    userId: z.string().cuid().optional(),
    roleId: z.string().cuid().optional(),
    isActive: z.coerce.boolean().optional(),
    includeExpired: z.coerce.boolean().default(false),
    sortBy: z.enum(USER_ROLE_SORT_FIELDS).default("assignedAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .merge(paginationSchema);

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

/**
 * UserRole Response Schema
 * Shape of a single UserRole returned from API
 */
export const userRoleResponseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  roleId: z.string(),
  roleName: z.string(),
  roleDisplayName: z.string(),
  assignedBy: z.string().nullable(),
  assignedAt: z.date(),
  expiresAt: z.date().nullable(),
  isActive: z.boolean(),
});

/**
 * UserRole List Response Schema
 * Paginated list of UserRoles
 */
export const userRoleListResponseSchema = z.object({
  data: z.array(userRoleResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// ============================================================================
// RESPONSE INTERFACES
// ============================================================================

export interface UserRoleResponse {
  id: string;
  userId: string;
  roleId: string;
  roleName: string;
  roleDisplayName: string;
  assignedBy: string | null;
  assignedAt: Date;
  expiresAt: Date | null;
  isActive: boolean;
}

export interface UserRoleListResponse {
  data: UserRoleResponse[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

// ============================================================================
// TYPE EXPORTS (Derived from Schemas)
// ============================================================================

export type AssignUserRoleRequest = z.infer<typeof assignUserRoleRequestSchema>;
export type RevokeUserRoleRequest = z.infer<typeof revokeUserRoleRequestSchema>;
export type QueryUserRoleParams = z.infer<typeof queryUserRoleSchema>;

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate assign user role request
 * @throws ZodError if validation fails
 */
export function validateAssignUserRoleRequest(
  data: unknown,
): AssignUserRoleRequest {
  return assignUserRoleRequestSchema.parse(data);
}

/**
 * Validate revoke user role request
 * @throws ZodError if validation fails
 */
export function validateRevokeUserRoleRequest(
  data: unknown,
): RevokeUserRoleRequest {
  return revokeUserRoleRequestSchema.parse(data);
}

/**
 * Validate query user role parameters
 * @throws ZodError if validation fails
 */
export function validateQueryUserRoleParams(
  data: unknown,
): QueryUserRoleParams {
  return queryUserRoleSchema.parse(data);
}

/**
 * Safe validation for assign request (returns result object instead of throwing)
 */
export function safeValidateAssignUserRoleRequest(data: unknown) {
  return assignUserRoleRequestSchema.safeParse(data);
}

/**
 * Safe validation for revoke request (returns result object instead of throwing)
 */
export function safeValidateRevokeUserRoleRequest(data: unknown) {
  return revokeUserRoleRequestSchema.safeParse(data);
}
