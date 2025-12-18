"use client"

import { useState, useEffect } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Badge,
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
  Checkbox,
  Alert,
  AlertDescription,
  AlertTitle,
  Progress,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useToast,
  Skeleton,
  Separator
} from "@healthai/ui"
import {
  MoreVertical,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Trash2,
  Archive,
  Search,
  Filter,
  ArrowUpDown,
  Calendar as CalendarIcon,
  Play,
  Pause,
  Eye,
  Download,
  Upload,
  Settings,
  Database,
  Users,
  AlertCircle
} from "lucide-react"
import { format } from "date-fns"

// Local TableSkeleton component since it's not yet in @healthai/ui
function TableSkeleton({ rows, columns }: { rows: number; columns: number }) {
  return (
    <div className="space-y-3 p-4">
      <div className="flex gap-4 mb-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={`header-${i}`} className="h-4 w-full" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={`row-${i}`} className="flex gap-4">
          {Array.from({ length: columns }).map((_, j) => (
            <Skeleton key={`cell-${i}-${j}`} className="h-8 w-full" />
          ))}
        </div>
      ))}
    </div>
  )
}

// Type definitions
type CleanupCandidate = {
  tenantId: string
  tenantName: string
  detectedAt: Date
  state: 'partial' | 'orphaned' | 'failed' | 'stuck'
  issues: Array<{
    type: string
    severity: 'warning' | 'error' | 'critical'
    description: string
    detectedAt: Date
    autoFixable: boolean
  }>
  priority: 'low' | 'medium' | 'high' | 'critical'
  recommendedAction: {
    type: 'recover' | 'cleanup' | 'force_delete' | 'none'
  }
}

type CleanupOperation = {
  type: 'diagnose' | 'recover' | 'cleanup_postgresql' | 'force_delete' | 'refresh_status'
  tenantId: string
  requiresConfirmation?: boolean
}

type BulkCleanupRequest = {
  tenantIds: string[]
  operation: CleanupOperation
  requireIndividualConfirmation?: boolean
}

// ============================================
// Types and Interfaces
// ============================================

export interface TenantWithCleanupStatus {
  id: string
  name: string
  email: string
  type: string
  status: string
  createdAt: string
  cleanupStatus: {
    state: 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck'
    issues: Array<{
      type: string
      severity: 'warning' | 'error' | 'critical'
      description: string
      detectedAt: Date
      autoFixable: boolean
    }>
    lastChecked: Date
    canRecover: boolean
    canForceDelete: boolean
    recommendedAction: 'none' | 'recover' | 'cleanup' | 'force_delete'
  }
}

export interface CleanupDashboardProps {
  tenants?: TenantWithCleanupStatus[]
  onRefresh?: () => Promise<void>
  onBulkCleanup?: (tenantIds: string[], operation: CleanupOperation) => Promise<void>
}

// ============================================
// Cleanup Dashboard Component
// ============================================

