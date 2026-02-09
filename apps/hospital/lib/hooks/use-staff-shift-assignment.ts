/**
 * Staff Shift Assignment SWR Hooks
 * Location: apps/hospital/lib/hooks/use-staff-shift-assignment.ts
 * Requirements: 4.1, 4.3, 4.7
 */

import useSWR, { type SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type {
  StaffShiftAssignmentResponse,
  StaffShiftAssignmentListResponse,
  ShiftCoverageSummary,
  CreateStaffShiftAssignment,
  BulkStaffShiftAssignment,
  QueryStaffShiftAssignmentParams,
} from '@/services/shift/staff-shift-assignment.contract'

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
  staffMemberId?: string
  shiftId?: string
  departmentId?: string
  isActive?: boolean
  fromDate?: string
  toDate?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

interface CoverageParams {
  departmentId?: string
  date?: Date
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
 * Fetch a single staff shift assignment by ID
 */
export function useStaffShiftAssignment(
  id: string | undefined,
  config?: SWRConfiguration
) {
  return useSWR(
    id ? `/api/v1/staff-shift-assignment/${id}` : null,
    fetcher<StaffShiftAssignmentResponse>,
    {
      revalidateOnFocus: false,
      ...config,
    }
  )
}

/**
 * Fetch paginated list of staff shift assignments
 */
export function useStaffShiftAssignmentList(
  params: QueryParams = {},
  config?: SWRConfiguration
) {
  const queryString = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&')

  const url = `/api/v1/staff-shift-assignment${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<StaffShiftAssignmentListResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Fetch assignments for a specific staff member
 */
export function useStaffMemberAssignments(
  staffMemberId: string | undefined,
  config?: SWRConfiguration
) {
  return useSWR(
    staffMemberId
      ? `/api/v1/staff-shift-assignment?staffMemberId=${staffMemberId}&isActive=true`
      : null,
    fetcher<StaffShiftAssignmentListResponse>,
    {
      revalidateOnFocus: false,
      ...config,
    }
  )
}

/**
 * Fetch shift coverage summary (Requirement 4.7)
 */
export function useShiftCoverage(
  params: CoverageParams = {},
  config?: SWRConfiguration
) {
  const queryParts: string[] = []
  
  if (params.departmentId) {
    queryParts.push(`departmentId=${encodeURIComponent(params.departmentId)}`)
  }
  if (params.date) {
    queryParts.push(`date=${encodeURIComponent(params.date.toISOString())}`)
  }

  const queryString = queryParts.join('&')
  const url = `/api/v1/staff-shift-assignment/coverage${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<ShiftCoverageSummary[]>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Create a single staff shift assignment
 */
export function useCreateStaffShiftAssignment() {
  return useSWRMutation(
    '/api/v1/staff-shift-assignment',
    (url: string, { arg }: { arg: CreateStaffShiftAssignment }) =>
      mutationFetcher<StaffShiftAssignmentResponse, CreateStaffShiftAssignment>(
        url,
        { arg: { method: 'POST', body: arg } }
      )
  )
}

/**
 * Create bulk staff shift assignments (Requirement 4.4)
 */
export function useBulkStaffShiftAssignment() {
  return useSWRMutation(
    '/api/v1/staff-shift-assignment/bulk',
    (url: string, { arg }: { arg: BulkStaffShiftAssignment }) =>
      mutationFetcher<{ successful: number; failed: Array<{ staffMemberId: string; reason: string }> }, BulkStaffShiftAssignment>(
        url,
        { arg: { method: 'POST', body: arg } }
      )
  )
}

/**
 * End a staff shift assignment (Requirement 4.6)
 */
export function useEndStaffShiftAssignment(id: string) {
  return useSWRMutation(
    `/api/v1/staff-shift-assignment/${id}/end`,
    (url: string, { arg }: { arg: { effectiveTo: string } }) =>
      mutationFetcher<StaffShiftAssignmentResponse, { effectiveTo: string }>(
        url,
        { arg: { method: 'POST', body: arg } }
      )
  )
}

/**
 * Delete a staff shift assignment
 */
export function useDeleteStaffShiftAssignment(id: string) {
  return useSWRMutation(`/api/v1/staff-shift-assignment/${id}`, (url: string) =>
    mutationFetcher<void, undefined>(url, { arg: { method: 'DELETE' } })
  )
}
