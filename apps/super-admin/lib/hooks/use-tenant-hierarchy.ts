"use client"

import { useState, useEffect, useCallback } from "react"

interface TenantNode {
  id: string
  name: string
  type: string
  childCount: number
  children?: TenantNode[]
}

interface PaginatedHierarchyResponse {
  items: TenantNode[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

interface UseTenantHierarchyParams {
  organizationType?: string
  specialtyId?: string
  page?: number
  pageSize?: number
}

interface UseTenantHierarchyReturn {
  data: TenantNode[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
  isLoading: boolean
  isError: boolean
  error: Error | null
  refetch: () => void
}

export function useTenantHierarchy({
  organizationType = "all",
  specialtyId = "all",
  page = 1,
  pageSize = 25,
}: UseTenantHierarchyParams = {}): UseTenantHierarchyReturn {
  const [data, setData] = useState<TenantNode[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 25,
    total: 0,
    totalPages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setIsError(false)
    setError(null)

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
      })

      if (organizationType && organizationType !== "all") {
        params.append("type", organizationType)
      }

      if (specialtyId && specialtyId !== "all") {
        params.append("specialtyId", specialtyId)
      }

      const response = await fetch(`/api/tenants/hierarchy?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch tenant hierarchy: ${response.statusText}`)
      }

      const result: PaginatedHierarchyResponse = await response.json()
      
      setData(result.items)
      setPagination(result.pagination)
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Unknown error occurred")
      setIsError(true)
      setError(error)
      console.error("Error fetching tenant hierarchy:", error)
    } finally {
      setIsLoading(false)
    }
  }, [organizationType, specialtyId, page, pageSize])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return {
    data,
    pagination,
    isLoading,
    isError,
    error,
    refetch: fetchData,
  }
}