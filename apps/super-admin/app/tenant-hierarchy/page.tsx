"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Card, CardContent, CardHeader, CardTitle, Pagination } from "@healthai/ui"
import { useTenantHierarchy } from "@/lib/hooks/use-tenant-hierarchy"
import { useRouter, useSearchParams } from "next/navigation"
import { useState, useEffect, Suspense } from "react"
import { Loader2 } from "lucide-react"
import { TenantHierarchyFilters } from "@/components/super-admin/tenant-hierarchy-filters"
import { TenantHierarchyTree } from "@/components/super-admin/tenant-hierarchy-tree"
import { TenantHierarchyDetailPanel } from "@/components/super-admin/tenant-hierarchy-detail-panel"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

interface Specialty {
  id: string
  name: string
}

interface TenantSpecialty {
  id: string
  specialty: {
    id: string
    name: string
    description?: string
  }
}

interface IntegrationAssignment {
  id: string
  template: {
    name: string
    provider: string
    category: string
  }
  isShared: boolean
}

interface TenantDetails {
  id: string
  name: string
  type: string
  email: string
  phone: string
  street?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  deploymentModel: string
  parentTenant?: {
    id: string
    name: string
  }
  specialties: TenantSpecialty[]
  integrationAssignments: IntegrationAssignment[]
}

const TenantHierarchyContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [selectedTenantId, setSelectedTenantId] = useState<string>()
  const [selectedTenantDetails, setSelectedTenantDetails] = useState<TenantDetails | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)

  // Get URL parameters
  const organizationType = searchParams.get("type") || "all"
  const specialtyId = searchParams.get("specialtyId") || "all"
  const page = parseInt(searchParams.get("page") || "1", 10)
  const pageSize = parseInt(searchParams.get("pageSize") || "25", 10)

  // Use the tenant hierarchy hook
  const {
    data: hierarchyData,
    pagination,
    isLoading,
    isError,
    error,
    refetch,
  } = useTenantHierarchy({
    organizationType,
    specialtyId,
    page,
    pageSize,
  })

  useEffect(() => {
    loadSpecialties()
  }, [])

  useEffect(() => {
    if (selectedTenantId) {
      loadTenantDetails(selectedTenantId)
    }
  }, [selectedTenantId])

  const loadSpecialties = async () => {
    try {
      const specialtiesRes = await fetch("/api/specialties")
      if (specialtiesRes.ok) {
        const specialtiesData = await specialtiesRes.json()
        setSpecialties(specialtiesData.filter((s: any) => s.isActive))
      }
    } catch (error) {
      console.error("Failed to load specialties:", error)
    }
  }

  const loadTenantDetails = async (tenantId: string) => {
    setIsLoadingDetails(true)
    try {
      const response = await fetch(`/api/tenants/${tenantId}`)
      if (response.ok) {
        const data = await response.json()
        setSelectedTenantDetails(data)
      }
    } catch (error) {
      console.error("Failed to load tenant details:", error)
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const updateUrlParams = (updates: Record<string, string | number>) => {
    const params = new URLSearchParams(searchParams.toString())

    Object.entries(updates).forEach(([key, value]) => {
      if (value === "all" || value === "" || value === 1) {
        params.delete(key)
      } else {
        params.set(key, value.toString())
      }
    })

    const newUrl = params.toString() ? `?${params.toString()}` : ""
    router.push(`/tenant-hierarchy${newUrl}`)
  }

  const handleOrganizationTypeChange = (type: string) => {
    updateUrlParams({ type, page: 1 }) // Reset to page 1 when filter changes
  }

  const handleSpecialtyChange = (specialty: string) => {
    updateUrlParams({ specialtyId: specialty, page: 1 }) // Reset to page 1 when filter changes
  }

  const handleClearFilters = () => {
    updateUrlParams({ type: "all", specialtyId: "all", page: 1 })
  }

  const handlePageChange = (newPage: number) => {
    updateUrlParams({ page: newPage })
  }

  const handlePageSizeChange = (newPageSize: number) => {
    updateUrlParams({ pageSize: newPageSize, page: 1 }) // Reset to page 1 when page size changes
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[#1E3A5F]">Tenant Hierarchy</h1>
        <p className="text-muted-foreground">
          View and manage organizational relationships between tenants
        </p>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar - Filters */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <TenantHierarchyFilters
                organizationType={organizationType}
                onOrganizationTypeChange={handleOrganizationTypeChange}
                specialtyId={specialtyId}
                onSpecialtyChange={handleSpecialtyChange}
                specialties={specialties}
                onClearFilters={handleClearFilters}
              />
            </CardContent>
          </Card>
        </div>

        {/* Center - Hierarchy Tree */}
        <div className="lg:col-span-4">
          <Card className="h-[calc(100vh-16rem)] flex flex-col">
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Organization Tree</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-secondary" />
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-red-600 mb-4">
                    {error?.message || "Failed to load tenant hierarchy"}
                  </p>
                  <button
                    onClick={refetch}
                    className="px-4 py-2 bg-secondary text-white rounded hover:bg-secondary/90"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <TenantHierarchyTree
                  nodes={hierarchyData}
                  selectedTenantId={selectedTenantId}
                  onSelectTenant={setSelectedTenantId}
                />
              )}
            </CardContent>

            {/* Pagination Controls */}
            {!isLoading && !isError && pagination.totalPages > 1 && (
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                pageSize={pagination.pageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                total={pagination.total}
                itemName="root organizations"
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                isLoading={isLoading}
                isError={isError}
                error={error}
                onRetry={() => refetch()}
              />
            )}
          </Card>
        </div>

        {/* Right - Detail Panel */}
        <div className="lg:col-span-5">
          <div className="h-[calc(100vh-16rem)]">
            <TenantHierarchyDetailPanel
              tenant={selectedTenantDetails}
              isLoading={isLoadingDetails}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function TenantHierarchyPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      }>
        <TenantHierarchyContent />
      </Suspense>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(TenantHierarchyPage)

