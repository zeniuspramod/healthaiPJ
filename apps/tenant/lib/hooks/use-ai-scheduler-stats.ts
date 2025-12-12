import useSWR from 'swr'

/**
 * AI Scheduler Statistics Interface
 */
export interface AISchedulerStats {
  autoScheduledToday: number
  conflictsResolvedToday: number
  optimizationRate: number // percentage
  avgBookingTime: number // minutes
}

/**
 * API Response Interface
 */
interface AISchedulerStatsResponse {
  success: boolean
  data: AISchedulerStats
}

/**
 * Fetcher function for SWR
 */
const fetcher = async (url: string): Promise<AISchedulerStatsResponse> => {
  const res = await fetch(url)
  const data = await res.json()
  
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch AI scheduler statistics')
  }
  
  return data
}

/**
 * Hook to fetch AI scheduler statistics
 * 
 * Features:
 * - Automatic refresh every 60 seconds (Requirement 3.2)
 * - Loading state handling (Requirement 3.3)
 * - Error state handling with cached data fallback (Requirement 3.4, 3.5)
 * - Manual refresh via mutate function
 * 
 * @param date - Optional date to fetch statistics for (defaults to today)
 * @param refreshInterval - Refresh interval in milliseconds (defaults to 60000ms = 60s)
 * @returns Object containing stats, loading state, error state, and mutate function
 * 
 * Requirements: 1.1, 3.2, 3.3, 3.4, 3.5
 */
export function useAISchedulerStats(
  date?: Date,
  refreshInterval: number = 60000
) {
  // Build URL with optional date parameter
  const url = date
    ? `/api/ai/scheduler-stats?date=${date.toISOString()}`
    : '/api/ai/scheduler-stats'

  // Use SWR for data fetching with automatic revalidation
  const { data, error, isLoading, mutate } = useSWR<AISchedulerStatsResponse>(
    url,
    fetcher,
    {
      // Requirement 3.2: Refresh statistics every 60 seconds
      refreshInterval,
      
      // Requirement 3.3: Keep previous data while revalidating (prevents flashing)
      keepPreviousData: true,
      
      // Requirement 3.4: Revalidate on focus to ensure fresh data
      revalidateOnFocus: true,
      
      // Revalidate on reconnect
      revalidateOnReconnect: true,
      
      // Dedupe requests within 2 seconds
      dedupingInterval: 2000,
    }
  )

  // Requirement 3.4, 3.5: Return last successfully fetched data on error
  // If no previous data exists and fetch fails, return zero values
  const stats: AISchedulerStats = data?.data || {
    autoScheduledToday: 0,
    conflictsResolvedToday: 0,
    optimizationRate: 0,
    avgBookingTime: 0,
  }

  return {
    stats,
    isLoading,
    isError: error,
    mutate,
  }
}