export function TenantCleanupDashboard({
  tenants: initialTenants = [],
  onRefresh,
  onBulkCleanup
}: CleanupDashboardProps) {
  const [tenants, setTenants] = useState<TenantWithCleanupStatus[]>(initialTenants)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedTenants, setSelectedTenants] = useState<Set<string>>(new Set())
  const [stateFilter, setStateFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [bulkOperationInProgress, setBulkOperationInProgress] = useState(false)
  const [operationProgress, setOperationProgress] = useState<{
    current: number
    total: number
    currentTenant?: string
    currentTenantName?: string
    status?: 'processing' | 'completed' | 'failed' | 'skipped'
    startTime?: Date
    estimatedTimeRemaining?: number
  } | null>(null)
  const [bulkOperationSummary, setBulkOperationSummary] = useState<{
    totalRequested: number
    successful: number
    failed: number
    skipped: number
    successRate: number
    totalDuration: number
    errorsByType: Record<string, number>
    results: Array<{
      tenantId: string
      tenantName?: string
      success: boolean
      error?: any
      skipped?: boolean
      skipReason?: string
      duration?: number
    }>
  } | null>(null)

  const { toast } = useToast()

  // ============================================
  // Data Loading and Management
  // ============================================

  useEffect(() => {
    if (initialTenants.length === 0) {
      loadCleanupCandidates()
    }
  }, [])

  const loadCleanupCandidates = async () => {
    setIsLoading(true)
    try {
      console.log('🔍 Loading cleanup candidates...')

      const response = await fetch('/api/tenants/cleanup-candidates')
      if (!response.ok) {
        throw new Error('Failed to fetch cleanup candidates')
      }

      const data = await response.json()
      const candidates = data.data || []

      // Transform candidates to TenantWithCleanupStatus format
      const tenantsWithStatus: TenantWithCleanupStatus[] = candidates.map((candidate: any) => ({
        id: candidate.tenantId,
        name: candidate.tenantName,
        email: '', // Would be populated from tenant data
        type: 'unknown', // Would be populated from tenant data
        status: 'unknown', // Would be populated from tenant data
        createdAt: new Date().toISOString(), // Would be populated from tenant data
        cleanupStatus: {
          state: candidate.state,
          issues: candidate.issues,
          lastChecked: new Date(candidate.detectedAt),
          canRecover: candidate.recommendedAction?.type === 'recover',
          canForceDelete: candidate.recommendedAction?.type === 'force_delete',
          recommendedAction: candidate.recommendedAction?.type || 'none'
        }
      }))

      setTenants(tenantsWithStatus)

      toast({
        title: "Cleanup Candidates Loaded",
        description: `Found ${candidates.length} tenants requiring attention`,
        variant: candidates.length > 0 ? "default" : "default"
      })

    } catch (error) {
      console.error('❌ Error loading cleanup candidates:', error)
      toast({
        title: "Error Loading Data",
        description: "Failed to load cleanup candidates. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      if (onRefresh) {
        await onRefresh()
      } else {
        await loadCleanupCandidates()
      }

      toast({
        title: "Data Refreshed",
        description: "Cleanup candidates have been updated",
      })
    } catch (error) {
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh data. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // ============================================
  // Filtering and Selection
  // ============================================

  const filteredTenants = tenants.filter(tenant => {
    if (stateFilter !== 'all' && tenant.cleanupStatus.state !== stateFilter) {
      return false
    }

    if (priorityFilter !== 'all') {
      const priority = calculatePriority(tenant.cleanupStatus.issues, tenant.cleanupStatus.lastChecked)
      if (priority !== priorityFilter) {
        return false
      }
    }

    return true
  })

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTenants(new Set(filteredTenants.map(t => t.id)))
    } else {
      setSelectedTenants(new Set())
    }
  }

  const handleSelectTenant = (tenantId: string, checked: boolean) => {
    const newSelection = new Set(selectedTenants)
    if (checked) {
      newSelection.add(tenantId)
    } else {
      newSelection.delete(tenantId)
    }
    setSelectedTenants(newSelection)
  }

  // ============================================
  // Bulk Operations
  // ============================================

  const handleBulkOperation = async (operationType: CleanupOperation['type']) => {
    if (selectedTenants.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select tenants to perform bulk operations",
        variant: "destructive"
      })
      return
    }

    // Safety confirmation for destructive operations
    if (operationType === 'force_delete') {
      const confirmed = window.confirm(
        `⚠️ WARNING: You are about to force delete ${selectedTenants.size} tenant(s).\n\n` +
        `This action will:\n` +
        `• Delete tenant records from the database\n` +
        `• Clean up PostgreSQL resources\n` +
        `• Cannot be undone\n\n` +
        `Each tenant will require individual confirmation during processing.\n\n` +
        `Are you sure you want to proceed?`
      )

      if (!confirmed) {
        return
      }
    }

    setBulkOperationInProgress(true)
    setBulkOperationSummary(null)
    const startTime = new Date()
    setOperationProgress({
      current: 0,
      total: selectedTenants.size,
      startTime,
      status: 'processing'
    })

    try {
      const operation: CleanupOperation = {
        type: operationType,
        tenantId: '', // Will be set per tenant
        requiresConfirmation: operationType === 'force_delete'
      }

      const request: BulkCleanupRequest = {
        tenantIds: Array.from(selectedTenants),
        operation,
        requireIndividualConfirmation: operationType === 'force_delete'
      }

      console.log(`🚀 Starting bulk ${operationType} operation for ${selectedTenants.size} tenants`)

      if (onBulkCleanup) {
        await onBulkCleanup(request.tenantIds, operation)
      } else {
        // Call the bulk cleanup API directly
        const response = await fetch('/api/tenants/bulk-cleanup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(request)
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error?.message || 'Bulk operation failed')
        }

        // Set the summary from the API response
        setBulkOperationSummary({
          totalRequested: result.data.summary.totalRequested,
          successful: result.data.summary.successful,
          failed: result.data.summary.failed,
          skipped: result.data.summary.skipped,
          successRate: result.data.summary.successRate,
          totalDuration: result.data.summary.totalDuration,
          errorsByType: result.data.summary.errorsByType || {},
          results: result.data.results || []
        })

        console.log(`✅ Bulk operation completed:`, result.data.summary)
      }

      // Show appropriate toast based on results
      const summary = bulkOperationSummary
      if (summary) {
        if (summary.failed === 0 && summary.skipped === 0) {
          toast({
            title: "Bulk Operation Completed Successfully",
            description: `All ${summary.successful} operations completed successfully in ${(summary.totalDuration / 1000).toFixed(1)}s`,
          })
        } else {
          toast({
            title: "Bulk Operation Completed with Issues",
            description: `${summary.successful} succeeded, ${summary.failed} failed, ${summary.skipped} skipped`,
            variant: summary.successful > 0 ? "default" : "destructive"
          })
        }
      } else {
        toast({
          title: "Bulk Operation Completed",
          description: `${operationType} operation completed for selected tenants`,
        })
      }

      // Clear selection and refresh data
      setSelectedTenants(new Set())
      await handleRefresh()

    } catch (error) {
      console.error('❌ Bulk operation failed:', error)
      toast({
        title: "Bulk Operation Failed",
        description: `Failed to complete ${operationType} operation: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    } finally {
      setBulkOperationInProgress(false)
      setOperationProgress(null)

      // Keep summary visible for a few seconds before clearing
      setTimeout(() => {
        setBulkOperationSummary(null)
      }, 10000)
    }
  }

  // ============================================
  // Individual Operations
  // ============================================

  const handleIndividualOperation = async (tenantId: string, operationType: CleanupOperation['type']) => {
    try {
      const operation: CleanupOperation = {
        type: operationType,
        tenantId,
        requiresConfirmation: operationType === 'force_delete'
      }

      // Call the cleanup API endpoint
      const response = await fetch(`/api/tenants/${tenantId}/cleanup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ operation })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Operation failed')
      }

      toast({
        title: "Operation Completed",
        description: `${operationType} operation completed for tenant`,
      })

      await handleRefresh()

    } catch (error) {
      toast({
        title: "Operation Failed",
        description: `Failed to complete ${operationType} operation`,
        variant: "destructive"
      })
    }
  }

  // ============================================
  // Helper Functions
  // ============================================

  const calculatePriority = (issues: any[], lastChecked: Date): 'low' | 'medium' | 'high' | 'critical' => {
    const criticalIssues = issues.filter(i => i.severity === 'critical')
    const errorIssues = issues.filter(i => i.severity === 'error')

    if (criticalIssues.length > 0) return 'critical'
    if (errorIssues.length > 0) return 'high'

    const hoursSinceCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60)
    if (hoursSinceCheck > 24) return 'high'
    if (hoursSinceCheck > 4) return 'medium'

    return 'low'
  }

  const getStateBadge = (state: string) => {
    const variants: Record<string, { className: string; icon: any }> = {
      clean: { className: 'bg-green-100 text-green-800', icon: CheckCircle },
      partial: { className: 'bg-yellow-100 text-yellow-800', icon: Clock },
      orphaned: { className: 'bg-orange-100 text-orange-800', icon: AlertTriangle },
      failed: { className: 'bg-red-100 text-red-800', icon: XCircle },
      stuck: { className: 'bg-purple-100 text-purple-800', icon: AlertCircle },
    }

    const variant = variants[state] || variants.failed
    const Icon = variant.icon

    return (
      <Badge className={variant.className}>
        <Icon className="h-3 w-3 mr-1" />
        {state.charAt(0).toUpperCase() + state.slice(1)}
      </Badge>
    )
  }

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, string> = {
      low: 'bg-blue-100 text-blue-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      critical: 'bg-red-100 text-red-800',
    }

    return (
      <Badge className={variants[priority] || variants.low}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </Badge>
    )
  }

  const getRecommendedActionButton = (tenant: TenantWithCleanupStatus) => {
    const { recommendedAction } = tenant.cleanupStatus

    const actionConfig: Record<string, { label: string; variant: any; icon: any }> = {
      recover: { label: 'Recover', variant: 'default', icon: RefreshCw },
      cleanup: { label: 'Cleanup', variant: 'secondary', icon: Settings },
      force_delete: { label: 'Force Delete', variant: 'destructive', icon: Trash2 },
      none: { label: 'No Action', variant: 'ghost', icon: CheckCircle },
    }

    const config = actionConfig[recommendedAction] || actionConfig.none
    const Icon = config.icon

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={config.variant}
              size="sm"
              onClick={() => handleIndividualOperation(tenant.id, recommendedAction as CleanupOperation['type'])}
              disabled={recommendedAction === 'none'}
            >
              <Icon className="h-4 w-4 mr-1" />
              {config.label}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Recommended action for this tenant</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // ============================================
  // Statistics
  // ============================================

  const stats = {
    total: tenants.length,
    byState: {
      clean: tenants.filter(t => t.cleanupStatus.state === 'clean').length,
      partial: tenants.filter(t => t.cleanupStatus.state === 'partial').length,
      orphaned: tenants.filter(t => t.cleanupStatus.state === 'orphaned').length,
      failed: tenants.filter(t => t.cleanupStatus.state === 'failed').length,
      stuck: tenants.filter(t => t.cleanupStatus.state === 'stuck').length,
    },
    byPriority: {
      low: tenants.filter(t => calculatePriority(t.cleanupStatus.issues, t.cleanupStatus.lastChecked) === 'low').length,
      medium: tenants.filter(t => calculatePriority(t.cleanupStatus.issues, t.cleanupStatus.lastChecked) === 'medium').length,
      high: tenants.filter(t => calculatePriority(t.cleanupStatus.issues, t.cleanupStatus.lastChecked) === 'high').length,
      critical: tenants.filter(t => calculatePriority(t.cleanupStatus.issues, t.cleanupStatus.lastChecked) === 'critical').length,
    }
  }

  // ============================================
  // Render Component
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1E3A5F]">Tenant Cleanup Dashboard</h1>
          <p className="text-muted-foreground">
            Monitor and manage tenant cleanup operations and database issues
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              Requiring attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Issues</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.byPriority.critical}</div>
            <p className="text-xs text-muted-foreground">
              Need immediate attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Partial Provisioning</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.byState.partial}</div>
            <p className="text-xs text-muted-foreground">
              Can be recovered
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Provisioning</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.byState.failed}</div>
            <p className="text-xs text-muted-foreground">
              May need force delete
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Operations Progress */}
      {operationProgress && (
        <Alert>
          <Play className="h-4 w-4" />
          <AlertTitle>Bulk Operation in Progress</AlertTitle>
          <AlertDescription>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span>
                  Processing: {operationProgress.currentTenantName || operationProgress.currentTenant || 'Unknown'}
                  {operationProgress.status && (
                    <Badge
                      variant={operationProgress.status === 'completed' ? 'default' :
                        operationProgress.status === 'failed' ? 'destructive' :
                          operationProgress.status === 'skipped' ? 'secondary' : 'outline'}
                      className="ml-2"
                    >
                      {operationProgress.status}
                    </Badge>
                  )}
                </span>
                <span>{operationProgress.current} / {operationProgress.total}</span>
              </div>
              <Progress
                value={(operationProgress.current / operationProgress.total) * 100}
                className="w-full"
              />
              {operationProgress.startTime && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Elapsed: {Math.floor((Date.now() - operationProgress.startTime.getTime()) / 1000)}s
                  </span>
                  {operationProgress.current > 0 && (
                    <span>
                      Est. remaining: {Math.floor(
                        ((Date.now() - operationProgress.startTime.getTime()) / operationProgress.current) *
                        (operationProgress.total - operationProgress.current) / 1000
                      )}s
                    </span>
                  )}
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Bulk Operation Summary */}
      {bulkOperationSummary && (
        <Alert className={bulkOperationSummary.failed === 0 ? "border-green-200 bg-green-50" : "border-yellow-200 bg-yellow-50"}>
          <CheckCircle className="h-4 w-4" />
          <AlertTitle>Bulk Operation Summary</AlertTitle>
          <AlertDescription>
            <div className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium text-green-600">{bulkOperationSummary.successful}</span>
                  <p className="text-muted-foreground">Successful</p>
                </div>
                <div>
                  <span className="font-medium text-red-600">{bulkOperationSummary.failed}</span>
                  <p className="text-muted-foreground">Failed</p>
                </div>
                <div>
                  <span className="font-medium text-yellow-600">{bulkOperationSummary.skipped}</span>
                  <p className="text-muted-foreground">Skipped</p>
                </div>
                <div>
                  <span className="font-medium text-blue-600">{bulkOperationSummary.successRate.toFixed(1)}%</span>
                  <p className="text-muted-foreground">Success Rate</p>
                </div>
              </div>

              {Object.keys(bulkOperationSummary.errorsByType).length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">Error Breakdown:</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(bulkOperationSummary.errorsByType).map(([errorType, count]) => (
                      <Badge key={errorType} variant="outline" className="text-xs">
                        {errorType.replace(/_/g, ' ')}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs text-muted-foreground">
                Total processing time: {(bulkOperationSummary.totalDuration / 1000).toFixed(1)}s
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Filters and Bulk Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Cleanup Candidates</CardTitle>
          <CardDescription>
            Filter and manage tenants with database provisioning issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {/* Filters */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={stateFilter} onValueChange={setStateFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="orphaned">Orphaned</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="stuck">Stuck</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bulk Actions */}
            {selectedTenants.size > 0 && (
              <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-blue-900">
                      {selectedTenants.size} tenant(s) selected
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedTenants(new Set())}
                      className="h-6 px-2 text-blue-700 hover:text-blue-900"
                    >
                      Clear Selection
                    </Button>
                  </div>
                  <div className="text-xs text-blue-700">
                    Operations will be processed sequentially with individual progress tracking
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-blue-700 font-medium">Bulk Actions:</span>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBulkOperation('diagnose')}
                          disabled={bulkOperationInProgress}
                          className="bg-white hover:bg-blue-100"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Diagnose All
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Run diagnostic analysis on all selected tenants</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBulkOperation('recover')}
                          disabled={bulkOperationInProgress}
                          className="bg-white hover:bg-green-100"
                        >
                          <RefreshCw className="h-4 w-4 mr-1" />
                          Recover All
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Attempt recovery for tenants with partial provisioning</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBulkOperation('cleanup_postgresql')}
                          disabled={bulkOperationInProgress}
                          className="bg-white hover:bg-yellow-100"
                        >
                          <Settings className="h-4 w-4 mr-1" />
                          Cleanup PostgreSQL
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Clean up orphaned PostgreSQL resources</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleBulkOperation('force_delete')}
                          disabled={bulkOperationInProgress}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Force Delete All
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>⚠️ Permanently delete tenants with comprehensive cleanup. Requires individual confirmation.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBulkOperation('refresh_status')}
                          disabled={bulkOperationInProgress}
                          className="bg-white hover:bg-gray-100"
                        >
                          <RefreshCw className="h-4 w-4 mr-1" />
                          Refresh Status
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Refresh connection status for all selected tenants</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {/* Safety Notice for Force Delete */}
                {Array.from(selectedTenants).some(id => {
                  const tenant = tenants.find(t => t.id === id)
                  return tenant?.cleanupStatus.recommendedAction === 'force_delete'
                }) && (
                    <Alert className="bg-red-50 border-red-200">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <AlertTitle className="text-red-800">Safety Notice</AlertTitle>
                      <AlertDescription className="text-red-700 text-sm">
                        Some selected tenants are recommended for force deletion. This operation will permanently remove tenant data and cannot be undone. Each tenant will require individual confirmation during processing.
                      </AlertDescription>
                    </Alert>
                  )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton rows={10} columns={7} />
          ) : filteredTenants.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedTenants.size === filteredTenants.length && filteredTenants.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Issues</TableHead>
                    <TableHead>Last Checked</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTenants.map((tenant) => {
                    const priority = calculatePriority(tenant.cleanupStatus.issues, tenant.cleanupStatus.lastChecked)

                    return (
                      <TableRow key={tenant.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedTenants.has(tenant.id)}
                            onCheckedChange={(checked) => handleSelectTenant(tenant.id, checked as boolean)}
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-[#1E3A5F]">{tenant.name}</p>
                            <p className="text-sm text-muted-foreground">{tenant.id}</p>
                          </div>
                        </TableCell>
                        <TableCell>{getStateBadge(tenant.cleanupStatus.state)}</TableCell>
                        <TableCell>{getPriorityBadge(priority)}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {tenant.cleanupStatus.issues.slice(0, 2).map((issue, index) => (
                              <div key={index} className="text-sm">
                                <Badge variant="outline" className="text-xs">
                                  {issue.type.replace(/_/g, ' ')}
                                </Badge>
                              </div>
                            ))}
                            {tenant.cleanupStatus.issues.length > 2 && (
                              <p className="text-xs text-muted-foreground">
                                +{tenant.cleanupStatus.issues.length - 2} more
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-muted-foreground">
                            {format(tenant.cleanupStatus.lastChecked, 'MMM d, HH:mm')}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {getRecommendedActionButton(tenant)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <p className="text-muted-foreground">No cleanup candidates found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {stateFilter !== 'all' || priorityFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'All tenants are in a healthy state'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}