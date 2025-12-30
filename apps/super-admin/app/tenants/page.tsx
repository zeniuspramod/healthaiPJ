'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import {
  Button,
  Input,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useToast,
  Pagination,
  TableSkeleton,
} from "@healthai/ui"
import { Plus, Search, Loader2, Building2, Users, Calendar, Eye, Trash2, AlertTriangle, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { CreateTenantWizardDialog } from '@/components/super-admin/create-tenant-wizard-dialog'
import { DeleteTenantConfirmationDialog } from '@/components/super-admin/delete-tenant-confirmation-dialog'
import Link from 'next/link'
import { format } from 'date-fns'
import { withSuperAdminPage } from '@/lib/with-super-admin-page'
import { useTenants } from '@/lib/hooks'
import type { Tenant } from '@/lib/hooks/use-tenants'

const TenantsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Initialize state from URL parameters
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [typeFilter, setTypeFilter] = useState<string>(searchParams.get('type') || 'all')
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'all')
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get('page') || '1'))
  const [pageSize, setPageSize] = useState(parseInt(searchParams.get('pageSize') || '20'))

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deletingTenantId, setDeletingTenantId] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [cleanupStatuses, setCleanupStatuses] = useState<Record<string, {
    state: 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck'
    issueCount: number
    priority: 'low' | 'medium' | 'high' | 'critical'
  }>>({})
  const { toast } = useToast()

  const { tenants, total, page, totalPages, isLoading, isError, error, mutate } = useTenants({
    search,
    type: typeFilter,
    status: statusFilter,
    page: currentPage,
    pageSize: pageSize,
  })

  // Load cleanup statuses for current tenants
  useEffect(() => {
    if (tenants && tenants.length > 0) {
      loadCleanupStatuses()
    }
  }, [tenants])

  const loadCleanupStatuses = async () => {
    try {
      const response = await fetch('/api/tenants/cleanup-candidates')
      if (response.ok) {
        const data = await response.json()
        const candidates = data.data || []
        const statusMap: Record<string, any> = {}

        // Create a map of tenant IDs to their cleanup status
        candidates.forEach((candidate: any) => {
          const priority = calculateCleanupPriority(candidate.issues, new Date(candidate.detectedAt))
          statusMap[candidate.tenantId] = {
            state: candidate.state,
            issueCount: candidate.issues.length,
            priority
          }
        })

        // Mark tenants not in candidates as clean
        tenants.forEach(tenant => {
          if (!statusMap[tenant.id]) {
            statusMap[tenant.id] = {
              state: 'clean',
              issueCount: 0,
              priority: 'low'
            }
          }
        })

        setCleanupStatuses(statusMap)
      } else {
        throw new Error('Failed to fetch cleanup candidates')
      }
    } catch (error) {
      console.error('Failed to load cleanup statuses:', error)
      // Set all tenants as clean if we can't load cleanup data
      const fallbackStatuses: Record<string, any> = {}
      tenants.forEach(tenant => {
        fallbackStatuses[tenant.id] = {
          state: 'clean',
          issueCount: 0,
          priority: 'low'
        }
      })
      setCleanupStatuses(fallbackStatuses)
    }
  }

  const calculateCleanupPriority = (issues: any[], detectedAt: Date): 'low' | 'medium' | 'high' | 'critical' => {
    const criticalIssues = issues.filter(i => i.severity === 'critical')
    const errorIssues = issues.filter(i => i.severity === 'error')

    if (criticalIssues.length > 0) return 'critical'
    if (errorIssues.length > 0) return 'high'

    const hoursSinceDetection = (Date.now() - detectedAt.getTime()) / (1000 * 60 * 60)
    if (hoursSinceDetection > 24) return 'high'
    if (hoursSinceDetection > 4) return 'medium'

    return 'low'
  }

  // Update URL when filters or pagination change
  useEffect(() => {
    const params = new URLSearchParams()

    if (search) params.set('search', search)
    if (typeFilter !== 'all') params.set('type', typeFilter)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (currentPage > 1) params.set('page', currentPage.toString())
    if (pageSize !== 20) params.set('pageSize', pageSize.toString())

    const queryString = params.toString()
    const newUrl = queryString ? `?${queryString}` : '/tenants'

    router.replace(newUrl, { scroll: false })
  }, [search, typeFilter, statusFilter, currentPage, pageSize, router])

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage > 1) {
      setCurrentPage(1)
    }
  }, [search, typeFilter, statusFilter])

  // Handle pagination changes
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage)
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1) // Reset to first page when page size changes
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      trial: 'bg-yellow-100 text-yellow-800',
      suspended: 'bg-red-100 text-red-800',
      deactivated: 'bg-gray-100 text-gray-800',
    }
    return (
      <Badge className={variants[status] || variants.active}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      hospital: 'bg-blue-100 text-blue-800',
      clinic: 'bg-purple-100 text-purple-800',
      practice: 'bg-indigo-100 text-indigo-800',
    }
    return (
      <Badge className={colors[type] || 'bg-gray-100 text-gray-800'}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    )
  }

  const getCleanupStatusBadge = (tenantId: string) => {
    const status = cleanupStatuses[tenantId]
    if (!status || status.state === 'clean') {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge className="bg-green-100 text-green-800">
                <CheckCircle className="h-3 w-3 mr-1" />
                Clean
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <p>No cleanup issues detected</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    }

    const variants: Record<string, { className: string; icon: any }> = {
      partial: { className: 'bg-yellow-100 text-yellow-800', icon: Clock },
      orphaned: { className: 'bg-orange-100 text-orange-800', icon: AlertTriangle },
      failed: { className: 'bg-red-100 text-red-800', icon: XCircle },
      stuck: { className: 'bg-purple-100 text-purple-800', icon: AlertCircle },
    }

    const variant = variants[status.state] || variants.failed
    const Icon = variant.icon

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge className={variant.className}>
              <Icon className="h-3 w-3 mr-1" />
              {status.state.charAt(0).toUpperCase() + status.state.slice(1)}
              {status.issueCount > 0 && (
                <span className="ml-1 text-xs">({status.issueCount})</span>
              )}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {status.issueCount} issue(s) detected - Priority: {status.priority}
              <br />
              Click to view cleanup dashboard for details
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  const handleDeleteClick = (tenant: Tenant) => {
    // Prevent opening dialog if already deleting this tenant
    if (isDeleting && deletingTenantId === tenant.id) {
      return
    }

    setSelectedTenant(tenant)
    setShowDeleteDialog(true)
  }

  const performDelete = async (
    tenant: Tenant,
    attempt: number = 1,
    cleanupOptions?: {
      forcePostgreSQLCleanup: boolean
      skipDatabaseValidation: boolean
      cleanupOrphanedResources: boolean
      createBackupBeforeDelete: boolean
    }
  ): Promise<void> => {
    const maxRetries = 3

    try {
      const requestBody = cleanupOptions ? { cleanupOptions } : {}

      const response = await fetch(`/api/tenants/${tenant.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const responseData = await response.json()

      if (!response.ok) {
        // Handle specific error codes from the API
        const errorCode = responseData.error?.code
        const errorMessage = responseData.error?.message || 'Failed to delete tenant'
        const errorDetails = responseData.error?.details

        let userFriendlyMessage = errorMessage

        // Map API error codes to user-friendly messages with detailed guidance
        switch (errorCode) {
          case 'NOT_FOUND':
            userFriendlyMessage = 'Tenant not found. It may have already been deleted by another administrator.'
            break
          case 'HAS_DEPENDENCIES':
            userFriendlyMessage = 'Cannot delete tenant with child tenants. This tenant has sub-organizations that must be removed first.'
            break
          case 'DATABASE_CLEANUP_FAILED':
            userFriendlyMessage = 'Failed to cleanup tenant database. The tenant database could not be safely removed.'
            break
          case 'CONSTRAINT_VIOLATION':
            userFriendlyMessage = 'Cannot delete tenant due to existing dependencies. Active subscriptions, specialties, or integrations are blocking deletion.'
            break
          case 'TIMEOUT_ERROR':
            userFriendlyMessage = 'Delete operation timed out. The server took too long to process the deletion request.'
            break
          case 'TENANT_DELETION_FAILED':
            userFriendlyMessage = 'Failed to complete tenant deletion. Some cleanup operations may have been completed, but the tenant record could not be removed.'
            break
          default:
            userFriendlyMessage = errorMessage
        }

        // Log detailed error information for debugging
        console.error('Delete tenant API error:', {
          code: errorCode,
          message: errorMessage,
          details: errorDetails,
          tenantId: tenant.id,
          tenantName: tenant.name,
          cleanup: responseData.cleanup
        })

        // Add cleanup information if available (for partial failures)
        const cleanupInfo = responseData.cleanup
        if (cleanupInfo?.operations) {
          const completedOperations: string[] = []
          const failedOperations: string[] = []

          Object.entries(cleanupInfo.operations).forEach(([operation, result]: [string, any]) => {
            if (result.success) {
              completedOperations.push(operation.replace(/([A-Z])/g, ' $1').toLowerCase())
            } else if (result.error) {
              failedOperations.push(`${operation.replace(/([A-Z])/g, ' $1').toLowerCase()}: ${result.error}`)
            }
          })

          if (completedOperations.length > 0) {
            userFriendlyMessage += ` Completed operations: ${completedOperations.join(', ')}.`
          }

          if (failedOperations.length > 0) {
            userFriendlyMessage += ` Failed operations: ${failedOperations.join('; ')}.`
          }
        }

        // Show detailed error information if available
        if (errorDetails) {
          userFriendlyMessage += ` Additional details: ${errorDetails}`
        }

        // Create structured error for better handling
        const structuredError = new Error(userFriendlyMessage)
          ; (structuredError as any).code = errorCode
          ; (structuredError as any).details = errorDetails
          ; (structuredError as any).cleanup = cleanupInfo

        throw structuredError
      }

      // Handle successful deletion with detailed feedback
      const cleanupSummary = responseData.cleanup?.summary
      const cleanupDetails = responseData.cleanup?.details

      let successMessage = `${tenant.name} has been successfully deleted.`

      // Add cleanup details to success message
      if (cleanupDetails) {
        const cleanupItems = []
        if (cleanupDetails.databaseCleaned) cleanupItems.push('database')
        if (cleanupDetails.subscriptionsCancelled > 0) cleanupItems.push(`${cleanupDetails.subscriptionsCancelled} subscription(s)`)
        if (cleanupDetails.specialtiesRemoved > 0) cleanupItems.push(`${cleanupDetails.specialtiesRemoved} specialty assignment(s)`)
        if (cleanupDetails.integrationsRemoved > 0) cleanupItems.push(`${cleanupDetails.integrationsRemoved} integration(s)`)
        if (cleanupDetails.usersRemoved > 0) cleanupItems.push(`${cleanupDetails.usersRemoved} user account(s)`)

        if (cleanupItems.length > 0) {
          successMessage += ` Cleaned up: ${cleanupItems.join(', ')}.`
        }
      }

      // Log successful deletion details for debugging
      console.log('Tenant deletion successful:', {
        tenantId: tenant.id,
        tenantName: tenant.name,
        cleanup: responseData.cleanup
      })

      // Show warning if there were cleanup errors
      const toastVariant = cleanupSummary?.hasErrors ? 'default' : 'default'
      if (cleanupSummary?.hasErrors) {
        successMessage += ' Some cleanup operations had warnings - check logs for details.'
      }

      toast({
        title: 'Tenant Deleted Successfully',
        description: successMessage,
        variant: toastVariant,
      })

    } catch (error) {
      console.error('Delete tenant error:', error)

      // Handle network errors and other exceptions
      let errorMessage = 'An unexpected error occurred'

      if (error instanceof Error) {
        errorMessage = error.message
      } else if (typeof error === 'string') {
        errorMessage = error
      }

      // Check for network errors and retry if possible
      const isNetworkError = errorMessage.includes('fetch') || errorMessage.includes('NetworkError') || errorMessage.includes('timeout')

      if (isNetworkError && attempt < maxRetries) {
        console.log(`Retrying delete operation (attempt ${attempt + 1}/${maxRetries})`)
        // Wait before retrying (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000))
        return performDelete(tenant, attempt + 1, cleanupOptions)
      }

      if (isNetworkError) {
        errorMessage = `Network error after ${maxRetries} attempts. Please check your connection and try again.`
      }

      throw new Error(errorMessage)
    }
  }

  const handleDeleteConfirm = async (cleanupOptions?: {
    forcePostgreSQLCleanup: boolean
    skipDatabaseValidation: boolean
    cleanupOrphanedResources: boolean
    createBackupBeforeDelete: boolean
  }) => {
    if (!selectedTenant) return

    setIsDeleting(true)
    setDeletingTenantId(selectedTenant.id)
    setRetryCount(0)

    try {
      await performDelete(selectedTenant, 1, cleanupOptions)

      // Success - close dialog and refresh
      setShowDeleteDialog(false)
      setSelectedTenant(null)
      setDeletingTenantId(null)

      // Refresh the tenant list
      mutate()

    } catch (error) {
      console.error('Delete tenant error:', error)

      let errorMessage = 'An unexpected error occurred'
      let errorCode = 'UNKNOWN_ERROR'
      let cleanupInfo = null

      if (error instanceof Error) {
        errorMessage = error.message
        errorCode = (error as any).code || 'UNKNOWN_ERROR'
        cleanupInfo = (error as any).cleanup
      } else if (typeof error === 'string') {
        errorMessage = error
      }

      // Create detailed failure message similar to success message format
      let detailedErrorMessage = `Failed to delete ${selectedTenant.name}.`

      // Add specific error guidance based on error code
      switch (errorCode) {
        case 'NOT_FOUND':
          detailedErrorMessage += ' The tenant may have already been deleted by another administrator.'
          break
        case 'HAS_DEPENDENCIES':
          detailedErrorMessage += ' This tenant has child organizations that must be removed first.'
          break
        case 'DATABASE_CLEANUP_FAILED':
          detailedErrorMessage += ' Database cleanup failed - please contact support for assistance.'
          break
        case 'CONSTRAINT_VIOLATION':
          detailedErrorMessage += ' Active subscriptions, specialties, or integrations are blocking deletion.'
          break
        case 'TIMEOUT_ERROR':
          detailedErrorMessage += ' The operation timed out - please try again in a few moments.'
          break
        case 'TENANT_DELETION_FAILED':
          detailedErrorMessage += ' Some cleanup operations completed, but the tenant record could not be removed.'
          break
        default:
          // Add guidance based on error message content
          if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
            detailedErrorMessage += ' Please check your internet connection and try again.'
          } else {
            detailedErrorMessage += ' Please try again or contact support if the problem persists.'
          }
      }

      // Add cleanup information if available (similar to success message)
      if (cleanupInfo?.summary) {
        const { successfulOperations, totalOperations } = cleanupInfo.summary
        if (successfulOperations > 0) {
          detailedErrorMessage += ` Partial cleanup completed: ${successfulOperations}/${totalOperations} operations succeeded.`
        }
      }

      // Add technical details for debugging
      if (errorMessage.includes('Additional details:')) {
        const technicalDetails = errorMessage.split('Additional details:')[1]?.trim()
        if (technicalDetails) {
          detailedErrorMessage += ` Technical info: ${technicalDetails}`
        }
      }

      // Determine if retry is appropriate
      const canRetry = ['TIMEOUT_ERROR', 'UNKNOWN_ERROR'].includes(errorCode) ||
        errorMessage.includes('network') ||
        errorMessage.includes('timeout')

      toast({
        title: 'Tenant Deletion Failed',
        description: detailedErrorMessage,
        variant: 'destructive',
        duration: 12000, // Show longer for error messages so users can read all the details
      })

      // For retryable errors, show a follow-up suggestion
      if (canRetry) {
        setTimeout(() => {
          toast({
            title: 'Retry Available',
            description: 'You can try deleting this tenant again by clicking the delete button.',
            variant: 'default',
            duration: 5000,
          })
        }, 2000)
      }
    } finally {
      setIsDeleting(false)
      setDeletingTenantId(null)
      setRetryCount(0)
    }
  }

  const handleDialogClose = (open: boolean) => {
    // Prevent closing dialog during deletion to avoid confusion
    if (!isDeleting) {
      setShowDeleteDialog(open)
      if (!open) {
        setSelectedTenant(null)
        setDeletingTenantId(null)
      }
    }
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Tenant Management</h1>
            <p className="text-muted-foreground">
              Manage healthcare organizations and their configurations
            </p>
          </div>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create Tenant</span>
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tenants..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="hospital">Hospital</SelectItem>
                  <SelectItem value="clinic">Clinic</SelectItem>
                  <SelectItem value="practice">Practice</SelectItem>
                  <SelectItem value="diagnostic_center">Diagnostic Center</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="deactivated">Deactivated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tenants Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Tenants ({total})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <TableSkeleton rows={pageSize} columns={6} />
            ) : isError ? (
              <div className="text-center py-12">
                <p className="text-red-600">Failed to load tenants. Please try again.</p>
              </div>
            ) : tenants.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Organization</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Cleanup Status</TableHead>
                        <TableHead>Users</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tenants.map((tenant: any) => (
                        <TableRow key={tenant.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="bg-secondary/10 p-2 rounded-lg">
                                <Building2 className="h-4 w-4 text-secondary" />
                              </div>
                              <div>
                                <p className="font-medium text-[#1E3A5F]">{tenant.name}</p>
                                <p className="text-sm text-muted-foreground">{tenant.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{getTypeBadge(tenant.type)}</TableCell>
                          <TableCell>{getStatusBadge(tenant.status)}</TableCell>
                          <TableCell>
                            <Link href={`/cleanup?tenant=${tenant.id}`}>
                              {getCleanupStatusBadge(tenant.id)}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                {tenant.currentUserCount || 0} / {tenant.maxUsers}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              {format(new Date(tenant.createdAt), 'MMM d, yyyy')}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link href={`/tenants/${tenant.id}`}>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 hover:bg-blue-50"
                                      >
                                        <Eye className="h-4 w-4 text-blue-600" />
                                      </Button>
                                    </Link>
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
                                      onClick={() => handleDeleteClick(tenant)}
                                      disabled={isDeleting && deletingTenantId === tenant.id}
                                    >
                                      {isDeleting && deletingTenantId === tenant.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                      ) : (
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      )}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{isDeleting && deletingTenantId === tenant.id ? 'Deleting...' : 'Delete Tenant'}</p>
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
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 20, 50, 100]}
                  total={total}
                  itemName="tenants"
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
                <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No tenants found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {search || typeFilter !== 'all' || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Create your first tenant to get started'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CreateTenantWizardDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={(tenantId: string) => {
          mutate()
          setIsCreateDialogOpen(false)
        }}
      />

      <DeleteTenantConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={handleDialogClose}
        tenant={selectedTenant}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </>
  )
}

function TenantsPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      }>
        <TenantsContent />
      </Suspense>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(TenantsPage)
