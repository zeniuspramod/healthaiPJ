'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Pagination,
} from "@/components/ui"
import { Plus, Shield, Loader2, TrendingUp } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLicenses, useLicenseStats } from '@/lib/hooks'
import { CreateLicenseTypeDialog } from '@/components/super-admin/create-license-type-dialog'

export default function LicensesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // Initialize state from URL parameters
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get('page') || '1'))
  const [pageSize, setPageSize] = useState(parseInt(searchParams.get('pageSize') || '20'))
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  
  const { licenses, total, page, totalPages, isLoading, isError, error, mutate } = useLicenses({
    page: currentPage,
    pageSize: pageSize,
  })
  const { stats } = useLicenseStats()

  // Update URL when pagination changes
  useEffect(() => {
    const params = new URLSearchParams()
    
    if (currentPage > 1) params.set('page', currentPage.toString())
    if (pageSize !== 20) params.set('pageSize', pageSize.toString())
    
    const queryString = params.toString()
    const newUrl = queryString ? `?${queryString}` : '/licenses'
    
    router.replace(newUrl, { scroll: false })
  }, [currentPage, pageSize, router])

  // Handle pagination changes
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage)
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1) // Reset to first page when page size changes
  }

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      module: 'bg-blue-100 text-blue-800',
      feature: 'bg-purple-100 text-purple-800',
      capacity: 'bg-green-100 text-green-800',
    }
    return (
      <Badge className={colors[category] || 'bg-gray-100 text-gray-800'}>
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </Badge>
    )
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">License Management</h1>
            <p className="text-muted-foreground">Manage license types and assignments</p>
          </div>
          <Button 
            className="bg-secondary hover:bg-secondary/90"
            onClick={() => setIsCreateDialogOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create License</span>
          </Button>
        </div>

        {/* Stats */}
        {stats.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {stats.slice(0, 3).map((stat) => (
              <Card key={stat.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.name}
                  </CardTitle>
                  <Shield className="h-4 w-4 text-secondary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {stat.totalAssignments}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {stat.activeTenants} active tenants
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Licenses Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">License Types ({total})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : licenses.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>License Key</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Has Quantity</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {licenses.map((license) => (
                        <TableRow key={license.id}>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {license.key}
                            </code>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-[#1E3A5F]">{license.name}</p>
                              {license.description && (
                                <p className="text-sm text-muted-foreground">
                                  {license.description.substring(0, 50)}...
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getCategoryBadge(license.category)}</TableCell>
                          <TableCell>
                            <Badge className={license.hasQuantity ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                              {license.hasQuantity ? 'Yes' : 'No'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={license.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                              {license.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 20, 50, 100]}
                  total={total}
                  itemName="licenses"
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  isLoading={isLoading}
                  isError={isError}
                  error={error}
                  onRetry={() => mutate()}
                />
              </>
            ) : (
              <div className="text-center py-12">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No license types found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Create your first license type to get started
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create License Dialog */}
        <CreateLicenseTypeDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          onSuccess={() => {
            setIsCreateDialogOpen(false)
            mutate() // Refresh the licenses list
          }}
        />
      </div>
    </SuperAdminLayout>
  )
}


