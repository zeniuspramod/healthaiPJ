"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Button } from "@/components/ui"
import {
  Database,
  Server,
  Activity,
  HardDrive,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react"
import { useState, useEffect } from "react"
import { useToast } from "@/components/ui"
import { format } from "date-fns"
import Link from "next/link"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

interface DatabaseStatistics {
  tenantCounts: {
    total: number
    shared: number
    dedicated: number
  }
  databaseInstances: {
    total: number
    byStatus: Record<string, number>
    byHealth: Record<string, number>
  }
  resourceUsage: {
    totalMaxConnections: number
    averageConnectionsPerInstance: number
  }
  instances: Array<{
    id: string
    tenantId: string
    tenantName: string
    host: string
    port: number
    database: string
    status: string
    healthStatus: string | null
    provisionedAt: string
    lastHealthCheck: string | null
    maxConnections: number
    minConnections: number
  }>
}

function DatabaseStatisticsPage() {
  const { toast } = useToast()
  const [statistics, setStatistics] = useState<DatabaseStatistics | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadStatistics = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/database-statistics")
      if (!response.ok) {
        throw new Error("Failed to load database statistics")
      }
      const data = await response.json()
      setStatistics(data)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load statistics",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadStatistics()
  }, [])

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<
      string,
      { variant: "default" | "secondary" | "destructive" | "outline"; className: string; icon: any }
    > = {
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

    const config = statusConfig[status] || statusConfig.error
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className={config.className}>
        <Icon className="h-3 w-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getHealthBadge = (health: string | null) => {
    if (!health) {
      return (
        <Badge variant="outline" className="bg-gray-100 text-gray-800">
          Unknown
        </Badge>
      )
    }

    const healthConfig: Record<
      string,
      { variant: "default" | "secondary" | "destructive" | "outline"; className: string }
    > = {
      healthy: { variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
      degraded: { variant: "secondary", className: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100" },
      down: { variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
    }

    const config = healthConfig[health] || healthConfig.degraded

    return (
      <Badge variant={config.variant} className={config.className}>
        {health.charAt(0).toUpperCase() + health.slice(1)}
      </Badge>
    )
  }

  if (isLoading) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      </SuperAdminLayout>
    )
  }

  if (!statistics) {
    return (
      <SuperAdminLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Failed to load database statistics</p>
          <Button variant="outline" onClick={loadStatistics} className="mt-4">
            Retry
          </Button>
        </div>
      </SuperAdminLayout>
    )
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Database Statistics</h1>
            <p className="text-muted-foreground mt-1">
              Overview of database instances and resource usage across all tenants
            </p>
          </div>
          <Button variant="outline" onClick={loadStatistics} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Overview Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Tenants</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {statistics.tenantCounts.total}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">All organizations</p>
                </div>
                <Database className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Shared Database</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {statistics.tenantCounts.shared}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {((statistics.tenantCounts.shared / statistics.tenantCounts.total) * 100).toFixed(1)}% of
                    total
                  </p>
                </div>
                <Server className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dedicated Databases
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {statistics.tenantCounts.dedicated}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {((statistics.tenantCounts.dedicated / statistics.tenantCounts.total) * 100).toFixed(1)}% of
                    total
                  </p>
                </div>
                <HardDrive className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Connections
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {statistics.resourceUsage.totalMaxConnections}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Avg {statistics.resourceUsage.averageConnectionsPerInstance} per instance
                  </p>
                </div>
                <Activity className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Instance Status Distribution */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Instance Status</CardTitle>
              <CardDescription>Distribution of database instances by status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(statistics.databaseInstances.byStatus).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getStatusBadge(status)}
                      <span className="text-sm text-muted-foreground capitalize">{status}</span>
                    </div>
                    <span className="text-sm font-medium text-[#1E3A5F]">{count}</span>
                  </div>
                ))}
                {Object.keys(statistics.databaseInstances.byStatus).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No dedicated database instances
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Health Status</CardTitle>
              <CardDescription>Distribution of database instances by health</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(statistics.databaseInstances.byHealth).map(([health, count]) => (
                  <div key={health} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getHealthBadge(health)}
                      <span className="text-sm text-muted-foreground capitalize">{health}</span>
                    </div>
                    <span className="text-sm font-medium text-[#1E3A5F]">{count}</span>
                  </div>
                ))}
                {Object.keys(statistics.databaseInstances.byHealth).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No health data available
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Database Instances List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Dedicated Database Instances</CardTitle>
            <CardDescription>
              List of all dedicated database instances ({statistics.instances.length} total)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {statistics.instances.length > 0 ? (
              <div className="space-y-3">
                {statistics.instances.map((instance) => (
                  <div
                    key={instance.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/super-admin/tenants/${instance.tenantId}`}
                          className="font-medium text-[#1E3A5F] hover:text-secondary transition-colors"
                        >
                          {instance.tenantName}
                        </Link>
                        {getStatusBadge(instance.status)}
                        {getHealthBadge(instance.healthStatus)}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground text-xs">Host</p>
                          <p className="font-mono text-[#1E3A5F]">{instance.host}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Database</p>
                          <p className="font-mono text-[#1E3A5F]">{instance.database}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Connections</p>
                          <p className="text-[#1E3A5F]">
                            {instance.minConnections} - {instance.maxConnections}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Provisioned</p>
                          <p className="text-[#1E3A5F]">
                            {format(new Date(instance.provisionedAt), "MMM d, yyyy")}
                          </p>
                        </div>
                      </div>
                      {instance.lastHealthCheck && (
                        <p className="text-xs text-muted-foreground">
                          Last health check: {format(new Date(instance.lastHealthCheck), "PPp")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Database className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No dedicated database instances</p>
                <p className="text-xs text-muted-foreground mt-1">
                  All tenants are using the shared database
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(DatabaseStatisticsPage)

