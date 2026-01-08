import useSWR from "swr"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export interface AnalyticsData {
  tenantStats: {
    total: number
    active: number
    trial: number
    suspended: number
  }
  subscriptionStats: {
    total: number
    active: number
    expiringSoon: number
    revenue: number
  }
  licenseStats: {
    total: number
    assigned: number
    available: number
    utilizationRate: number
  }
  integrationStats: {
    total: number
    active: number
    deprecated: number
  }
  revenueData: Array<{
    month: string
    revenue: number
  }>
  tenantGrowthData: Array<{
    month: string
    tenants: number
  }>
}

export function useAnalytics(timeRange: number = 30) {
  const { data, error, isLoading, mutate } = useSWR<AnalyticsData>(
    `/api/analytics/dashboard/overview?timeRange=${timeRange}`,
    fetcher,
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: true,
    }
  )

  return {
    data,
    error,
    isLoading,
    mutate,
  }
}
