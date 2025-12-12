import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface LicenseType {
  id: string
  key: string
  name: string
  description: string | null
  category: string
  hasQuantity: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface LicenseUsage {
  licenseTypeKey: string
  licenseTypeName: string
  tenantCount: number
  totalQuantity: number | null
  usedQuantity: number | null
}

export interface LicensesResponse {
  licenses: LicenseType[]
  total?: number
  page?: number
  pageSize?: number
  totalPages?: number
}

export interface LicenseStatsResponse {
  stats: Array<{
    id: string
    name: string
    totalAssignments: number
    activeTenants: number
  }>
}

export interface UseLicensesParams {
  category?: string
  isActive?: boolean
  page?: number
  pageSize?: number
}

export function useLicenses(params: UseLicensesParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.category && params.category !== 'all') queryParams.append('category', params.category)
  if (params.isActive !== undefined) queryParams.append('isActive', params.isActive.toString())
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/licenses${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<LicensesResponse>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    licenses: data?.licenses || [],
    total: data?.total || 0,
    page: data?.page || 1,
    pageSize: data?.pageSize || 10,
    totalPages: data?.totalPages || 0,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}

export function useLicenseStats() {
  const { data, error, isLoading, mutate } = useSWR<LicenseStatsResponse>(
    '/api/licenses/stats',
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: true,
      errorRetryCount: 3,
    }
  )

  return {
    stats: data?.stats || [],
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}

export function useLicenseUsage() {
  const { data, error, isLoading, mutate } = useSWR<{ usage: LicenseUsage[] }>(
    '/api/licenses/usage',
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: true,
      errorRetryCount: 3,
    }
  )

  return {
    usage: data?.usage || [],
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}
