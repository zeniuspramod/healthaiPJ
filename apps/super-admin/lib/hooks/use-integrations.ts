import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface IntegrationTemplate {
  id: string
  name: string
  provider: string
  category: string
  description: string | null
  configSchema: any
  isPopular: boolean
  isDeprecated: boolean
  deprecatedAt: Date | null
  deprecationReason: string | null
  recommendedAlternative: string | null
  endOfLifeDate: Date | null
  documentation: string | null
  createdAt: Date
  updatedAt: Date
  createdBy: string
  assignments: Array<{ id: string }>
}

export interface IntegrationsResponse {
  templates: IntegrationTemplate[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface UseIntegrationsParams {
  category?: string
  isDeprecated?: boolean
  page?: number
  pageSize?: number
}

export function useIntegrations(params: UseIntegrationsParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.category && params.category !== 'all') {
    queryParams.append('category', params.category)
  }
  if (params.isDeprecated !== undefined) {
    queryParams.append('isDeprecated', params.isDeprecated.toString())
  }
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/integrations${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<IntegrationsResponse | IntegrationTemplate[]>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  // Handle both paginated and non-paginated responses for backward compatibility
  const isPaginated = data && typeof data === 'object' && 'templates' in data
  
  if (isPaginated) {
    const paginatedData = data as IntegrationsResponse
    return {
      templates: paginatedData.templates || [],
      total: paginatedData.pagination?.total || 0,
      page: paginatedData.pagination?.page || 1,
      pageSize: paginatedData.pagination?.pageSize || 10,
      totalPages: paginatedData.pagination?.totalPages || 0,
      isLoading,
      isError: !!error,
      error,
      mutate,
    }
  } else {
    // Non-paginated response (backward compatibility)
    const templates = (data as IntegrationTemplate[]) || []
    return {
      templates,
      total: templates.length,
      page: 1,
      pageSize: templates.length,
      totalPages: 1,
      isLoading,
      isError: !!error,
      error,
      mutate,
    }
  }
}

export function useIntegrationTemplate(templateId: string | null) {
  const url = templateId ? `/api/integrations/${templateId}` : null

  const { data, error, isLoading, mutate } = useSWR<IntegrationTemplate>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    template: data,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}