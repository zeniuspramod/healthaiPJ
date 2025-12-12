import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface UseSubscriptionsParams {
    status?: string
    tenantId?: string
}

interface Subscription {
    id: string
    tenantId: string
    planName: string
    status: string
    startDate: string
    endDate: string
    autoRenew: boolean
    billingCycle: string
    createdAt: string
    updatedAt: string
    tenant: {
        id: string
        name: string
        email: string
    }
    licenses: Array<{
        id: string
        licenseTypeId: string
        quantity: number | null
        licenseType: {
            id: string
            key: string
            name: string
            category: string
        }
    }>
}

interface SubscriptionsResponse {
    subscriptions: Subscription[]
}

export function useSubscriptions(params: UseSubscriptionsParams = {}) {
    const queryParams = new URLSearchParams()
    
    if (params.status) queryParams.append('status', params.status)
    if (params.tenantId) queryParams.append('tenantId', params.tenantId)

    const url = `/api/super-admin/subscriptions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

    const { data, error, isLoading, mutate } = useSWR<SubscriptionsResponse>(url, fetcher)

    return {
        subscriptions: data?.subscriptions || [],
        isLoading,
        isError: error,
        mutate,
    }
}

export function useSubscription(subscriptionId: string | null) {
    const url = subscriptionId ? `/api/super-admin/subscriptions/${subscriptionId}` : null

    const { data, error, isLoading, mutate } = useSWR<Subscription>(url, fetcher)

    return {
        subscription: data,
        isLoading,
        isError: error,
        mutate,
    }
}
