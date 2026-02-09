/**
 * Department SWR Hooks
 * Location: apps/hospital/lib/hooks/use-department.ts
 */

import useSWR, { type SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type {
  DepartmentResponse,
  DepartmentListResponse,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
} from '@/services/department'

// =============================================================================
// TYPES
// =============================================================================

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

interface QueryParams {
  page?: number
  pageSize?: number
  search?: string
  isActive?: boolean
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// =============================================================================
// FETCHERS
// =============================================================================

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

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetch a single department by ID
 */
export function useDepartment(
  id: string | undefined,
  config?: SWRConfiguration
) {
  return useSWR(
    id ? `/api/v1/department/${id}` : null,
    fetcher<DepartmentResponse>,
    {
      revalidateOnFocus: false,
      ...config,
    }
  )
}

/**
 * Fetch paginated list of departments
 */
export function useDepartmentList(
  params: QueryParams = {},
  config?: SWRConfiguration
) {
  const queryString = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&')

  const url = `/api/v1/department${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<DepartmentListResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Create a new department
 */
export function useCreateDepartment() {
  return useSWRMutation(
    '/api/v1/department',
    (url: string, { arg }: { arg: CreateDepartmentRequest }) =>
      mutationFetcher<DepartmentResponse, CreateDepartmentRequest>(url, {
        arg: { method: 'POST', body: arg },
      })
  )
}

/**
 * Update an existing department
 */
export function useUpdateDepartment(id: string) {
  return useSWRMutation(
    `/api/v1/department/${id}`,
    (url: string, { arg }: { arg: UpdateDepartmentRequest }) =>
      mutationFetcher<DepartmentResponse, UpdateDepartmentRequest>(url, {
        arg: { method: 'PUT', body: arg },
      })
  )
}

/**
 * Delete a department
 */
export function useDeleteDepartment(id: string) {
  return useSWRMutation(`/api/v1/department/${id}`, (url: string) =>
    mutationFetcher<void, undefined>(url, { arg: { method: 'DELETE' } })
  )
}

/**
 * Search departments (for autocomplete)
 */
export function useDepartmentSearch(query: string, enabled = true) {
  return useSWR(
    enabled && query.length >= 2
      ? `/api/v1/department?search=${encodeURIComponent(query)}&pageSize=10&isActive=true`
      : null,
    fetcher<DepartmentListResponse>,
    {
      revalidateOnFocus: false,
      dedupingInterval: 300,
    }
  )
}
