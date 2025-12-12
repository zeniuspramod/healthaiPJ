import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface UsTenantsParams {
    search?: string
    type?: string
    status?: string
    databaseStrategy?: string
    page?: number
    pageSize?: number
}

interface Tenant {
    id: string
    name: string
    type: string
    status: string
    email: string
    phone: string
    address: string
    street?: string
    city?: string
    state?: string
    zipCode?: string
    country?: string
    timezone: string
    maxUsers: number
    currentUserCount: number
    storageQuotaMB: number
    apiRateLimit: number
    trialEndsAt: string | null
    createdAt: string
    updatedAt: string
    databaseStrategy?: string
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
}

interface TenantsResponse {
    data: Tenant[]
    total: number
    page: number
    pageSize: number
    totalPages: number
}

export function useTenants(params: UsTenantsParams = {}) {
    const queryParams = new URLSearchParams()
    
    if (params.search) queryParams.append('search', params.search)
    if (params.type) queryParams.append('type', params.type)
    if (params.status) queryParams.append('status', params.status)
    if (params.databaseStrategy) queryParams.append('databaseStrategy', params.databaseStrategy)
    if (params.page) queryParams.append('page', params.page.toString())
    if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

    const url = `/api/super-admin/tenants${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

    const { data, error, isLoading, mutate } = useSWR<TenantsResponse>(url, fetcher)

    return {
        tenants: data,
        isLoading,
        isError: error,
        mutate,
    }
}

export function useTenant(tenantId: string | null) {
    const url = tenantId ? `/api/super-admin/tenants/${tenantId}` : null

    const { data, error, isLoading, mutate } = useSWR<Tenant>(url, fetcher)

    return {
        tenant: data,
        isLoading,
        isError: error,
        mutate,
    }
}
