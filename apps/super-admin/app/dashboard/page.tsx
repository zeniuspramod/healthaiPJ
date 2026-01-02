'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import { Card, CardContent, CardHeader, CardTitle, Button } from "@healthai/ui"
import { KPICard } from '@/components/analytics/dashboard/kpi-card'
import { RevenueTrendChart } from '@/components/analytics/charts/revenue-trend-chart'
import { TenantGrowthChart } from '@/components/analytics/charts/tenant-growth-chart'
import { SubscriptionDistributionChart } from '@/components/analytics/charts/subscription-distribution-chart'
import { ActivityFeed } from '@/components/analytics/dashboard/activity-feed'
import { useAnalyticsData } from '@/lib/hooks/use-analytics-data'
import { Users, Building2, CreditCard, Shield, Activity, Zap, RefreshCw, Globe } from 'lucide-react'

interface DashboardMetrics {
  totalTenants: {
    value: number
    change: number
    trend: 'up' | 'down' | 'stable'
  }
  activeSubscriptions: {
    value: number
    change: number
    trend: 'up' | 'down' | 'stable'
    expiringSoon: number
  }
  platformRevenue: {
    mrr: number
    arr: number
    change: number
    trend: 'up' | 'down' | 'stable'
  }
  systemHealth: {
    score: number
    status: 'healthy' | 'warning' | 'critical'
    activeIntegrations: number
    securityEvents: number
  }
  licenseUtilization: {
    assigned: number
    active: number
    utilizationRate: number
  }
  platformIntegrations: {
    total: number
    active: number
    healthy: number
    degraded: number
  }
}

export default function DashboardPage() {
  const { data, loading, error, isRefreshing, refetch } = useAnalyticsData<{
    metrics: DashboardMetrics
    timestamp: string
  }>('/api/analytics/dashboard/overview')

  // Chart data hooks
  const { data: revenueTrendData, loading: revenueTrendLoading } = useAnalyticsData<{
    data: Array<{ period: string; mrr: number; newRevenue: number; churn: number }>
    summary: { totalMRR: number; growth: number; averageMRR: number }
  }>('/api/analytics/dashboard/revenue-trend?months=6')

  const { data: tenantGrowthData, loading: tenantGrowthLoading } = useAnalyticsData<{
    data: Array<{ period: string; newTenants: number; totalActive: number }>
    summary: { totalTenants: number; growthRate: number; churnRate: number }
  }>('/api/analytics/dashboard/tenant-growth?months=6')

  const { data: subscriptionDistData, loading: subscriptionDistLoading } = useAnalyticsData<{
    byPlan: Array<{ name: string; value: number; percentage: number }>
    byBillingCycle: Array<{ name: string; value: number; percentage: number }>
    total: number
  }>('/api/analytics/dashboard/subscription-distribution')

  const { data: activityData, loading: activityLoading } = useAnalyticsData<
    Array<{
      id: string
      type: string
      description: string
      adminName: string
      timestamp: string
      severity: 'info' | 'warning' | 'high'
    }>
  >('/api/analytics/dashboard/recent-activity?limit=10')

  const metrics = data?.metrics

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Super Admin Dashboard</h1>
            <p className="text-muted-foreground">Platform overview and key metrics</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            disabled={isRefreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Primary Metrics Row */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Total Tenants"
            value={metrics?.totalTenants.value ?? 0}
            change={metrics?.totalTenants.change}
            trend={metrics?.totalTenants.trend}
            icon={Building2}
            iconColor="text-blue-600"
            iconBgColor="bg-blue-50"
            loading={loading}
          />

          <KPICard
            title="Active Subscriptions"
            value={metrics?.activeSubscriptions.value ?? 0}
            change={metrics?.activeSubscriptions.change}
            trend={metrics?.activeSubscriptions.trend}
            icon={CreditCard}
            iconColor="text-purple-600"
            iconBgColor="bg-purple-50"
            loading={loading}
          />

          <KPICard
            title="Monthly Recurring Revenue"
            value={metrics ? formatCurrency(metrics.platformRevenue.mrr) : '$0'}
            change={metrics?.platformRevenue.change}
            trend={metrics?.platformRevenue.trend}
            icon={Activity}
            iconColor="text-green-600"
            iconBgColor="bg-green-50"
            loading={loading}
          />

          <KPICard
            title="System Health"
            value={metrics ? `${metrics.systemHealth.score}%` : '0%'}
            icon={Shield}
            iconColor={
              metrics?.systemHealth.status === 'healthy'
                ? 'text-green-600'
                : metrics?.systemHealth.status === 'warning'
                  ? 'text-yellow-600'
                  : 'text-red-600'
            }
            iconBgColor={
              metrics?.systemHealth.status === 'healthy'
                ? 'bg-green-50'
                : metrics?.systemHealth.status === 'warning'
                  ? 'bg-yellow-50'
                  : 'bg-red-50'
            }
            loading={loading}
          />
        </div>

        {/* Secondary Metrics Row */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <KPICard
            title="License Utilization"
            value={metrics ? `${metrics.licenseUtilization.utilizationRate}%` : '0%'}
            icon={Shield}
            iconColor="text-orange-600"
            iconBgColor="bg-orange-50"
            loading={loading}
          />

          <KPICard
            title="Platform Integrations"
            value={metrics?.platformIntegrations.active ?? 0}
            icon={Zap}
            iconColor="text-indigo-600"
            iconBgColor="bg-indigo-50"
            loading={loading}
          />

          <KPICard
            title="Expiring Soon"
            value={metrics?.activeSubscriptions.expiringSoon ?? 0}
            icon={Users}
            iconColor="text-amber-600"
            iconBgColor="bg-amber-50"
            loading={loading}
          />
        </div>

        {/* Charts Section */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Revenue Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <RevenueTrendChart
                data={revenueTrendData?.data || []}
                loading={revenueTrendLoading}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Tenant Growth</CardTitle>
            </CardHeader>
            <CardContent>
              <TenantGrowthChart
                data={tenantGrowthData?.data || []}
                loading={tenantGrowthLoading}
              />
            </CardContent>
          </Card>
        </div>

        {/* Additional Visualizations */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Subscription Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <SubscriptionDistributionChart
                data={subscriptionDistData?.byPlan || []}
                loading={subscriptionDistLoading}
                title="By Plan"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed
                events={activityData || []}
                loading={activityLoading}
              />
            </CardContent>
          </Card>
        </div>

        {/* Error Display */}
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">
                Failed to load analytics data. Please try refreshing the page.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Last Updated */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {isRefreshing && 'Refreshing data...'}
          </span>
          {data?.timestamp && (
            <span>
              Last updated: {new Date(data.timestamp).toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </SuperAdminLayout>
  )
}

