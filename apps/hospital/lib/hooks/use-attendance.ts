/**
 * Attendance SWR Hooks
 * Location: apps/hospital/lib/hooks/use-attendance.ts
 * Requirements: 5.6, 5.9, 11.6
 */

import useSWR, { SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type {
  AttendanceResponse,
  AttendanceListResponse,
  AttendanceSummaryResponse,
  QueryAttendanceParams,
  AttendanceSummaryQuery,
  AttendanceExportQuery,
} from '@/services/attendance'

// ============================================================================
// TYPES
// ============================================================================

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

type AttendanceQueryParams = Partial<QueryAttendanceParams>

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
 * Fetch single attendance record by ID
 */
export function useAttendance(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/v1/attendance/${id}` : null,
    fetcher<AttendanceResponse>,
    { revalidateOnFocus: false, ...config }
  )
}

/**
 * Fetch attendance list with filters (Requirement 5.6)
 */
export function useAttendanceList(
  params: AttendanceQueryParams = {},
  config?: SWRConfiguration
) {
  const queryString = buildQueryString(params)
  const url = `/api/v1/attendance${queryString ? `?${queryString}` : ''}`
  return useSWR(url, fetcher<AttendanceListResponse>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Fetch attendance summary by staff/department and date range (Requirement 5.6)
 */
export function useAttendanceSummary(
  params: Partial<AttendanceSummaryQuery> | null,
  config?: SWRConfiguration
) {
  const isValid = params?.fromDate && params?.toDate
  const queryString = isValid ? buildQueryString(params) : ''
  const url = isValid ? `/api/v1/attendance/summary?${queryString}` : null
  
  return useSWR(url, fetcher<AttendanceSummaryResponse[]>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Mutation hook for create/update/delete operations
 */
export function useAttendanceMutation(id?: string) {
  const url = id ? `/api/v1/attendance/${id}` : '/api/v1/attendance'
  return useSWRMutation(url, mutationFetcher<AttendanceResponse, unknown>)
}

/**
 * Check-in mutation
 */
export function useCheckIn() {
  return useSWRMutation(
    '/api/v1/attendance/check-in',
    mutationFetcher<AttendanceResponse, unknown>
  )
}

/**
 * Check-out mutation
 */
export function useCheckOut() {
  return useSWRMutation(
    '/api/v1/attendance/check-out',
    mutationFetcher<AttendanceResponse, unknown>
  )
}

/**
 * Approval mutation
 */
export function useAttendanceApproval() {
  return useSWRMutation(
    '/api/v1/attendance/approve',
    mutationFetcher<AttendanceResponse, unknown>
  )
}

/**
 * Export attendance data (Requirement 5.9)
 */
export async function exportAttendance(params: AttendanceExportQuery): Promise<Blob> {
  const queryString = buildQueryString(params)
  const response = await fetch(`/api/v1/attendance/export?${queryString}`, {
    credentials: 'include',
  })
  
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.error?.message || 'Export failed')
  }
  
  return response.blob()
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
