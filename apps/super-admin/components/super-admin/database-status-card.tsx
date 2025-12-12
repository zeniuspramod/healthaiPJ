"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Button } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Alert, AlertDescription } from "@/components/ui"
import {
  Database,
  CheckCircle2,
  XCircle,
  Loader2,
  Activity,
  Server,
  AlertCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react"
import { useToast } from "@/components/ui"
import { format } from "date-fns"
import { DatabaseMigrationDialog } from "./database-migration-dialog"

interface DatabaseStatusCardProps {
  tenantId: string
  tenantName: string
  deploymentModel: string
}

interface DatabaseStatus {
  tenantId: string
  tenantName: string
  deploymentModel: string
  connectionStatus: string
  databaseType: string
  isolationMethod?: string
  databaseInstance?: {
    id: string
    host: string
    port: number
    database: string
    status: string
    provisionedAt: string
    lastHealthCheck: string | null
    healthStatus: string | null
    maxConnections: number
    minConnections: number
  }
  error?: string
}

export function DatabaseStatusCard({ tenantId, tenantName, deploymentModel }: DatabaseStatusCardProps) {
  const { toast } = useToast()
  const [status, setStatus] = useState<DatabaseStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; latency?: number; error?: string } | null>(null)
  const [isMigrationDialogOpen, setIsMigrationDialogOpen] = useState(false)

  const loadStatus = async () => {
    setIsLoading(true)
    setTestResult(null)
    try {
      const response = await fetch(`/api/tenants/${tenantId}/database-status`)
      if (!response.ok) {
        throw new Error("Failed to load database status")
      }
      const data = await response.json()
      setStatus(data)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load database status",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const testConnection = async () => {
    setIsTesting(true)
    setTestResult(null)
    try {
      const response = await fetch(`/api/tenants/${tenantId}/test-database`, {
        method: "POST",
      })
      const data = await response.json()
      
      if (!response.ok) {
        setTestResult({ success: false, error: data.error?.message || "Connection test failed" })
        toast({
          title: "Connection Test Failed",
          description: data.error?.message || "Failed to connect to database",
          variant: "destructive",
        })
      } else {
        setTestResult({ success: true, latency: data.latency })
        toast({
          title: "Connection Test Successful",
          description: `Database connection is healthy (${data.latency}ms)`,
        })
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to test connection"
      setTestResult({ success: false, error: errorMessage })
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsTesting(false)
    }
  }

  // Load status on mount
  useState(() => {
    loadStatus()
  })

  const getConnectionStatusBadge = (connectionStatus: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className: string; icon: any }> = {
      connected: {
        variant: "default",
        className: "bg-green-100 text-green-800 hover:bg-green-100",
        icon: CheckCircle2,
      },
      active: {
        variant: "default",
        className: "bg-green-100 text-green-800 hover:bg-green-100",
        icon: CheckCircle2,
      },
      provisioning: {
        variant: "secondary",
        className: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
        icon: Loader2,
      },
      migrating: {
        variant: "secondary",
        className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
        icon: Activity,
      },
      error: {
        variant: "destructive",
        className: "bg-red-100 text-red-800 hover:bg-red-100",
        icon: XCircle,
      },
    }

    const config = statusConfig[connectionStatus] || statusConfig.error
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className={config.className}>
        <Icon className="h-3 w-3 mr-1" />
        {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1)}
      </Badge>
    )
  }

  const getHealthStatusBadge = (healthStatus: string | null) => {
    if (!healthStatus) return null

    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
      healthy: { variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
      degraded: { variant: "secondary", className: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100" },
      down: { variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
    }

    const config = statusConfig[healthStatus] || statusConfig.degraded

    return (
      <Badge variant={config.variant} className={config.className}>
        {healthStatus.charAt(0).toUpperCase() + healthStatus.slice(1)}
      </Badge>
    )
  }

  if (isLoading && !status) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Status
          </CardTitle>
          <CardDescription>Database configuration and health information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-secondary" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Status
            </CardTitle>
            <CardDescription>Database configuration and health information</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadStatus}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {status ? (
          <>
            {/* Deployment Model */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Server className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-[#1E3A5F]">Deployment Model</p>
                  <p className="text-xs text-muted-foreground">
                    {status.deploymentModel === "shared"
                      ? "Shared database with tenant ID filtering"
                      : "Isolated database instance"}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className={
                  status.deploymentModel === "isolated"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-teal-100 text-teal-800"
                }
              >
                {status.deploymentModel === "isolated" ? "Isolated" : "Shared"}
              </Badge>
            </div>

            {/* Connection Status */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-[#1E3A5F]">Connection Status</p>
                  <p className="text-xs text-muted-foreground">Current database connection state</p>
                </div>
              </div>
              {getConnectionStatusBadge(status.connectionStatus)}
            </div>

            {/* Shared Database Info */}
            {status.deploymentModel === "shared" && status.isolationMethod && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">Isolation Method</p>
                    <p className="text-xs text-blue-700 mt-1">
                      Data is isolated using tenant ID filtering. All queries automatically include tenant-specific filters.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Isolated Database Instance Details */}
            {status.deploymentModel === "isolated" && status.databaseInstance && (
              <div className="space-y-3 pt-2 border-t">
                <h4 className="text-sm font-semibold text-[#1E3A5F]">Database Instance Details</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Host</p>
                    <p className="text-sm font-medium text-[#1E3A5F] font-mono">
                      {status.databaseInstance.host}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Port</p>
                    <p className="text-sm font-medium text-[#1E3A5F] font-mono">
                      {status.databaseInstance.port}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Database</p>
                    <p className="text-sm font-medium text-[#1E3A5F] font-mono">
                      {status.databaseInstance.database}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <div className="mt-1">
                      {getConnectionStatusBadge(status.databaseInstance.status)}
                    </div>
                  </div>
                </div>

                {/* Health Status */}
                {status.databaseInstance.healthStatus && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <p className="text-xs text-muted-foreground">Health Status</p>
                      {status.databaseInstance.lastHealthCheck && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Last checked: {(() => {
                            try {
                              const date = new Date(status.databaseInstance.lastHealthCheck);
                              return isNaN(date.getTime()) ? 'Invalid date' : format(date, "PPp");
                            } catch (error) {
                              return 'Invalid date';
                            }
                          })()}
                        </p>
                      )}
                    </div>
                    {getHealthStatusBadge(status.databaseInstance.healthStatus)}
                  </div>
                )}

                {/* Connection Pool */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-muted-foreground">Max Connections</p>
                    <p className="text-sm font-medium text-[#1E3A5F]">
                      {status.databaseInstance.maxConnections}
                    </p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-muted-foreground">Min Connections</p>
                    <p className="text-sm font-medium text-[#1E3A5F]">
                      {status.databaseInstance.minConnections}
                    </p>
                  </div>
                </div>

                {/* Provisioned Date */}
                <div className="p-2 bg-gray-50 rounded">
                  <p className="text-xs text-muted-foreground">Provisioned At</p>
                  <p className="text-sm font-medium text-[#1E3A5F]">
                    {(() => {
                      try {
                        const date = new Date(status.databaseInstance.provisionedAt);
                        return isNaN(date.getTime()) ? 'Invalid date' : format(date, "PPpp");
                      } catch (error) {
                        return 'Invalid date';
                      }
                    })()}
                  </p>
                </div>
              </div>
            )}

            {/* Error State */}
            {status.error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{status.error}</AlertDescription>
              </Alert>
            )}

            {/* Actions */}
            <div className="pt-2 border-t space-y-2">
              <Button
                onClick={testConnection}
                disabled={isTesting}
                variant="outline"
                className="w-full"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Testing Connection...
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4 mr-2" />
                    Test Connection
                  </>
                )}
              </Button>

              {/* Migration Button (only for shared deployment) */}
              {status.deploymentModel === "shared" && (
                <Button
                  onClick={() => setIsMigrationDialogOpen(true)}
                  variant="outline"
                  className="w-full"
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Migrate to Isolated Deployment
                </Button>
              )}

              {/* Test Result */}
              {testResult && (
                <Alert
                  variant={testResult.success ? "default" : "destructive"}
                  className={`mt-3 ${testResult.success ? "border-green-200 bg-green-50" : ""}`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  <AlertDescription>
                    {testResult.success ? (
                      <span className="text-green-800">
                        Connection successful! Latency: {testResult.latency}ms
                      </span>
                    ) : (
                      <span>{testResult.error}</span>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </>
        ) : (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">Failed to load database status</p>
            <Button variant="outline" size="sm" onClick={loadStatus} className="mt-2">
              Retry
            </Button>
          </div>
        )}
      </CardContent>

      {/* Migration Dialog */}
      <DatabaseMigrationDialog
        open={isMigrationDialogOpen}
        onOpenChange={setIsMigrationDialogOpen}
        tenantId={tenantId}
        tenantName={tenantName}
        currentStrategy={status?.deploymentModel || deploymentModel}
        onSuccess={() => {
          loadStatus()
          setIsMigrationDialogOpen(false)
        }}
      />
    </Card>
  )
}

