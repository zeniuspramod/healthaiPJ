import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) {
    throw new Error('Failed to fetch')
  }
  return res.json()
})

export interface Specialty {
  id: string
  name: string
  description: string | null
  code: string | null
  isActive: boolean
  _count?: {
    tenants: number
  }
}

export interface SpecialtiesResponse {
  specialties: Specialty[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface UseSpecialtiesParams {
  search?: string
  includeInactive?: boolean
  page?: number
  pageSize?: number
}

export function useSpecialties(params: UseSpecialtiesParams = {}) {
  const queryParams = new URLSearchParams()
  
  if (params.search) queryParams.append('search', params.search)
  if (params.includeInactive) queryParams.append('includeInactive', 'true')
  if (params.page) queryParams.append('page', params.page.toString())
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString())

  const queryString = queryParams.toString()
  const url = `/api/specialties${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, mutate } = useSWR<SpecialtiesResponse | Specialty[]>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  // Handle both paginated and non-paginated responses for backward compatibility
  const isPaginated = data && typeof data === 'object' && 'specialties' in data
  
  if (isPaginated) {
    const paginatedData = data as SpecialtiesResponse
    return {
      specialties: paginatedData.specialties || [],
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
    const specialties = (data as Specialty[]) || []
    return {
      specialties,
      total: specialties.length,
      page: 1,
      pageSize: specialties.length,
      totalPages: 1,
      isLoading,
      isError: !!error,
      error,
      mutate,
    }
  }
}

export function useSpecialty(specialtyId: string | null) {
  const url = specialtyId ? `/api/specialties/${specialtyId}` : null

  const { data, error, isLoading, mutate } = useSWR<Specialty>(url, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 3,
  })

  return {
    specialty: data,
    isLoading,
    isError: !!error,
    error,
    mutate,
  }
}