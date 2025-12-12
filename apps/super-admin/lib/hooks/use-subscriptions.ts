import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface Subscription {
  id: string
  tenantId: string
  planName: string
  planType: string
  price: number
  currency: string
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

export interface SubscriptionsResponse {
  subscriptions: Subscription[]
  total?: number
  page?: number
  pageSize?: number
  totalPages?: number
}

export interface UseSubscriptionsParams {
  status?: string
  tenantId?: string
  page?: number
  pageSize?: number
}

export function useSubscriptions(params: UseSubscriptionsParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.status && params.status !== 'all') queryParams.append('status', params.status)
  if (params.tenantId) queryParams.append('tenantId', params.tenantId)
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/subscriptions${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<SubscriptionsResponse>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    subscriptions: data?.subscriptions || [],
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

export function useSubscription(subscriptionId: string | null) {
  const url = subscriptionId ? `/api/subscriptions/${subscriptionId}` : null

  const { data, error, isLoading, mutate } = useSWR<Subscription>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    subscription: data,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}
