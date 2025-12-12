"use client"

import React, { useState, useEffect } from 'react'
import { Loader2, AlertTriangle, CheckCircle, XCircle, RefreshCw, Database, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Tenant } from '@/lib/hooks/use-tenants'

// ============================================
// Enhanced Types and Interfaces
// ============================================

export interface DiagnosticResult {
  tenantId: string
  tenantName: string
  deploymentModel: string
  databaseConfigured: boolean
  databaseConnectable: boolean
  postgresqlResourcesExist: boolean
  state: 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck'
  issues: Array<{
    type: string
    severity: 'warning' | 'error' | 'critical'
    description: string
    autoFixable: boolean
  }>
  recommendations: Array<{
    type: string
    description: string
    automated: boolean
    riskLevel: 'low' | 'medium' | 'high'
  }>
  lastChecked: Date
}

export interface CleanupOptions {
  forcePostgreSQLCleanup: boolean
  skipDatabaseValidation: boolean
  cleanupOrphanedResources: boolean
  createBackupBeforeDelete: boolean
}

export interface DeleteProgress {
  stage: 'diagnostics' | 'pre_cleanup' | 'database_cleanup' | 'tenant_deletion' | 'verification' | 'completed' | 'failed'
  message: string
  progress: number
  details?: string[]
  errors?: string[]
  canRetry?: boolean
  manualStepsRequired?: string[]
}

export interface DeleteTenantConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: Tenant | null
  onConfirm: (options?: CleanupOptions) => Promise<void>
  isDeleting: boolean
}

// ============================================
// Enhanced Delete Tenant Confirmation Dialog
// ============================================

