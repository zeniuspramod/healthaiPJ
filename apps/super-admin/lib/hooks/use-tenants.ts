import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface Tenant {
  id: string
  name: string
  type: string
  status: string
  email: string
  phone: string
  street?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  timezone?: string
  maxUsers: number
  currentUserCount: number
  storageQuotaMB: number
  apiRateLimit: number
  trialEndsAt: string | null
  createdAt: string
  updatedAt: string
  deploymentModel?: string
  primaryContactName?: string
  primaryContactEmail?: string
  primaryContactPhone?: string
  primaryContactTitle?: string
  adminContactName?: string
  adminContactEmail?: string
  adminContactPhone?: string
  adminContactTitle?: string
  billingContactName?: string
  billingContactEmail?: string
  billingContactPhone?: string
  billingContactTitle?: string
  parentTenant?: {
    id: string
    name: string
    type: string
  }
  childTenants?: Array<{
    id: string
    name: string
    type: string
  }>
  specialties?: Array<{
    id: string
    specialtyId: string
    specialty: {
      id: string
      name: string
    }
  }>
  subscriptions?: Array<{
    id: string
    planName: string
    status: string
    billingCycle: string
    startDate: string
    endDate: string
  }>
  databaseInstance?: {
    id: string
    status: string
    connectionString: string
  }
  backupSchedule?: {
    id: string
    frequency: string
    retentionDays: number
  }
  metrics?: {
    id: string
    activeUsers: number
    totalUsers: number
    storageUsedMB: number
    apiCallsToday: number
    lastActivityAt: string | null
  }
  integrationAssignments?: Array<{
    id: string
    templateId: string
    isShared: boolean
    usageQuota: number | null
    template: {
      id: string
      name: string
      provider: string
      category: string
    }
    integrations: Array<{
      id: string
      name: string
      status: string
    }>
  }>
}

export interface TenantsResponse {
  tenants: Tenant[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface UseTenantsParams {
  search?: string
  type?: string
  status?: string
  deploymentModel?: string
  page?: number
  pageSize?: number
}

export function useTenants(params: UseTenantsParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.search) queryParams.append('search', params.search)
  if (params.type && params.type !== 'all') queryParams.append('type', params.type)
  if (params.status && params.status !== 'all') queryParams.append('status', params.status)
  if (params.deploymentModel && params.deploymentModel !== 'all') {
    queryParams.append('deploymentModel', params.deploymentModel)
  }
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/tenants${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<TenantsResponse>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    tenants: data?.tenants || [],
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

export function useTenant(tenantId: string | null) {
  const url = tenantId ? `/api/tenants/${tenantId}` : null

  const { data, error, isLoading, mutate } = useSWR<Tenant>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    tenant: data,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}
