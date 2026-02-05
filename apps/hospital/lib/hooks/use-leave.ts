/**
 * Leave SWR Hooks
 * Location: apps/hospital/lib/hooks/use-leave.ts
 * Requirements: 6.1, 6.4, 6.6, 6.9, 6.10, 11.6
 */

import useSWR, { SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type {
  LeaveResponse,
  LeaveListResponse,
  LeaveBalanceResponse,
  LeaveCalendarResponse,
  QueryLeaveParams,
  LeaveBalanceQuery,
  LeaveCalendarQuery,
} from '@/services/leave'

// ============================================================================
// TYPES
// ============================================================================

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

type LeaveQueryParams = Partial<QueryLeaveParams>

// ============================================================================
// FETCHERS
// ============================================================================

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: 'include' })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error?.message || 'Fetch failed') as Error & { status: number }
    error.status = response.status
    throw error
  }
  const result: ApiResponse<T> = await response.json()
  if (!result.success) throw new Error(result.error?.message || 'Request failed')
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

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch single leave request by ID
 */
export function useLeave(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/v1/leave/${id}` : null,
    fetcher<LeaveResponse>,
    { revalidateOnFocus: false, ...config }
  )
}

/**
 * Fetch leave list with filters
 */
export function useLeaveList(
  params: LeaveQueryParams = {},
  config?: SWRConfiguration
) {
  const queryString = buildQueryString(params)
  const url = `/api/v1/leave${queryString ? `?${queryString}` : ''}`
  return useSWR(url, fetcher<LeaveListResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Fetch leave balance for a staff member (Requirement 6.6)
 */
export function useLeaveBalance(
  staffMemberId: string | undefined,
  year?: number,
  config?: SWRConfiguration
) {
  const queryString = year ? `?year=${year}` : ''
  const url = staffMemberId ? `/api/v1/leave/balance/${staffMemberId}${queryString}` : null
  
  return useSWR(url, fetcher<LeaveBalanceResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Fetch leave calendar for a month (Requirement 6.10)
 */
export function useLeaveCalendar(
  params: Partial<LeaveCalendarQuery> | null,
  config?: SWRConfiguration
) {
  const isValid = params?.month && params?.year
  const queryString = isValid ? buildQueryString(params) : ''
  const url = isValid ? `/api/v1/leave/calendar?${queryString}` : null
  
  return useSWR(url, fetcher<LeaveCalendarResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Mutation hook for apply leave (Requirement 6.1)
 */
export function useApplyLeave() {
  return useSWRMutation(
    '/api/v1/leave',
    mutationFetcher<LeaveResponse, unknown>
  )
}

/**
 * Mutation hook for update leave
 */
export function useUpdateLeave(id: string) {
  return useSWRMutation(
    `/api/v1/leave/${id}`,
    mutationFetcher<LeaveResponse, unknown>
  )
}

/**
 * Mutation hook for approve/reject leave (Requirement 6.4)
 */
export function useApproveLeave(id: string) {
  return useSWRMutation(
    `/api/v1/leave/${id}/approve`,
    mutationFetcher<LeaveResponse, unknown>
  )
}

/**
 * Mutation hook for cancel leave (Requirement 6.9)
 */
export function useCancelLeave(id: string) {
  return useSWRMutation(
    `/api/v1/leave/${id}/cancel`,
    mutationFetcher<LeaveResponse, unknown>
  )
}

/**
 * Mutation hook for delete leave
 */
export function useDeleteLeave(id: string) {
  return useSWRMutation(
    `/api/v1/leave/${id}`,
    mutationFetcher<{ deleted: boolean }, unknown>
  )
}

// ============================================================================
// HELPERS
// ============================================================================

function buildQueryString(params: Record<string, unknown>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => {
      if (v instanceof Date) {
        return `${k}=${encodeURIComponent(v.toISOString())}`
      }
      return `${k}=${encodeURIComponent(String(v))}`
    })
    .join('&')
}
