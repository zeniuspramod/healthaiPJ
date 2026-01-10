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
  Pagination,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useToast,
} from "@healthai/ui"
import { Plus, Package, Loader2, Star, Eye, Trash2 } from 'lucide-react'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useIntegrations } from '@/lib/hooks/use-integrations'
import { IntegrationTemplateFormDialog } from '@/components/super-admin/integration-template-form-dialog'

const IntegrationsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  // Get URL parameters
  const categoryFromUrl = searchParams.get('category') || 'all'
  const pageFromUrl = parseInt(searchParams.get('page') || '1', 10)
  const pageSizeFromUrl = parseInt(searchParams.get('pageSize') || '10', 10)

  // State for filters and pagination
  const [categoryFilter, setCategoryFilter] = useState<string>(categoryFromUrl)
  const [page, setPage] = useState<number>(pageFromUrl)
  const [pageSize, setPageSize] = useState<number>(pageSizeFromUrl)

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null)

  // Delete states
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [templateToDelete, setTemplateToDelete] = useState<any | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const handleCreate = () => {
    setSelectedTemplate(null)
    setIsDialogOpen(true)
  }

  const handleEdit = (template: any) => {
    setSelectedTemplate(template)
    setIsDialogOpen(true)
  }

  const handleDeleteClick = (template: any) => {
    setTemplateToDelete(template)
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!templateToDelete) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/integration-templates/${templateToDelete.id}?reason=Deleted by user`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to delete template')
      }

      toast({
        title: "Template Deleted",
        description: "The integration template has been successfully deleted.",
      })

      // Refresh the list
      mutate()
      setIsDeleteDialogOpen(false)
      setTemplateToDelete(null)
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete template",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      llm: 'bg-purple-100 text-purple-800',
      sms: 'bg-blue-100 text-blue-800',
      email: 'bg-green-100 text-green-800',
      voice: 'bg-indigo-100 text-indigo-800',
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Templates</h1>
          <p className="text-muted-foreground">
            Manage third-party integration templates
          </p>
        </div>
        <Button
          className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          onClick={handleCreate}
        >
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
                <SelectItem value="voice">Voice</SelectItem>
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
                          <div className="flex items-center justify-end gap-2">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-blue-50"
                                    onClick={() => handleEdit(template)}
                                  >
                                    <Eye className="h-4 w-4 text-blue-600" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View Details</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-red-50"
                                    onClick={() => handleDeleteClick(template)}
                                    disabled={isDeleting && templateToDelete?.id === template.id}
                                  >
                                    {isDeleting && templateToDelete?.id === template.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                    ) : (
                                      <Trash2 className="h-4 w-4 text-red-600" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Delete Template</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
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

      {/* Create/Edit Template Dialog */}
      <IntegrationTemplateFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        template={selectedTemplate}
        onSuccess={() => {
          setIsDialogOpen(false)
          mutate()
          setSelectedTemplate(null)
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Integration Template?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{templateToDelete?.name}"?
              This will deprecate the template. Existing assignments will continue to work, but new ones cannot be created.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default function IntegrationsPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      }>
        <IntegrationsContent />
      </Suspense>
    </SuperAdminLayout>
  )
}
