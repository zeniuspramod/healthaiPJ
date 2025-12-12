import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface TenantStats {
    total: number
    byStatus: Array<{ status: string; count: number }>
}

interface UserStats {
    total: number
}

interface SubscriptionStats {
    total: number
    byStatus: Array<{ status: string; count: number }>
    expiringSoon: number
}

interface LicenseStats {
    totalAssignments: number
}

interface DashboardOverview {
    tenants: TenantStats
    users: UserStats
    subscriptions: SubscriptionStats
    licenses: LicenseStats
}

interface TenantGrowthData {
    period: { days: number; startDate: Date; endDate: Date }
    data: Array<{
        date: string
        count: number
        active: number
        trial: number
        suspended: number
    }>
    summary: {
        totalNew: number
        active: number
        trial: number
        suspended: number
    }
}

export function useSuperAdminDashboard() {
    const { data: overview, error: overviewError, isLoading: overviewLoading } = useSWR<DashboardOverview>(
        '/api/super-admin/analytics/overview',
        fetcher,
        { refreshInterval: 30000 } // Refresh every 30 seconds
    )

    const { data: tenantGrowth, error: growthError, isLoading: growthLoading } = useSWR<TenantGrowthData>(
        '/api/super-admin/analytics/tenant-growth?days=30',
        fetcher,
        { refreshInterval: 60000 } // Refresh every minute
    )

    return {
        overview,
        tenantGrowth,
        isLoading: overviewLoading || growthLoading,
        isError: overviewError || growthError,
    }
}
