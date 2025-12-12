"use client"

import { use, useState, useEffect } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui"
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
  const [cleanupStatus, setCleanupStatus] = useState<{
    state: 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck'
    issueCount: number
    priority: 'low' | 'medium' | 'high' | 'critical'
  } | null>(null)

  // Load cleanup status when tenant is loaded
  useEffect(() => {
    if (tenant) {
      loadCleanupStatus()
    }
  }, [tenant])

  const loadCleanupStatus = async () => {
    try {
      const response = await fetch('/api/tenants/cleanup-candidates')
      if (response.ok) {
        const data = await response.json()
        const candidates = data.data || []
        const tenantCandidate = candidates.find((c: any) => c.tenantId === id)
        
        if (tenantCandidate) {
          const priority = calculateCleanupPriority(tenantCandidate.issues, new Date(tenantCandidate.detectedAt))
          setCleanupStatus({
            state: tenantCandidate.state,
            issueCount: tenantCandidate.issues.length,
            priority
          })
        } else {
          setCleanupStatus({
            state: 'clean',
            issueCount: 0,
            priority: 'low'
          })
        }
      } else {
        throw new Error('Failed to fetch cleanup candidates')
      }
    } catch (error) {
      console.error('Failed to load cleanup status:', error)
      setCleanupStatus({
        state: 'clean',
        issueCount: 0,
        priority: 'low'
      })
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

  const getCleanupStatusBadge = () => {
    if (!cleanupStatus || cleanupStatus.state === 'clean') {
      return (
        <Badge className="bg-green-100 text-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Clean
        </Badge>
      )
    }

    const variants: Record<string, { className: string; icon: any }> = {
      partial: { className: 'bg-yellow-100 text-yellow-800', icon: Clock },
      orphaned: { className: 'bg-orange-100 text-orange-800', icon: AlertTriangle },
      failed: { className: 'bg-red-100 text-red-800', icon: XCircle },
      stuck: { className: 'bg-purple-100 text-purple-800', icon: AlertCircle },
    }
    
    const variant = variants[cleanupStatus.state] || variants.failed
    const Icon = variant.icon
    
    return (
      <Badge className={variant.className}>
        <Icon className="h-3 w-3 mr-1" />
        {cleanupStatus.state.charAt(0).toUpperCase() + cleanupStatus.state.slice(1)}
        {cleanupStatus.issueCount > 0 && (
          <span className="ml-1 text-xs">({cleanupStatus.issueCount})</span>
        )}
      </Badge>
    )
  }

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
                {cleanupStatus && (
                  <div className="flex items-center gap-1">
                    <Wrench className="h-4 w-4 text-muted-foreground" />
                    {getCleanupStatusBadge()}
                  </div>
                )}
              </div>
              <p className="text-muted-foreground">Tenant ID: {tenant.id}</p>
            </div>
          </div>
          <TenantStatusManager tenant={tenant} onStatusChange={mutate} />
        </div>

        {/* Overview Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {tenant.metrics?.activeUsers || 0} / {tenant.currentUserCount || 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {(tenant.maxUsers || 0) - (tenant.currentUserCount || 0)} seats available
                  </p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Subscription Plan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {tenant.subscriptions?.[0]?.planName || "No Plan"}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tenant.subscriptions?.[0]?.billingCycle ? 
                      `${tenant.subscriptions[0].billingCycle.charAt(0).toUpperCase() + tenant.subscriptions[0].billingCycle.slice(1)} billing` : 
                      "No active subscription"}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Database Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {tenant.deploymentModel === "isolated" ? "Isolated" : "Shared"}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tenant.databaseInstance?.status || "Active"}
                  </p>
                </div>
                <HardDrive className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Storage Used</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-[#1E3A5F]">
                    {tenant.metrics?.storageUsedMB?.toFixed(0) || 0} MB
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    of {tenant.storageQuotaMB || 0} MB quota
                  </p>
                </div>
                <Zap className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Interface */}
        <TenantDetailsTabs tenant={tenant} onRefresh={mutate} />
      </div>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(TenantDetailsPage)
