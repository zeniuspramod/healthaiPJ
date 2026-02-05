/**
 * Hospital Portal - SWR Hook Template
 *
 * PURPOSE: Custom hook for data fetching with SWR
 * Provides type-safe data fetching with caching
 *
 * PRINCIPLES:
 * - Type Safety: Generic types for data
 * - Caching: Automatic with SWR
 * - Error Handling: Structured error responses
 * - Reusability: Composable hooks
 *
 * FILE NAMING: use-{domain}.ts
 * LOCATION: apps/hospital/lib/hooks/use-{domain}.ts
 * MAX LINES: 100
 */

import useSWR, { SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'

// ============================================================================
// SECTION 1: TYPES
// ============================================================================

/**
 * API response wrapper
 */
interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
  }
}

/**
 * Paginated response
 */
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

/**
 * Query parameters
 */
interface QueryParams {
  page?: number
  pageSize?: number
  search?: string
  [key: string]: string | number | boolean | undefined
}

// ============================================================================
// SECTION 2: FETCHER
// ============================================================================

/**
 * Generic fetcher for SWR
 */
async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
  })

  if (!response.ok) {
    const error = new Error('Fetch failed')
    const data = await response.json().catch(() => ({}))
    ;(error as any).status = response.status
    ;(error as any).info = data.error
    throw error
  }

  const result: ApiResponse<T> = await response.json()

  if (!result.success) {
    const error = new Error(result.error?.message || 'Request failed')
    ;(error as any).code = result.error?.code
    throw error
  }

  return result.data as T
}

/**
 * Mutation fetcher for POST/PUT/DELETE
 */
async function mutationFetcher<T, A>(
  url: string,
  { arg }: { arg: { method: string; body?: A } }
): Promise<T> {
  const response = await fetch(url, {
    method: arg.method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: arg.body ? JSON.stringify(arg.body) : undefined,
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error?.message || 'Request failed')
    ;(error as any).status = response.status
    ;(error as any).code = data.error?.code
    throw error
  }

  const result: ApiResponse<T> = await response.json()
  return result.data as T
}

// ============================================================================
// SECTION 3: HOOKS
// ============================================================================

/**
 * Hook for fetching a single [domain]
 *
 * @param id - [Domain] ID
 * @param config - SWR configuration
 */
export function use_Domain_(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(
    id ? `/api/v1/[domain]/${id}` : null,
    fetcher<_Domain_Response>,
    {
      revalidateOnFocus: false,
      ...config,
    }
  )
}

/**
 * Hook for fetching [domain] list
 *
 * @param params - Query parameters
 * @param config - SWR configuration
 */
export function use_Domain_List(
  params: QueryParams = {},
  config?: SWRConfiguration
) {
  // Build query string
  const queryString = Object.entries(params)
    .filter(([_, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&')

  const url = `/api/v1/[domain]${queryString ? `?${queryString}` : ''}`

  return useSWR(url, fetcher<PaginatedResponse<_Domain_Response>>, {
    revalidateOnFocus: false,
    ...config,
  })
}

/**
 * Hook for [domain] mutations (create, update, delete)
 *
 * @param id - [Domain] ID (for update/delete)
 */
export function use_Domain_Mutation(id?: string) {
  const url = id ? `/api/v1/[domain]/${id}` : '/api/v1/[domain]'

  return useSWRMutation(url, mutationFetcher<_Domain_Response, any>)
}

/**
 * Hook for searching [domain]s (autocomplete)
 *
 * @param query - Search query
 * @param enabled - Whether to fetch
 */
export function use_Domain_Search(query: string, enabled: boolean = true) {
  return useSWR(
    enabled && query.length >= 2
      ? `/api/v1/[domain]/search?q=${encodeURIComponent(query)}`
      : null,
    fetcher<Array<{ id: string; label: string }>>,
    {
      revalidateOnFocus: false,
      dedupingInterval: 300,
    }
  )
}

// ============================================================================
// SECTION 4: PLACEHOLDER TYPES (Replace with actual imports)
// ============================================================================

// Replace with actual type from contract
interface _Domain_Response {
  id: string
  name: string
  // Add other fields
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [domain] with actual domain name
[ ] Replace _Domain_ with actual domain in PascalCase
[ ] Import actual types from contract
[ ] Update API URLs
[ ] Add domain-specific hooks if needed
[ ] Keep file under 100 lines
*/
