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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Pagination } from "@/components/ui/pagination"
import { Plus, Package, Loader2, Star } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useIntegrations } from '@/lib/hooks/use-integrations'

export default function IntegrationsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // Get URL parameters
  const categoryFromUrl = searchParams.get('category') || 'all'
  const pageFromUrl = parseInt(searchParams.get('page') || '1', 10)
  const pageSizeFromUrl = parseInt(searchParams.get('pageSize') || '10', 10)

  // State for filters and pagination
  const [categoryFilter, setCategoryFilter] = useState<string>(categoryFromUrl)
  const [page, setPage] = useState<number>(pageFromUrl)
  const [pageSize, setPageSize] = useState<number>(pageSizeFromUrl)

  // Use the hook to fetch data
  const {
    templates,
    total,
    totalPages,
    isLoading,
    isError,
    error,
    mutate
  } = useIntegrations({
    category: categoryFilter,
    page,
    pageSize,
  })

  // Update URL when filters or pagination change
  const updateUrl = (newCategory: string, newPage: number, newPageSize: number) => {
    const params = new URLSearchParams()
    if (newCategory !== 'all') params.set('category', newCategory)
    if (newPage !== 1) params.set('page', newPage.toString())
    if (newPageSize !== 10) params.set('pageSize', newPageSize.toString())
    
    const queryString = params.toString()
    const newUrl = queryString ? `?${queryString}` : ''
    router.push(`/integrations${newUrl}`, { scroll: false })
  }

  // Handle category filter change
  const handleCategoryChange = (newCategory: string) => {
    setCategoryFilter(newCategory)
    setPage(1) // Reset to first page when filter changes
    updateUrl(newCategory, 1, pageSize)
  }

  // Handle page change
  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    updateUrl(categoryFilter, newPage, pageSize)
  }

  // Handle page size change
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setPage(1) // Reset to first page when page size changes
    updateUrl(categoryFilter, 1, newPageSize)
  }

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      llm: 'bg-purple-100 text-purple-800',
      sms: 'bg-blue-100 text-blue-800',
      email: 'bg-green-100 text-green-800',
      video: 'bg-red-100 text-red-800',
      payment: 'bg-yellow-100 text-yellow-800',
    }
    return (
      <Badge className={colors[category] || 'bg-gray-100 text-gray-800'}>
        {category.toUpperCase()}
      </Badge>
    )
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Templates</h1>
            <p className="text-muted-foreground">
              Manage third-party integration templates
            </p>
          </div>
          <Button className="bg-secondary hover:bg-secondary/90">
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create Template</span>
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="w-64">
              <Select value={categoryFilter} onValueChange={handleCategoryChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="llm">LLM</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="payment">Payment</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Templates Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Templates ({total})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : isError ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Failed to load integration templates</p>
                <Button 
                  variant="outline" 
                  onClick={() => mutate()} 
                  className="mt-2"
                >
                  Try Again
                </Button>
              </div>
            ) : templates.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Integration</TableHead>
                        <TableHead>Provider</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Assignments</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {templates.map((template) => (
                        <TableRow key={template.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="bg-secondary/10 p-2 rounded-lg">
                                <Package className="h-4 w-4 text-secondary" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-[#1E3A5F]">{template.name}</p>
                                  {template.isPopular && (
                                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {template.description?.substring(0, 50)}...
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {template.provider}
                            </code>
                          </TableCell>
                          <TableCell>{getCategoryBadge(template.category)}</TableCell>
                          <TableCell>
                            <Badge
                              className={
                                template.isDeprecated
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-green-100 text-green-800'
                              }
                            >
                              {template.isDeprecated ? 'Deprecated' : 'Active'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {template.assignments?.length || 0} tenants
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm">
                              Manage
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {/* Pagination */}
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 25, 50, 100]}
                  total={total}
                  itemName="templates"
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
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No integration templates found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {categoryFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Create your first template to get started'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

