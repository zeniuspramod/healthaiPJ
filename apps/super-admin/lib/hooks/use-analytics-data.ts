import { useState, useEffect } from 'react'

interface UseAnalyticsDataOptions {
    enabled?: boolean
}

export function useAnalyticsData<T>(
    endpoint: string,
    options: UseAnalyticsDataOptions = {}
) {
    const { enabled = true } = options
    const [data, setData] = useState<T | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [isRefreshing, setIsRefreshing] = useState(false)

    const fetchData = async (isManualRefresh = false) => {
        try {
            if (isManualRefresh) {
                setIsRefreshing(true)
            } else {
                setLoading(true)
            }

            const response = await fetch(endpoint)

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const result = await response.json()
            setData(result)
            setError(null)
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
            setIsRefreshing(false)
        }
    }

    useEffect(() => {
        if (!enabled) return
        fetchData()
    }, [endpoint, enabled])

    return {
        data,
        loading,
        error,
        isRefreshing,
        refetch: () => fetchData(true),
    }
}
