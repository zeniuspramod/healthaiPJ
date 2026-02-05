/**
 * Role SWR Hooks
 * Location: apps/hospital/lib/hooks/use-role.ts
 * Requirements: 7.1, 7.6, 7.7, 7.10
 */

import useSWR, { type SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type {
  RoleResponse,
  RoleDetailResponse,
  PermissionResponse,
  PermissionsByCategory,
  UserWithRoleResponse,
  CreateRoleRequest,
  UpdateRoleRequest,
  CloneRoleRequest,
  PermissionAssignment,
} from '@/services/role'

// ============================================================================
// TYPES
// ============================================================================

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

interface PaginatedResponse<T> {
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

interface QueryParams {
  page?: number
  pageSize?: number
  search?: string
  isActive?: boolean
  isSystemRole?: boolean
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  [key: string]: string | number | boolean | undefined
}

// ============================================================================
// FETCHERS
// ============================================================================

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: 'include' })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error?.message || 'Fetch failed') as Error & {
      status: number
    }
    error.status = response.status
    throw error
  }

  const result: ApiResponse<T> = await response.json()

  if (!result.success) {
    throw new Error(result.error?.message || 'Request failed')
  }

  return result.data as T
}

async function mutationFetcher<T, A>(
  url: string,
  { arg }: { arg: { method: string; body?: A } }
): Promise<T> {
  const response = await fetch(url, {
    method: arg.method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: arg.body ? JSON.stringify(arg.body) : undefined,
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.error?.message || 'Request failed')
  }

  const result: ApiResponse<T> = await response.json()
  return result.data as T
}

function buildQueryString(params: Record<string, unknown>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&')
}

// ============================================================================
// ROLE HOOKS
// ============================================================================

/**
 * Fetch a single role by ID with permissions
 */
export function useRole(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/v1/role/${id}` : null,
    fetcher<RoleDetailResponse>,
    { revalidateOnFocus: false, ...config }
  )
}

/**
 * Fetch paginated list of roles
 */
export function useRoleList(params: QueryParams = {}, config?: SWRConfiguration) {
  const queryString = buildQueryString(params)
  const url = `/api/v1/role${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<PaginatedResponse<RoleResponse>>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Create a new role
 */
export function useCreateRole() {
  return useSWRMutation(
    '/api/v1/role',
    (url: string, { arg }: { arg: CreateRoleRequest }) =>
      mutationFetcher<RoleResponse, CreateRoleRequest>(url, {
        arg: { method: 'POST', body: arg },
      })
  )
}

/**
 * Clone an existing role
 */
export function useCloneRole() {
  return useSWRMutation(
    '/api/v1/role',
    (url: string, { arg }: { arg: CloneRoleRequest }) =>
      mutationFetcher<RoleResponse, CloneRoleRequest>(url, {
        arg: { method: 'POST', body: arg },
      })
  )
}

/**
 * Update an existing role
 */
export function useUpdateRole(id: string) {
  return useSWRMutation(
    `/api/v1/role/${id}`,
    (url: string, { arg }: { arg: UpdateRoleRequest }) =>
      mutationFetcher<RoleResponse, UpdateRoleRequest>(url, {
        arg: { method: 'PUT', body: arg },
      })
  )
}

/**
 * Delete a role
 */
export function useDeleteRole(id: string) {
  return useSWRMutation(`/api/v1/role/${id}`, (url: string) =>
    mutationFetcher<{ deleted: boolean }, undefined>(url, {
      arg: { method: 'DELETE' },
    })
  )
}

// ============================================================================
// PERMISSION HOOKS
// ============================================================================

/**
 * Fetch all permissions grouped by category
 */
export function usePermissionsByCategory(config?: SWRConfiguration) {
  return useSWR(
    '/api/v1/role/permissions?grouped=true',
    fetcher<PermissionsByCategory>,
    { revalidateOnFocus: false, ...config }
  )
}

/**
 * Fetch all permissions (flat list)
 */
export function usePermissions(
  params: { category?: string; search?: string } = {},
  config?: SWRConfiguration
) {
  const queryString = buildQueryString(params)
  const url = `/api/v1/role/permissions${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<{ permissions: PermissionResponse[] }>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Assign permissions to a role
 */
export function useAssignPermissions(roleId: string) {
  return useSWRMutation(
    `/api/v1/role/${roleId}/permissions`,
    (url: string, { arg }: { arg: PermissionAssignment }) =>
      mutationFetcher<RoleDetailResponse, PermissionAssignment>(url, {
        arg: { method: 'PUT', body: arg },
      })
  )
}

// ============================================================================
// USER HOOKS
// ============================================================================

/**
 * Fetch users assigned to a role
 */
export function useRoleUsers(roleId: string | undefined, config?: SWRConfiguration) {
  return useSWR(
    roleId ? `/api/v1/role/${roleId}/users` : null,
    fetcher<{ users: UserWithRoleResponse[] }>,
    { revalidateOnFocus: false, ...config }
  )
}
