"use client"

import { useState, useEffect } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui"
import { Button } from "@/components/ui"
import { Loader2, Package, CheckCircle, XCircle, AlertCircle, TrendingUp, Activity } from "lucide-react"
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316']

interface CategoryStat {
  category: string
  templateCount: number
  assignmentCount: number
  activeInstances: number
  inactiveInstances: number
  errorInstances: number
  totalInstances: number
}

interface IntegrationAnalytics {
  statistics: CategoryStat[]
  totals: {
    templates: number
    assignments: number
    activeInstances: number
    inactiveInstances: number
    errorInstances: number
    totalInstances: number
  }
}

interface UsageStat {
  provider: string
  requestCount: number
  successCount: number
  errorCount: number
  avgLatency: number
  errorRate: number
}

interface UsageAnalytics {
  usage: UsageStat[]
  totals: {
    requestCount: number
    successCount: number
    errorCount: number
    avgLatency: number
    overallErrorRate: number
  }
}

function IntegrationAnalyticsPage() {
  const [timeRange, setTimeRange] = useState<number>(30)
  const [analytics, setAnalytics] = useState<IntegrationAnalytics | null>(null)
  const [usageAnalytics, setUsageAnalytics] = useState<UsageAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    setIsLoading(true)
    setIsError(false)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - timeRange)

      const [analyticsRes, usageRes] = await Promise.all([
        fetch(`/api/analytics/integrations?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`),
        fetch(`/api/analytics/integrations/usage?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`)
      ])

      if (!analyticsRes.ok || !usageRes.ok) {
        throw new Error('Failed to fetch analytics')
      }

      const analyticsData = await analyticsRes.json()
      const usageData = await usageRes.json()

      setAnalytics(analyticsData)
      setUsageAnalytics(usageData)
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setIsError(true)
    } finally {
      setIsLoading(false)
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

  if (isError || !analytics || !usageAnalytics) {
    return (
      <SuperAdminLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Failed to load analytics data. Please try again.</p>
          <Button onClick={fetchAnalytics} className="mt-4">
            Retry
          </Button>
        </div>
      </SuperAdminLayout>
    )
  }

  // Prepare chart data
  const categoryChartData = analytics.statistics.map((stat) => ({
    name: stat.category.toUpperCase(),
    assignments: stat.assignmentCount,
    instances: stat.totalInstances,
  }))

  const statusDistributionData = [
    { name: 'Active', value: analytics.totals.activeInstances, color: '#10B981' },
    { name: 'Inactive', value: analytics.totals.inactiveInstances, color: '#F59E0B' },
    { name: 'Error', value: analytics.totals.errorInstances, color: '#EF4444' },
  ].filter(item => item.value > 0)

  const topIntegrations = usageAnalytics.usage.slice(0, 10)

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Analytics</h1>
            <p className="text-muted-foreground">Monitor integration usage and performance across the platform</p>
          </div>
          <Select value={timeRange.toString()} onValueChange={(value: string) => setTimeRange(parseInt(value))}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="60">Last 60 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Templates</CardTitle>
              <Package className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#1E3A5F]">
                {analytics.totals.templates}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {analytics.totals.assignments} assignments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Instances</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {analytics.totals.activeInstances}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {analytics.totals.totalInstances > 0
                  ? Math.round((analytics.totals.activeInstances / analytics.totals.totalInstances) * 100)
                  : 0}% of total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Error Instances</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {analytics.totals.errorInstances}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {analytics.totals.totalInstances > 0
                  ? Math.round((analytics.totals.errorInstances / analytics.totals.totalInstances) * 100)
                  : 0}% error rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Latency</CardTitle>
              <Activity className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#1E3A5F]">
                {usageAnalytics.totals.avgLatency}ms
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {usageAnalytics.totals.requestCount.toLocaleString()} requests
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="category" className="space-y-4">
          <TabsList>
            <TabsTrigger value="category">By Category</TabsTrigger>
            <TabsTrigger value="status">Status Distribution</TabsTrigger>
            <TabsTrigger value="usage">Top Integrations</TabsTrigger>
          </TabsList>

          {/* Assignments by Category */}
          <TabsContent value="category" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Assignments by Category</CardTitle>
                <CardDescription>
                  Integration assignments and instances grouped by category
                </CardDescription>
              </CardHeader>
              <CardContent>
                {categoryChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={categoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="name"
                        stroke="#64748B"
                        style={{ fontSize: '12px' }}
                      />
                      <YAxis
                        stroke="#64748B"
                        style={{ fontSize: '12px' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px'
                        }}
                      />
                      <Legend />
                      <Bar dataKey="assignments" fill="#3B82F6" name="Assignments" />
                      <Bar dataKey="instances" fill="#10B981" name="Instances" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                    No category data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Category Details */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {analytics.statistics.map((stat, index) => (
                <Card key={stat.category}>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      {stat.category.toUpperCase()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Templates:</span>
                        <span className="font-medium text-[#1E3A5F]">{stat.templateCount}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Assignments:</span>
                        <span className="font-medium text-[#1E3A5F]">{stat.assignmentCount}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-green-600">Active:</span>
                        <span className="font-medium text-green-600">{stat.activeInstances}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-yellow-600">Inactive:</span>
                        <span className="font-medium text-yellow-600">{stat.inactiveInstances}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-red-600">Error:</span>
                        <span className="font-medium text-red-600">{stat.errorInstances}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Status Distribution */}
          <TabsContent value="status" className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-[#1E3A5F]">Instance Status Distribution</CardTitle>
                  <CardDescription>
                    Breakdown of integration instances by status
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {statusDistributionData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                      <PieChart>
                        <Pie
                          data={statusDistributionData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {statusDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      No status data available
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-[#1E3A5F]">Status Summary</CardTitle>
                  <CardDescription>
                    Detailed breakdown of instance statuses
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-8 w-8 text-green-600" />
                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F]">Active Instances</p>
                          <p className="text-xs text-muted-foreground">Fully operational</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">{analytics.totals.activeInstances}</p>
                        <p className="text-xs text-muted-foreground">
                          {analytics.totals.totalInstances > 0
                            ? Math.round((analytics.totals.activeInstances / analytics.totals.totalInstances) * 100)
                            : 0}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pb-4 border-b">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="h-8 w-8 text-yellow-600" />
                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F]">Inactive Instances</p>
                          <p className="text-xs text-muted-foreground">Not currently in use</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-yellow-600">{analytics.totals.inactiveInstances}</p>
                        <p className="text-xs text-muted-foreground">
                          {analytics.totals.totalInstances > 0
                            ? Math.round((analytics.totals.inactiveInstances / analytics.totals.totalInstances) * 100)
                            : 0}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <XCircle className="h-8 w-8 text-red-600" />
                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F]">Error Instances</p>
                          <p className="text-xs text-muted-foreground">Experiencing issues</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-red-600">{analytics.totals.errorInstances}</p>
                        <p className="text-xs text-muted-foreground">
                          {analytics.totals.totalInstances > 0
                            ? Math.round((analytics.totals.errorInstances / analytics.totals.totalInstances) * 100)
                            : 0}%
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Top Integrations by Usage */}
          <TabsContent value="usage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Top Integrations by Usage</CardTitle>
                <CardDescription>
                  Most frequently used integration providers
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topIntegrations.length > 0 ? (
                  <div className="space-y-4">
                    {topIntegrations.map((integration, index) => (
                      <div key={integration.provider} className="flex items-center justify-between pb-3 border-b last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-bold text-sm">
                            {index + 1}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#1E3A5F]">{integration.provider}</p>
                            <p className="text-xs text-muted-foreground">
                              {integration.requestCount.toLocaleString()} requests • {integration.avgLatency}ms avg
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-[#1E3A5F]">
                            {integration.errorRate.toFixed(1)}% error
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {integration.successCount.toLocaleString()} success
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                    No usage data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(IntegrationAnalyticsPage)

