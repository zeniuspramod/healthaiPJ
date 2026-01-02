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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  useToast,
  Pagination,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  formatCurrency
} from "@healthai/ui"
import { Plus, CreditCard, Loader2, MoreVertical, Pencil, Trash2, Eye } from 'lucide-react'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSubscriptionPlans } from '@/lib/hooks'
import { CreateSubscriptionDialog } from '@/components/super-admin/create-subscription-dialog'
import { EditSubscriptionPlanDialog } from '@/components/super-admin/edit-subscription-plan-dialog'

const SubscriptionsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  // Initialize state from URL parameters
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get('page') || '1'))
  const [pageSize, setPageSize] = useState(parseInt(searchParams.get('pageSize') || '20'))

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null)
  const [planToDelete, setPlanToDelete] = useState<any | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const { plans, total, page, totalPages, isLoading, isError, error, mutate } = useSubscriptionPlans({
    page: currentPage,
    pageSize: pageSize,
  })

  // Update URL when pagination changes
  useEffect(() => {
    const params = new URLSearchParams()

    if (currentPage > 1) params.set('page', currentPage.toString())
    if (pageSize !== 20) params.set('pageSize', pageSize.toString())

    const queryString = params.toString()
    const newUrl = queryString ? `?${queryString}` : '/subscriptions'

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

  const handleEditPlan = (plan: any) => {
    setSelectedPlan(plan)
    setIsEditDialogOpen(true)
  }

  const handleDeleteClick = (plan: any) => {
    setPlanToDelete(plan)
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!planToDelete) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/subscription-plans/${planToDelete.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to delete subscription plan')
      }

      toast({
        title: "Plan deleted",
        description: "The subscription plan has been successfully deleted.",
      })

      // Refresh the plans list
      mutate()
      setIsDeleteDialogOpen(false)
      setPlanToDelete(null)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete subscription plan",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const getPlanBadge = (planType: string) => {
    const colors: Record<string, string> = {
      free: 'bg-gray-100 text-gray-800',
      basic: 'bg-blue-100 text-blue-800',
      professional: 'bg-purple-100 text-purple-800',
      enterprise: 'bg-indigo-100 text-indigo-800',
    }
    return (
      <Badge className={colors[planType] || 'bg-gray-100 text-gray-800'}>
        {planType.charAt(0).toUpperCase() + planType.slice(1)}
      </Badge>
    )
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Subscription Management</h1>
            <p className="text-muted-foreground">Manage subscription plan templates</p>
          </div>
          <Button
            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            onClick={() => setIsCreateDialogOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create Subscription</span>
          </Button>
        </div>

        {/* Subscription Plans Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">
              Subscription Plans ({total})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : isError ? (
              <div className="text-center py-12">
                <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-red-600 mb-2">{error?.message || 'Failed to load subscription plans'}</p>
                <Button variant="outline" onClick={() => mutate()}>
                  Retry
                </Button>
              </div>
            ) : plans.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Plan Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Billing Cycle</TableHead>
                        <TableHead>Included Licenses</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans.map((plan: any) => (
                        <TableRow key={plan.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-[#1E3A5F]">
                                {plan.name}
                              </p>
                              {plan.description && (
                                <p className="text-sm text-muted-foreground">
                                  {plan.description}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getPlanBadge(plan.planType)}</TableCell>
                          <TableCell>
                            <span className="font-medium">
                              {formatCurrency(plan.price, plan.currency)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {plan.billingCycle.charAt(0).toUpperCase() + plan.billingCycle.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {plan.licenseTypes && plan.licenseTypes.length > 0 ? (
                                plan.licenseTypes.slice(0, 3).map((license: any) => (
                                  <Badge key={license.id} variant="secondary" className="text-xs">
                                    {license.name}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-sm text-muted-foreground">No licenses</span>
                              )}
                              {plan.licenseTypes && plan.licenseTypes.length > 3 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{plan.licenseTypes.length - 3} more
                                </Badge>
                              )}
                            </div>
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
                                      onClick={() => handleEditPlan(plan)}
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
                                      onClick={() => handleDeleteClick(plan)}
                                      disabled={isDeleting && planToDelete?.id === plan.id}
                                    >
                                      {isDeleting && planToDelete?.id === plan.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                      ) : (
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      )}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Delete Plan</p>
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
                  itemName="subscription plans"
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
                <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No subscription plans found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Create your first subscription plan to get started
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Subscription Dialog */}
      <CreateSubscriptionDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={() => {
          mutate()
          setIsCreateDialogOpen(false)
        }}
      />

      {/* Edit Subscription Plan Dialog */}
      <EditSubscriptionPlanDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        plan={selectedPlan}
        onSuccess={() => {
          mutate()
          setIsEditDialogOpen(false)
          setSelectedPlan(null)
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subscription Plan?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{planToDelete?.name}"? This action cannot be undone.
              {planToDelete?._count?.subscriptions > 0 && (
                <span className="block mt-2 text-red-600 font-medium">
                  Warning: This plan has {planToDelete._count.subscriptions} active subscription(s).
                  Deletion will fail if subscriptions exist.
                </span>
              )}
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
    </>
  )
}

export default function SubscriptionsPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      }>
        <SubscriptionsContent />
      </Suspense>
    </SuperAdminLayout>
  )
}


