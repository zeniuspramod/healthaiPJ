"use client"

import { useState, useEffect } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui"
import { Badge } from "@/components/ui"
import { Loader2, Activity, TrendingUp, TrendingDown, Calendar, Filter, RefreshCw } from "lucide-react"
import {
  BarChart,
  Bar,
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

interface Tenant {
  id: string
  name: string
}

function IntegrationUsageDetailsPage() {
  const [usageAnalytics, setUsageAnalytics] = useState<UsageAnalytics | null>(null)
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  const [filters, setFilters] = useState({
    tenantId: "",
    startDate: "",
    endDate: "",
  })

  useEffect(() => {
    fetchTenants()
    fetchUsageAnalytics()
  }, [])

  useEffect(() => {
    if (filters.startDate || filters.endDate || filters.tenantId) {
      fetchUsageAnalytics()
    }
  }, [filters])

  const fetchTenants = async () => {
    try {
      const response = await fetch('/api/tenants')
      if (!response.ok) throw new Error('Failed to fetch tenants')
      const data = await response.json()
      setTenants(data.tenants || [])
    } catch (error) {
      console.error('Error fetching tenants:', error)
    }
  }

  const fetchUsageAnalytics = async () => {
    setIsLoading(true)
    setIsError(false)
    try {
      const params = new URLSearchParams()
      if (filters.tenantId) params.append('tenantId', filters.tenantId)
      if (filters.startDate) params.append('startDate', new Date(filters.startDate).toISOString())
      if (filters.endDate) params.append('endDate', new Date(filters.endDate).toISOString())

      const response = await fetch(`/api/analytics/integrations/usage?${params}`)
      if (!response.ok) throw new Error('Failed to fetch usage analytics')

      const data = await response.json()
      setUsageAnalytics(data)
    } catch (error) {
      console.error('Error fetching usage analytics:', error)
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => {
    setFilters({
      tenantId: "",
      startDate: "",
      endDate: "",
    })
  }

  const getErrorRateBadge = (errorRate: number) => {
    if (errorRate === 0) {
      return <Badge className="bg-green-100 text-green-800">0% Error</Badge>
    } else if (errorRate < 5) {
      return <Badge className="bg-yellow-100 text-yellow-800">{errorRate.toFixed(1)}% Error</Badge>
    } else {
      return <Badge className="bg-red-100 text-red-800">{errorRate.toFixed(1)}% Error</Badge>
    }
  }

  const getLatencyBadge = (latency: number) => {
    if (latency < 100) {
      return <Badge className="bg-green-100 text-green-800">{latency}ms</Badge>
    } else if (latency < 500) {
      return <Badge className="bg-yellow-100 text-yellow-800">{latency}ms</Badge>
    } else {
      return <Badge className="bg-red-100 text-red-800">{latency}ms</Badge>
    }
  }

  if (isLoading && !usageAnalytics) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      </SuperAdminLayout>
    )
  }

  if (isError || !usageAnalytics) {
    return (
      <SuperAdminLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Failed to load usage analytics. Please try again.</p>
          <Button onClick={fetchUsageAnalytics} className="mt-4">
            Retry
          </Button>
        </div>
      </SuperAdminLayout>
    )
  }

  // Prepare chart data
  const requestChartData = usageAnalytics.usage.slice(0, 10).map((stat) => ({
    provider: stat.provider,
    requests: stat.requestCount,
    success: stat.successCount,
    errors: stat.errorCount,
  }))

  const errorRateChartData = usageAnalytics.usage.slice(0, 10).map((stat) => ({
    provider: stat.provider,
    errorRate: stat.errorRate,
  }))

  const latencyChartData = usageAnalytics.usage.slice(0, 10).map((stat) => ({
    provider: stat.provider,
    latency: stat.avgLatency,
  }))

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Usage Details</h1>
            <p className="text-muted-foreground">
              Detailed usage statistics and performance metrics
            </p>
          </div>
          <Button
            onClick={fetchUsageAnalytics}
            disabled={isLoading}
            variant="outline"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Refreshing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </>
            )}
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="tenant">Tenant</Label>
                <Select
                  value={filters.tenantId || "all"}
                  onValueChange={(value: string) => handleFilterChange("tenantId", value === "all" ? "" : value)}
                >
                  <SelectTrigger id="tenant">
                    <SelectValue placeholder="All tenants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All tenants</SelectItem>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => handleFilterChange("startDate", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange("endDate", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Requests</CardTitle>
              <Activity className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#1E3A5F]">
                {usageAnalytics.totals.requestCount.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {usageAnalytics.usage.length} providers
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {(100 - usageAnalytics.totals.overallErrorRate).toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {usageAnalytics.totals.successCount.toLocaleString()} successful
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Error Rate</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {usageAnalytics.totals.overallErrorRate.toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {usageAnalytics.totals.errorCount.toLocaleString()} errors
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
                Average response time
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Request Counts Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Request Counts by Provider</CardTitle>
            <CardDescription>
              Total requests, successes, and errors for top providers
            </CardDescription>
          </CardHeader>
          <CardContent>
            {requestChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={requestChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="provider"
                    stroke="#64748B"
                    style={{ fontSize: '12px' }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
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
                  <Bar dataKey="success" fill="#10B981" name="Success" stackId="a" />
                  <Bar dataKey="errors" fill="#EF4444" name="Errors" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                No request data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error Rates Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Error Rates by Provider</CardTitle>
            <CardDescription>
              Percentage of failed requests for each provider
            </CardDescription>
          </CardHeader>
          <CardContent>
            {errorRateChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={errorRateChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="provider"
                    stroke="#64748B"
                    style={{ fontSize: '12px' }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis
                    stroke="#64748B"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Error Rate (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px'
                    }}
                    formatter={(value: any) => [`${value}%`, 'Error Rate']}
                  />
                  <Bar dataKey="errorRate" fill="#EF4444" name="Error Rate %" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                No error rate data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Average Latency Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Average Latency by Provider</CardTitle>
            <CardDescription>
              Average response time in milliseconds
            </CardDescription>
          </CardHeader>
          <CardContent>
            {latencyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={latencyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="provider"
                    stroke="#64748B"
                    style={{ fontSize: '12px' }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis
                    stroke="#64748B"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px'
                    }}
                    formatter={(value: any) => [`${value}ms`, 'Avg Latency']}
                  />
                  <Bar dataKey="latency" fill="#8B5CF6" name="Avg Latency (ms)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                No latency data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detailed Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Detailed Usage Statistics</CardTitle>
            <CardDescription>
              Complete breakdown of usage metrics by provider
            </CardDescription>
          </CardHeader>
          <CardContent>
            {usageAnalytics.usage.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead>
                      <TableHead className="text-right">Total Requests</TableHead>
                      <TableHead className="text-right">Success</TableHead>
                      <TableHead className="text-right">Errors</TableHead>
                      <TableHead className="text-right">Error Rate</TableHead>
                      <TableHead className="text-right">Avg Latency</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usageAnalytics.usage.map((stat) => (
                      <TableRow key={stat.provider}>
                        <TableCell className="font-medium text-[#1E3A5F]">
                          {stat.provider}
                        </TableCell>
                        <TableCell className="text-right">
                          {stat.requestCount.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          {stat.successCount.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-red-600">
                          {stat.errorCount.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {getErrorRateBadge(stat.errorRate)}
                        </TableCell>
                        <TableCell className="text-right">
                          {getLatencyBadge(stat.avgLatency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No usage data found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Try adjusting your filters
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(IntegrationUsageDetailsPage)

