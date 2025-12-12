import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useAnalytics(days: number = 30) {
    const { data: tenantGrowth, error: growthError, isLoading: growthLoading } = useSWR(
        `/api/super-admin/analytics/tenant-growth?days=${days}`,
        fetcher,
        { refreshInterval: 60000 } // Refresh every minute
    )

    const { data: licenseUtilization, error: licenseError, isLoading: licenseLoading } = useSWR(
        '/api/super-admin/analytics/license-utilization',
        fetcher,
        { refreshInterval: 60000 }
    )

    const { data: moduleAdoption, error: moduleError, isLoading: moduleLoading } = useSWR(
        '/api/super-admin/analytics/module-adoption',
        fetcher,
        { refreshInterval: 60000 }
    )

    const { data: revenue, error: revenueError, isLoading: revenueLoading } = useSWR(
        '/api/super-admin/analytics/revenue',
        fetcher,
        { refreshInterval: 60000 }
    )

    return {
        tenantGrowth,
        licenseUtilization,
        moduleAdoption,
        revenue,
        isLoading: growthLoading || licenseLoading || moduleLoading || revenueLoading,
        isError: growthError || licenseError || moduleError || revenueError,
    }
}
