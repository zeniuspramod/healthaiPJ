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
  Alert,
  AlertDescription,
  AlertTitle,
  Progress,
  Separator,
  useToast,
} from "@/components/ui"
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Trash2,
  Settings,
  Database,
  AlertCircle,
  Eye,
  Loader2,
} from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"

// Type definitions for cleanup operations
type CleanupOperation = {
  type: 'diagnose' | 'recover' | 'cleanup_postgresql' | 'force_delete' | 'refresh_status'
  tenantId: string
  requiresConfirmation?: boolean
}

interface CleanupTabProps {
  tenantId: string
  tenantName: string
  onRefresh: () => void
}

interface TenantCleanupStatus {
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
  databaseStatus?: {
    connected: boolean
    lastValidated: Date
    error?: string
  }
}

export function CleanupTab({ tenantId, tenantName, onRefresh }: CleanupTabProps) {
  const [cleanupStatus, setCleanupStatus] = useState<TenantCleanupStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [operationInProgress, setOperationInProgress] = useState<string | null>(null)
  const [operationProgress, setOperationProgress] = useState<{
    status: 'processing' | 'completed' | 'failed'
    message?: string
    startTime: Date
  } | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadCleanupStatus()
  }, [tenantId])

  const loadCleanupStatus = async () => {
    setIsLoading(true)
    try {
      // Get cleanup candidates to see if this tenant has issues
      const candidatesResponse = await fetch('/api/tenants/cleanup-candidates')
      let tenantCandidate = null
      
      if (candidatesResponse.ok) {
        const candidatesData = await candidatesResponse.json()
        const candidates = candidatesData.data || []
        tenantCandidate = candidates.find((c: any) => c.tenantId === tenantId)
      }
      
      // Get database status
      let databaseStatus
      try {
        const dbResponse = await fetch(`/api/tenants/${tenantId}/diagnostics`)
        if (dbResponse.ok) {
          const dbData = await dbResponse.json()
          databaseStatus = {
            connected: dbData.data?.databaseConnected || false,
            lastValidated: new Date(),
            error: dbData.data?.error
          }
        } else {
          throw new Error('Failed to validate database connection')
        }
      } catch (error) {
        databaseStatus = {
          connected: false,
          lastValidated: new Date(),
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }

      if (tenantCandidate) {
        setCleanupStatus({
          state: tenantCandidate.state,
          issues: tenantCandidate.issues,
          lastChecked: new Date(tenantCandidate.detectedAt),
          canRecover: tenantCandidate.recommendedAction?.type === 'recover',
          canForceDelete: tenantCandidate.recommendedAction?.type === 'force_delete',
          recommendedAction: tenantCandidate.recommendedAction?.type || 'none',
          databaseStatus
        })
      } else {
        // Tenant is clean
        setCleanupStatus({
          state: 'clean',
          issues: [],
          lastChecked: new Date(),
          canRecover: false,
          canForceDelete: false,
          recommendedAction: 'none',
          databaseStatus
        })
      }
    } catch (error) {
      console.error('Failed to load cleanup status:', error)
      toast({
        title: "Error Loading Cleanup Status",
        description: "Failed to load cleanup information. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefreshStatus = async () => {
    setIsRefreshing(true)
    try {
      await loadCleanupStatus()
      toast({
        title: "Status Refreshed",
        description: "Cleanup status has been updated",
      })
    } catch (error) {
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh status. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleOperation = async (operationType: CleanupOperation['type']) => {
    if (operationInProgress) return

    // Safety confirmation for destructive operations
    if (operationType === 'force_delete') {
      const confirmed = window.confirm(
        `⚠️ WARNING: You are about to force delete tenant "${tenantName}".\n\n` +
        `This action will:\n` +
        `• Delete the tenant record from the database\n` +
        `• Clean up PostgreSQL resources\n` +
        `• Cannot be undone\n\n` +
        `Are you sure you want to proceed?`
      )
      
      if (!confirmed) {
        return
      }
    }

    setOperationInProgress(operationType)
    setOperationProgress({
      status: 'processing',
      message: `Starting ${operationType} operation...`,
      startTime: new Date()
    })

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

      const result = await response.json()

      setOperationProgress({
        status: 'completed',
        message: `${operationType} operation completed successfully`,
        startTime: operationProgress!.startTime
      })

      toast({
        title: "Operation Completed",
        description: `${operationType} operation completed successfully`,
      })

      // Refresh status and parent component
      await loadCleanupStatus()
      onRefresh()

    } catch (error) {
      console.error(`${operationType} operation failed:`, error)
      
      setOperationProgress({
        status: 'failed',
        message: `${operationType} operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        startTime: operationProgress!.startTime
      })

      toast({
        title: "Operation Failed",
        description: `Failed to complete ${operationType} operation: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    } finally {
      setOperationInProgress(null)
      
      // Clear progress after a delay
      setTimeout(() => {
        setOperationProgress(null)
      }, 5000)
    }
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

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, string> = {
      warning: 'bg-yellow-100 text-yellow-800',
      error: 'bg-orange-100 text-orange-800',
      critical: 'bg-red-100 text-red-800',
    }
    
    return (
      <Badge className={variants[severity] || variants.warning}>
        {severity.charAt(0).toUpperCase() + severity.slice(1)}
      </Badge>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-secondary" />
      </div>
    )
  }

  if (!cleanupStatus) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Failed to load cleanup status. Please try again.</p>
        <Button variant="outline" className="mt-4" onClick={loadCleanupStatus}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-[#1E3A5F]">Cleanup Status</h3>
          <p className="text-sm text-muted-foreground">
            Database provisioning and cleanup management for {tenantName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshStatus}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/cleanup">
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-2" />
              View Dashboard
            </Button>
          </Link>
        </div>
      </div>

      {/* Operation Progress */}
      {operationProgress && (
        <Alert className={operationProgress.status === 'failed' ? "border-red-200 bg-red-50" : "border-blue-200 bg-blue-50"}>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Operation in Progress</AlertTitle>
          <AlertDescription>
            <div className="space-y-2">
              <p>{operationProgress.message}</p>
              {operationProgress.status === 'processing' && (
                <Progress value={undefined} className="w-full" />
              )}
              <p className="text-xs text-muted-foreground">
                Started: {format(operationProgress.startTime, 'HH:mm:ss')}
                {operationProgress.status !== 'processing' && (
                  <span> • Duration: {Math.floor((Date.now() - operationProgress.startTime.getTime()) / 1000)}s</span>
                )}
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Status Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Cleanup State</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                {getStateBadge(cleanupStatus.state)}
                <p className="text-xs text-muted-foreground mt-1">
                  Last checked: {format(cleanupStatus.lastChecked, 'MMM d, HH:mm')}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-[#1E3A5F]">
                  {cleanupStatus.issues.length}
                </div>
                <p className="text-xs text-muted-foreground">Issues detected</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Database Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <Badge className={cleanupStatus.databaseStatus?.connected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                  <Database className="h-3 w-3 mr-1" />
                  {cleanupStatus.databaseStatus?.connected ? 'Connected' : 'Disconnected'}
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  Validated: {cleanupStatus.databaseStatus ? format(cleanupStatus.databaseStatus.lastValidated, 'MMM d, HH:mm') : 'Never'}
                </p>
              </div>
            </div>
            {cleanupStatus.databaseStatus?.error && (
              <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700">
                {cleanupStatus.databaseStatus.error}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
      {cleanupStatus.issues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Detected Issues</CardTitle>
            <CardDescription>
              Issues that require attention for this tenant
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {cleanupStatus.issues.map((issue, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getSeverityBadge(issue.severity)}
                      <Badge variant="outline" className="text-xs">
                        {issue.type.replace(/_/g, ' ')}
                      </Badge>
                      {issue.autoFixable && (
                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                          Auto-fixable
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-700">{issue.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Detected: {format(issue.detectedAt, 'MMM d, yyyy HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Available Actions</CardTitle>
          <CardDescription>
            Operations available for this tenant based on its current state
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Recommended Action */}
            {cleanupStatus.recommendedAction !== 'none' && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-blue-900">Recommended Action</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Based on the detected issues, we recommend: {cleanupStatus.recommendedAction.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <Button
                    onClick={() => handleOperation(cleanupStatus.recommendedAction as CleanupOperation['type'])}
                    disabled={!!operationInProgress}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {operationInProgress === cleanupStatus.recommendedAction ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    Execute
                  </Button>
                </div>
              </div>
            )}

            <Separator />

            {/* Manual Actions */}
            <div className="grid gap-3 md:grid-cols-2">
              <Button
                variant="outline"
                onClick={() => handleOperation('diagnose')}
                disabled={!!operationInProgress}
                className="justify-start"
              >
                <Eye className="h-4 w-4 mr-2" />
                Run Diagnostics
              </Button>

              {cleanupStatus.canRecover && (
                <Button
                  variant="outline"
                  onClick={() => handleOperation('recover')}
                  disabled={!!operationInProgress}
                  className="justify-start"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Attempt Recovery
                </Button>
              )}

              <Button
                variant="outline"
                onClick={() => handleOperation('cleanup_postgresql')}
                disabled={!!operationInProgress}
                className="justify-start"
              >
                <Settings className="h-4 w-4 mr-2" />
                Cleanup PostgreSQL
              </Button>

              <Button
                variant="outline"
                onClick={() => handleOperation('refresh_status')}
                disabled={!!operationInProgress}
                className="justify-start"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Status
              </Button>

              {cleanupStatus.canForceDelete && (
                <Button
                  variant="destructive"
                  onClick={() => handleOperation('force_delete')}
                  disabled={!!operationInProgress}
                  className="justify-start md:col-span-2"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Force Delete Tenant
                </Button>
              )}
            </div>

            {/* Safety Notice */}
            {cleanupStatus.canForceDelete && (
              <Alert className="bg-red-50 border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertTitle className="text-red-800">Destructive Action Available</AlertTitle>
                <AlertDescription className="text-red-700 text-sm">
                  Force delete will permanently remove this tenant and all associated data. This action cannot be undone.
                  Use only when normal deletion fails and manual cleanup is required.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}