export function DeleteTenantConfirmationDialog({
  open,
  onOpenChange,
  tenant,
  onConfirm,
  isDeleting
}: DeleteTenantConfirmationDialogProps) {
  // State management
  const [diagnostics, setDiagnostics] = useState<DiagnosticResult | null>(null)
  const [isDiagnosing, setIsDiagnosing] = useState(false)
  const [diagnosticsError, setDiagnosticsError] = useState<string | null>(null)
  const [cleanupOptions, setCleanupOptions] = useState<CleanupOptions>({
    forcePostgreSQLCleanup: false,
    skipDatabaseValidation: false,
    cleanupOrphanedResources: false,
    createBackupBeforeDelete: false
  })
  const [deleteProgress, setDeleteProgress] = useState<DeleteProgress | null>(null)
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  // Run pre-deletion diagnostics when dialog opens
  useEffect(() => {
    if (open && tenant && !diagnostics && !isDiagnosing) {
      runPreDeletionDiagnostics()
    }
  }, [open, tenant])

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setDiagnostics(null)
      setDiagnosticsError(null)
      setDeleteProgress(null)
      setActiveTab('overview')
      setShowAdvancedOptions(false)
      setCleanupOptions({
        forcePostgreSQLCleanup: false,
        skipDatabaseValidation: false,
        cleanupOrphanedResources: false,
        createBackupBeforeDelete: false
      })
    }
  }, [open])

  /**
   * Run pre-deletion diagnostics using existing check-tenant-database-state.js script
   * Requirements: 2.1 - Add pre-deletion diagnostics using existing script
   */
  const runPreDeletionDiagnostics = async () => {
    if (!tenant) return

    setIsDiagnosing(true)
    setDiagnosticsError(null)

    try {
      console.log(`🔍 Running pre-deletion diagnostics for tenant ${tenant.id}`)
      
      const response = await fetch(`/api/tenants/${tenant.id}/diagnostics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ includePostgreSQLCheck: true })
      })

      if (!response.ok) {
        throw new Error(`Diagnostics failed: ${response.statusText}`)
      }

      const result = await response.json()
      setDiagnostics(result)

      // Auto-enable cleanup options based on diagnostics
      if (result.state === 'partial' || result.state === 'orphaned') {
        setCleanupOptions(prev => ({
          ...prev,
          forcePostgreSQLCleanup: true,
          cleanupOrphanedResources: true
        }))
        setShowAdvancedOptions(true)
      }

      if (result.state === 'failed' || result.state === 'stuck') {
        setShowAdvancedOptions(true)
      }

    } catch (error) {
      console.error('Diagnostics error:', error)
      setDiagnosticsError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setIsDiagnosing(false)
    }
  }

  /**
   * Handle enhanced delete confirmation with cleanup options
   * Requirements: 2.2, 2.3, 2.4 - Implement PostgreSQL cleanup and progress tracking
   */
  const handleEnhancedConfirm = async () => {
    if (!tenant) return

    try {
      setDeleteProgress({
        stage: 'diagnostics',
        message: 'Starting enhanced deletion process...',
        progress: 0
      })

      // Pass cleanup options to the parent component
      await onConfirm(cleanupOptions)

    } catch (error) {
      console.error('Enhanced delete error:', error)
      setDeleteProgress({
        stage: 'failed',
        message: 'Deletion failed',
        progress: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        canRetry: true
      })
    }
  }

  /**
   * Render diagnostic status badge
   */
  const renderDiagnosticBadge = (state: DiagnosticResult['state']) => {
    const variants = {
      clean: { variant: 'default' as const, icon: CheckCircle, color: 'text-green-600' },
      partial: { variant: 'secondary' as const, icon: AlertTriangle, color: 'text-yellow-600' },
      orphaned: { variant: 'secondary' as const, icon: Database, color: 'text-orange-600' },
      failed: { variant: 'destructive' as const, icon: XCircle, color: 'text-red-600' },
      stuck: { variant: 'destructive' as const, icon: XCircle, color: 'text-red-600' }
    }

    const config = variants[state]
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${config.color}`} />
        {state.charAt(0).toUpperCase() + state.slice(1)}
      </Badge>
    )
  }

  /**
   * Render progress tracking
   * Requirements: 2.4 - Add real-time progress tracking during cleanup operations
   */
  const renderProgressTracking = () => {
    if (!deleteProgress) return null

    const stageMessages = {
      diagnostics: 'Running diagnostics...',
      pre_cleanup: 'Preparing cleanup operations...',
      database_cleanup: 'Cleaning up database resources...',
      tenant_deletion: 'Removing tenant records...',
      verification: 'Verifying cleanup completion...',
      completed: 'Deletion completed successfully!',
      failed: 'Deletion failed'
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          {deleteProgress.stage === 'failed' ? (
            <XCircle className="h-5 w-5 text-red-600" />
          ) : deleteProgress.stage === 'completed' ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          )}
          <span className="font-medium">{deleteProgress.message}</span>
        </div>

        <Progress value={deleteProgress.progress} className="w-full" />

        {deleteProgress.details && deleteProgress.details.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-medium">Details:</p>
            <ul className="text-sm text-gray-600 space-y-1">
              {deleteProgress.details.map((detail, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-gray-400">•</span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {deleteProgress.errors && deleteProgress.errors.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-red-600">Errors:</p>
            <ul className="text-sm text-red-600 space-y-1">
              {deleteProgress.errors.map((error, index) => (
                <li key={index} className="flex items-start gap-2">
                  <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {deleteProgress.manualStepsRequired && deleteProgress.manualStepsRequired.length > 0 && (
          <div className="space-y-1 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm font-medium text-yellow-800">Manual Steps Required:</p>
            <ul className="text-sm text-yellow-700 space-y-1">
              {deleteProgress.manualStepsRequired.map((step, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-yellow-600">•</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  if (!tenant) {
    return null
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-red-600" />
            Enhanced Delete Tenant: {tenant.name}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              <p className="text-sm text-gray-600">
                This enhanced deletion process includes pre-deletion diagnostics and advanced cleanup options.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="diagnostics">Diagnostics</TabsTrigger>
              <TabsTrigger value="options">Cleanup Options</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Deletion Impact</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Deleting <strong>{tenant.name}</strong> will permanently remove:
                </p>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    Tenant record and configuration
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    Database and all stored data
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    User accounts and permissions
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    Active subscriptions and licenses
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    Integration assignments and configurations
                  </li>
                </ul>
              </div>

              {diagnostics && (
                <div className="p-3 bg-gray-50 border rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Current State</span>
                    {renderDiagnosticBadge(diagnostics.state)}
                  </div>
                  <p className="text-sm text-gray-600">
                    Deployment: {diagnostics.deploymentModel} | 
                    Database: {diagnostics.databaseConfigured ? 'Configured' : 'Not configured'} |
                    Connection: {diagnostics.databaseConnectable ? 'Active' : 'Failed'}
                  </p>
                </div>
              )}

              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <strong className="text-red-800">Warning</strong>
                </div>
                <p className="text-sm text-red-700">
                  This action cannot be undone. All data will be permanently lost.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="diagnostics" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Pre-Deletion Diagnostics</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={runPreDeletionDiagnostics}
                  disabled={isDiagnosing}
                >
                  {isDiagnosing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Refresh
                    </>
                  )}
                </Button>
              </div>

              {isDiagnosing && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span className="text-sm text-blue-700">Running diagnostics...</span>
                </div>
              )}

              {diagnosticsError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center gap-2 mb-1">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-800">Diagnostics Failed</span>
                  </div>
                  <p className="text-sm text-red-700">{diagnosticsError}</p>
                </div>
              )}

              {diagnostics && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 border rounded-md">
                      <div className="text-sm font-medium mb-1">Tenant State</div>
                      {renderDiagnosticBadge(diagnostics.state)}
                    </div>
                    <div className="p-3 border rounded-md">
                      <div className="text-sm font-medium mb-1">Last Checked</div>
                      <div className="text-sm text-gray-600">
                        {new Date(diagnostics.lastChecked).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {diagnostics.issues.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Detected Issues</h4>
                      <div className="space-y-2">
                        {diagnostics.issues.map((issue, index) => (
                          <div key={index} className="p-3 border rounded-md">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={issue.severity === 'critical' ? 'destructive' : 'secondary'}>
                                {issue.severity}
                              </Badge>
                              <span className="text-sm font-medium">{issue.type}</span>
                            </div>
                            <p className="text-sm text-gray-600">{issue.description}</p>
                            {issue.autoFixable && (
                              <p className="text-xs text-green-600 mt-1">✓ Auto-fixable during deletion</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {diagnostics.recommendations.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Recommendations</h4>
                      <div className="space-y-2">
                        {diagnostics.recommendations.map((rec, index) => (
                          <div key={index} className="p-3 border rounded-md">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline">{rec.riskLevel} risk</Badge>
                              <span className="text-sm font-medium">{rec.type}</span>
                            </div>
                            <p className="text-sm text-gray-600">{rec.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="options" className="space-y-4">
              <div>
                <h3 className="font-medium mb-3">Cleanup Options</h3>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="forcePostgreSQLCleanup"
                      checked={cleanupOptions.forcePostgreSQLCleanup}
                      onCheckedChange={(checked) =>
                        setCleanupOptions(prev => ({ ...prev, forcePostgreSQLCleanup: !!checked }))
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <label
                        htmlFor="forcePostgreSQLCleanup"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Force PostgreSQL Cleanup
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Clean up PostgreSQL resources even if normal deletion fails. Recommended for stuck tenants.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="cleanupOrphanedResources"
                      checked={cleanupOptions.cleanupOrphanedResources}
                      onCheckedChange={(checked) =>
                        setCleanupOptions(prev => ({ ...prev, cleanupOrphanedResources: !!checked }))
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <label
                        htmlFor="cleanupOrphanedResources"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Clean Up Orphaned Resources
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Remove any orphaned database resources that may exist without tenant records.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="skipDatabaseValidation"
                      checked={cleanupOptions.skipDatabaseValidation}
                      onCheckedChange={(checked) =>
                        setCleanupOptions(prev => ({ ...prev, skipDatabaseValidation: !!checked }))
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <label
                        htmlFor="skipDatabaseValidation"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Skip Database Validation
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Skip connection validation before deletion. Use when database is already inaccessible.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="createBackupBeforeDelete"
                      checked={cleanupOptions.createBackupBeforeDelete}
                      onCheckedChange={(checked) =>
                        setCleanupOptions(prev => ({ ...prev, createBackupBeforeDelete: !!checked }))
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <label
                        htmlFor="createBackupBeforeDelete"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Create Backup Before Delete
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Create a database backup before deletion (if database is accessible).
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {(cleanupOptions.forcePostgreSQLCleanup || cleanupOptions.skipDatabaseValidation) && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">Advanced Options Enabled</span>
                  </div>
                  <p className="text-sm text-yellow-700">
                    You have enabled advanced cleanup options. These should only be used when normal deletion fails.
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Progress Tracking Section */}
          {deleteProgress && (
            <div className="mt-6 p-4 border rounded-md bg-gray-50">
              <h3 className="font-medium mb-3">Deletion Progress</h3>
              {renderProgressTracking()}
            </div>
          )}
        </div>

        <AlertDialogFooter className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {!showAdvancedOptions && diagnostics && diagnostics.issues.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAdvancedOptions(true)}
              >
                Show Advanced Options
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEnhancedConfirm}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
              disabled={isDeleting || isDiagnosing}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Tenant
                </>
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}