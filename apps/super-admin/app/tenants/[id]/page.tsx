"use client"

import { use, useState, useEffect } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui"
import {
  Users,
  HardDrive,
  Zap,
  Calendar,
  Loader2,
  ArrowLeft,
} from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { TenantStatusManager } from "@/components/super-admin/tenant-status-manager"
import { TenantDetailsTabs } from "@/components/super-admin/tenant-details-tabs"
import { SeedDataButton } from "@/components/super-admin/seed-data-button"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"
import { useTenant } from "@/lib/hooks"
import { AlertTriangle, CheckCircle, Clock, XCircle, AlertCircle, Wrench } from "lucide-react"

interface TenantDetailsPageProps {
  params: Promise<{
    id: string
  }>
}

function TenantDetailsPage({ params }: TenantDetailsPageProps) {
  const { id } = use(params)
  const { tenant, isLoading, isError, mutate } = useTenant(id)
  // Cleanup logic removed as per user request to declutter

  // Safe date formatter
  const safeFormat = (date: any, formatStr: string) => {
    if (!date) return "N/A"
    try {
      const dateObj = new Date(date)
      if (isNaN(dateObj.getTime())) return "Invalid Date"
      return format(dateObj, formatStr)
    } catch {
      return "Invalid Date"
    }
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

  if (isError || !tenant) {
    return (
      <SuperAdminLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Failed to load tenant details. Please try again.</p>
          <Link href="/tenants">
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tenants
            </Button>
          </Link>
        </div>
      </SuperAdminLayout>
    )
  }

  const getStatusBadge = (status: string) => {
    if (!status) return null
    const variants: Record<string, string> = {
      active: "bg-green-100 text-green-800",
      trial: "bg-yellow-100 text-yellow-800",
      suspended: "bg-red-100 text-red-800",
      deactivated: "bg-gray-100 text-gray-800",
    }
    return (
      <Badge className={variants[status] || variants.active}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    if (!type) return null
    const colors: Record<string, string> = {
      hospital: "bg-blue-100 text-blue-800",
      clinic: "bg-purple-100 text-purple-800",
      practice: "bg-indigo-100 text-indigo-800",
    }
    return (
      <Badge className={colors[type] || "bg-gray-100 text-gray-800"}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    )
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/tenants">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-[#1E3A5F]">{tenant.name}</h1>
                {getStatusBadge(tenant.status)}
                {getTypeBadge(tenant.type)}
                {tenant.deploymentModel && (
                  <Badge className={tenant.deploymentModel === "isolated" ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"}>
                    {tenant.deploymentModel === "isolated" ? "Isolated DB" : "Shared DB"}
                  </Badge>
                )}
                {/* Cleanup badge removed */}
              </div>
              <p className="text-muted-foreground">Tenant ID: {tenant.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {tenant.type === 'diagnostic_center' && (
              <SeedDataButton tenantId={tenant.id} />
            )}
            <TenantStatusManager tenant={tenant} onStatusChange={mutate} />
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">
                    {tenant.metrics?.totalUsers || tenant.currentUserCount || 0} / {tenant.maxUsers || 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {(tenant.maxUsers || 0) - (tenant.metrics?.totalUsers || tenant.currentUserCount || 0)} seats available
                  </p>
                </div>
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Subscription Plan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">
                    {tenant.subscriptions?.[0]?.planName || "No Plan"}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tenant.subscriptions?.[0]?.billingCycle ?
                      `${tenant.subscriptions[0].billingCycle.charAt(0).toUpperCase() + tenant.subscriptions[0].billingCycle.slice(1)} billing` :
                      "No active subscription"}
                  </p>
                </div>
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Database Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">
                    {tenant.deploymentModel === "isolated" ? "Isolated" : "Shared"}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tenant.databaseInstance?.status || "Active"}
                  </p>
                </div>
                <HardDrive className="h-6 w-6 text-green-600" />
              </div>
            </CardContent>
          </Card>


          {/* File Storage Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">File Storage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">
                    {tenant.metrics?.storageUsedMB?.toFixed(0) || 0} MB
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    of {tenant.storageQuotaMB || 0} MB quota
                  </p>
                </div>
                <Zap className="h-6 w-6 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          {/* DB Storage Card (Dynamic) */}
          <DBStorageCard tenantId={tenant.id} />
        </div>

        {/* Tabbed Interface */}
        <TenantDetailsTabs tenant={tenant} onRefresh={mutate} />
      </div>
    </SuperAdminLayout>
  )
}


function DBStorageCard({ tenantId }: { tenantId: string }) {
  const [dbSize, setDbSize] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDBHealth() {
      try {
        const res = await fetch(`/api/tenants/${tenantId}/database/health`)
        if (res.ok) {
          const data = await res.json()
          if (data.healthMetrics?.databaseSizeMB) {
            setDbSize(data.healthMetrics.databaseSizeMB)
          }
        }
      } catch (e) {
        console.error("Failed to fetch DB health", e)
      } finally {
        setLoading(false)
      }
    }
    fetchDBHealth()
  }, [tenantId])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">DB Storage</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-bold text-[#1E3A5F]">
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <>
                  {dbSize ? (dbSize >= 1024 ? `${(dbSize / 1024).toFixed(1)} GB` : `${dbSize} MB`) : "0 MB"}
                </>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Database size
            </p>
          </div>
          <HardDrive className="h-6 w-6 text-blue-600" />
        </div>
      </CardContent>
    </Card>
  )
}

export default withSuperAdminPage(TenantDetailsPage)
