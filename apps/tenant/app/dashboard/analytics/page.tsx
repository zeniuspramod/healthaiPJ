"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { TrendingUp, TrendingDown, DollarSign, Clock, AlertCircle, Activity, Download, Filter } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"

import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

export default function AnalyticsPage() {
  const { formatCurrency } = useTenantConfig()
  // Placeholder data - will be replaced with real API calls
  const latestMetrics = {
    revenue: 25000,
    patientSatisfaction: 4.5,
    averageWaitTime: 15,
    noShows: 5,
    totalAppointments: 100,
    completedAppointments: 85,
    date: new Date(),
  }

  const mockOperationalMetrics = [latestMetrics]
  const mockAppointments: any[] = []

  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(latestMetrics.revenue),
      change: "+12.5%",
      trend: "up",
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      label: "Patient Satisfaction",
      value: latestMetrics.patientSatisfaction.toFixed(1),
      change: "+0.3",
      trend: "up",
      icon: Activity,
      color: "text-blue-600",
    },
    {
      label: "Avg Wait Time",
      value: `${latestMetrics.averageWaitTime}m`,
      change: "-3m",
      trend: "up",
      icon: Clock,
      color: "text-orange-600",
    },
    {
      label: "No-Show Rate",
      value: `${((latestMetrics.noShows / latestMetrics.totalAppointments) * 100).toFixed(1)}%`,
      change: "-2.1%",
      trend: "up",
      icon: AlertCircle,
      color: "text-red-600",
    },
  ]

  // Revenue trend data
  const revenueData = mockOperationalMetrics
    .map((metric) => ({
      date: new Date(metric.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: metric.revenue,
      appointments: metric.completedAppointments,
    }))
    .reverse()

  // Appointment status distribution
  const appointmentStatusData = [
    { name: "Completed", value: 85, color: "#10B981" },
    { name: "Scheduled", value: 10, color: "#3B82F6" },
    { name: "Confirmed", value: 3, color: "#8B5CF6" },
    { name: "Cancelled", value: 1, color: "#6B7280" },
    { name: "No-Show", value: 1, color: "#EF4444" },
  ]

  // Patient satisfaction trend
  const satisfactionData = mockOperationalMetrics
    .map((metric) => ({
      date: new Date(metric.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      satisfaction: metric.patientSatisfaction,
      waitTime: metric.averageWaitTime,
    }))
    .reverse()

  // No-show analysis
  const noShowData = mockOperationalMetrics
    .map((metric) => ({
      date: new Date(metric.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      noShows: metric.noShows,
      total: metric.totalAppointments,
      rate: ((metric.noShows / metric.totalAppointments) * 100).toFixed(1),
    }))
    .reverse()

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Operational Intelligence</h1>
              <p className="text-muted-foreground">Real-time insights and analytics</p>
            </div>
            <div className="flex gap-2">
              <Select defaultValue="7days">
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="30days">Last 30 Days</SelectItem>
                  <SelectItem value="90days">Last 90 Days</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline">
                <Filter className="mr-2 h-4 w-4" />
                Filters
              </Button>
              <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <Card key={kpi.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                    <div
                      className={`flex items-center gap-1 text-sm ${kpi.trend === "up" ? "text-green-600" : "text-red-600"}`}
                    >
                      {kpi.trend === "up" ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      {kpi.change}
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#1E3A5F]">{kpi.value}</p>
                  <p className="text-sm text-muted-foreground mt-1">{kpi.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts */}
          <Tabs defaultValue="revenue" className="space-y-4">
            <TabsList>
              <TabsTrigger value="revenue">Revenue & Appointments</TabsTrigger>
              <TabsTrigger value="satisfaction">Patient Satisfaction</TabsTrigger>
              <TabsTrigger value="noshows">No-Show Analysis</TabsTrigger>
              <TabsTrigger value="distribution">Status Distribution</TabsTrigger>
            </TabsList>

            <TabsContent value="revenue" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-[#1E3A5F]">Revenue & Completed Appointments Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" stroke="#64748B" />
                      <YAxis yAxisId="left" stroke="#64748B" />
                      <YAxis yAxisId="right" orientation="right" stroke="#64748B" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #E2E8F0",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="revenue"
                        stroke="#FF6B35"
                        strokeWidth={2}
                        name="Revenue ($)"
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="appointments"
                        stroke="#1E3A5F"
                        strokeWidth={2}
                        name="Completed Appointments"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="satisfaction" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-[#1E3A5F]">Patient Satisfaction & Wait Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={satisfactionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" stroke="#64748B" />
                      <YAxis yAxisId="left" stroke="#64748B" domain={[0, 5]} />
                      <YAxis yAxisId="right" orientation="right" stroke="#64748B" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #E2E8F0",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="satisfaction"
                        stroke="#10B981"
                        strokeWidth={2}
                        name="Satisfaction (0-5)"
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="waitTime"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        name="Wait Time (min)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="noshows" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-[#1E3A5F]">No-Show Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={noShowData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" stroke="#64748B" />
                      <YAxis stroke="#64748B" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #E2E8F0",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Bar dataKey="noShows" fill="#EF4444" name="No-Shows" />
                      <Bar dataKey="total" fill="#3B82F6" name="Total Appointments" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-[#1E3A5F]">
                        {mockOperationalMetrics.reduce((sum: number, m) => sum + m.noShows, 0)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Total No-Shows</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-[#1E3A5F]">
                        {formatCurrency(mockOperationalMetrics.reduce((sum: number, m) => sum + m.noShows * 200, 0))}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Estimated Lost Revenue</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-[#1E3A5F]">
                        {(
                          (mockOperationalMetrics.reduce((sum: number, m) => sum + m.noShows / m.totalAppointments, 0) /
                            mockOperationalMetrics.length) *
                          100
                        ).toFixed(1)}
                        %
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Avg No-Show Rate</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="distribution" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-[#1E3A5F]">Appointment Status Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={appointmentStatusData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                          outerRadius="100"
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {appointmentStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-[#1E3A5F]">Status Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {appointmentStatusData.map((status) => (
                        <div key={status.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-4 w-4 rounded-full" style={{ backgroundColor: status.color }} />
                            <span className="text-sm font-medium">{status.name}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-[#1E3A5F]">{status.value}</p>
                            <p className="text-xs text-muted-foreground">
                              {((status.value / 100) * 100).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          {/* AI Insights */}
          <Card className="border-[#FF6B35]/20 bg-gradient-to-r from-[#FF6B35]/5 to-transparent">
            <CardHeader>
              <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                <Activity className="h-5 w-5 text-[#FF6B35]" />
                AI-Powered Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="bg-white rounded-lg p-4 border border-border">
                  <div className="flex items-start gap-3">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#1E3A5F] mb-1">Peak Performance</h4>
                      <p className="text-sm text-muted-foreground">
                        Tuesday and Thursday show highest patient satisfaction (4.7/5). Consider scheduling complex
                        cases on these days.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 border border-border">
                  <div className="flex items-start gap-3">
                    <div className="bg-orange-100 p-2 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#1E3A5F] mb-1">No-Show Pattern</h4>
                      <p className="text-sm text-muted-foreground">
                        Monday morning appointments have 15% higher no-show rate. AI recommends sending extra reminders.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 border border-border">
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Clock className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#1E3A5F] mb-1">Wait Time Optimization</h4>
                      <p className="text-sm text-muted-foreground">
                        Average wait time decreased by 3 minutes after implementing AI scheduling. Continue current
                        strategy.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 border border-border">
                  <div className="flex items-start gap-3">
                    <div className="bg-purple-100 p-2 rounded-lg">
                      <DollarSign className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#1E3A5F] mb-1">Revenue Forecast</h4>
                      <p className="text-sm text-muted-foreground">
                        Based on current trends, projected revenue for next month: {formatCurrency(28500)}. 12% increase
                        expected.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

