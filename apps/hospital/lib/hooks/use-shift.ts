/**
 * Shift SWR Hooks
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/lib/hooks/use-shift.ts
 */

import useSWR, { SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type { ShiftResponse, ShiftListResponse } from '@/services/shift'

interface ApiResponse<T> { success: boolean; data?: T; error?: { code: string; message: string } }
interface QueryParams { page?: number; pageSize?: number; search?: string; [key: string]: string | number | boolean | undefined }

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: 'include' })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error?.message || 'Fetch failed') as any
    error.status = response.status
    throw error
  }
  const result: ApiResponse<T> = await response.json()
  if (!result.success) throw new Error(result.error?.message || 'Request failed')
  return result.data as T
}

async function mutationFetcher<T, A>(url: string, { arg }: { arg: { method: string; body?: A } }): Promise<T> {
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

export function useShift(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(id ? `/api/v1/shift/${id}` : null, fetcher<ShiftResponse>, { revalidateOnFocus: false, ...config })
}

export function useShiftList(params: QueryParams = {}, config?: SWRConfiguration) {
  const queryString = Object.entries(params).filter(([_, v]) => v !== undefined).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')
  const url = `/api/v1/shift${queryString ? `?${queryString}` : ''}`
  return useSWR(url, fetcher<ShiftListResponse>, { revalidateOnFocus: false, ...config })
}

export function useShiftMutation(id?: string) {
  const url = id ? `/api/v1/shift/${id}` : '/api/v1/shift'
  return useSWRMutation(url, mutationFetcher<ShiftResponse, any>)
}

export function useShiftSearch(query: string, enabled: boolean = true) {
  return useSWR(
    enabled && query.length >= 2 ? `/api/v1/shift/search?q=${encodeURIComponent(query)}` : null,
    fetcher<Array<{ id: string; label: string }>>,
    { revalidateOnFocus: false, dedupingInterval: 300 }
  )
}
