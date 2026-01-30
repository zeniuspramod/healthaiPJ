import useSWR from 'swr'

interface DashboardStats {
    totalPatients: number
    todayAppointments: number
    completedToday: number
    activeTriageQueue: number
    avgWaitTime: number
    // Doctor-specific stats
    myPatients?: number
    pendingConsultations?: number
    avgConsultationTime?: number
    // Hospital operations stats
    bedOccupancy?: string
    availableBeds?: number
    bedOccupancyPercent?: number
    outpatientToday?: number
    outpatientChange?: number
    inpatientCount?: number
    admissionsToday?: number
    revenueToday?: number
    revenueChange?: number
}

interface DashboardAlerts {
    noShows: number
    pendingConfirmations: number
}

interface RecentActivity {
    patient: string
    action: string
    time: string
    type: string
}

interface License {
    key: string
    name: string
    category: string
    hasQuantity: boolean
    quantity?: number
}

interface UserSeats {
    used: number
    total: number
}

interface Subscription {
    planName: string
    status: string
    endDate: string
    daysRemaining: number
}

interface LicensingInfo {
    activeLicenses: License[]
    userSeats: UserSeats
    subscription: Subscription | null
}

interface DashboardData {
    stats: DashboardStats
    alerts: DashboardAlerts
    recentActivity: RecentActivity[]
    licensing: LicensingInfo
}

interface DashboardResponse {
    success: boolean
    data: DashboardData
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

/**
 * Hook to fetch dashboard statistics
 */
export function useDashboardStats() {
    const { data, error, isLoading, mutate } = useSWR<DashboardResponse>(
        '/api/dashboard/stats',
        fetcher,
        {
            refreshInterval: 30000, // Refresh every 30 seconds
            revalidateOnFocus: true,
        }
    )

    return {
        stats: data?.data?.stats,
        alerts: data?.data?.alerts,
        recentActivity: data?.data?.recentActivity || [],
        licensing: data?.data?.licensing,
        isLoading,
        isError: error,
        mutate,
    }
}
