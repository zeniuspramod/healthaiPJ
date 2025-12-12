import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface SubscriptionPlan {
  id: string
  name: string
  description: string | null
  planType: string
  price: number
  currency: string
  billingCycle: string
  licenseTypes: Array<{
    id: string
    key: string
    name: string
    description: string | null
    category: string
    quantity: number | null
  }>
  createdAt: string
  updatedAt: string
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlan[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface UseSubscriptionPlansParams {
  available?: boolean
  page?: number
  pageSize?: number
}

export function useSubscriptionPlans(params: UseSubscriptionPlansParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.available !== undefined) queryParams.append('available', params.available.toString())
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/subscription-plans${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<SubscriptionPlansResponse>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    plans: data?.plans || [],
    total: data?.total || 0,
    page: data?.page || 1,
    pageSize: data?.pageSize || 20,
    totalPages: data?.totalPages || 0,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}