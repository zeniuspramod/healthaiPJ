"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Progress } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import { Users, Calendar, Activity, TrendingUp, Clock, AlertCircle, Loader2, Shield, UserCheck, CalendarClock, AlertTriangle } from "lucide-react"
import { useDashboardStats } from "@/lib/hooks/use-dashboard"
import { useActiveLicenses } from "@/lib/hooks/use-license-validation"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

export default function DashboardPage() {
  const { stats, alerts, recentActivity, licensing, isLoading, isError } = useDashboardStats()
  const { config } = useTenantConfig()
  const modules = config?.modules

  // License validation for dashboard features
  const {
    licenses: activeLicenses,
    isLoading: licenseLoading,
    error: licenseError,
    isStale: licenseStale,
    warningMessage: licenseWarning
  } = useActiveLicenses()

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (isError) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-red-600">Failed to load dashboard data. Please try again.</p>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  const dashboardStats = [
    {
      title: "Total Patients",
      value: stats?.totalPatients?.toString() || "0",
      icon: Users,
      trend: "Active patients",
      trendUp: true,
      module: null // Always show
    },
    {
      title: "Today's Appointments",
      value: stats?.todayAppointments?.toString() || "0",
      icon: Calendar,
      trend: `${stats?.completedToday || 0} completed`,
      trendUp: true,
      module: null // Always show (or 'appointments' if modular)
    },
    {
      title: "Active Triage Queue",
      value: stats?.activeTriageQueue?.toString() || "0",
      icon: Activity,
      trend: "Patients waiting",
      trendUp: false,
      module: 'triage'
    },
    {
      title: "Avg Wait Time",
      value: `${stats?.avgWaitTime || 0}m`,
      icon: Clock,
      trend: "Today's average",
      trendUp: true,
      module: null
    },
  ].filter(stat => !stat.module || modules?.includes(stat.module))

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening today.</p>
          </div>

          {/* License Warning */}
          {licenseWarning && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                {licenseWarning}
              </AlertDescription>
            </Alert>
          )}

          {/* License Error */}
          {licenseError && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                Unable to validate licenses: {licenseError}. Some features may be unavailable.
              </AlertDescription>
            </Alert>
          )}

          {/* Stats Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {dashboardStats.map((stat) => (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                  <stat.icon className="h-4 w-4 text-[#FF6B35]" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-[#1E3A5F]">{stat.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Licensing Information */}
          {licensing && (
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                  <Shield className="h-5 w-5 text-[#FF6B35]" />
                  License & Subscription Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-3">
                  {/* Active Licenses */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <Shield className="h-4 w-4" />
                      Active Licenses
                    </div>
                    <div className="space-y-2">
                      {licensing.activeLicenses && licensing.activeLicenses.length > 0 ? (
                        licensing.activeLicenses.map((license) => (
                          <div key={license.key} className="flex items-center justify-between">
                            <span className="text-sm text-[#1E3A5F]">{license.name}</span>
                            {license.hasQuantity && license.quantity && (
                              <Badge variant="secondary" className="text-xs">
                                {license.quantity}
                              </Badge>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          No active licenses
                          <p className="text-xs mt-1 text-yellow-600">Contact support to upgrade</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* User Seats */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <UserCheck className="h-4 w-4" />
                      User Seats
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#1E3A5F]">
                          {licensing.userSeats.used} of {licensing.userSeats.total} seats used
                        </span>
                      </div>
                      <Progress
                        value={(licensing.userSeats.used / licensing.userSeats.total) * 100}
                        className="h-2"
                      />
                      {licensing.userSeats.used >= licensing.userSeats.total && (
                        <p className="text-xs text-yellow-600">
                          Seat limit reached. Contact support to add more users.
                        </p>
                      )}
                      {licensing.userSeats.used / licensing.userSeats.total >= 0.8 &&
                        licensing.userSeats.used < licensing.userSeats.total && (
                          <p className="text-xs text-yellow-600">
                            Approaching seat limit. Consider upgrading soon.
                          </p>
                        )}
                    </div>
                  </div>

                  {/* Subscription */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <CalendarClock className="h-4 w-4" />
                      Subscription
                    </div>
                    {licensing.subscription ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-[#1E3A5F]">{licensing.subscription.planName}</span>
                          <Badge
                            variant={licensing.subscription.status === 'active' ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {licensing.subscription.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Expires: {new Date(licensing.subscription.endDate).toLocaleDateString()}
                        </div>
                        <div className="text-sm">
                          <span className={
                            licensing.subscription.daysRemaining <= 7
                              ? "text-red-600 font-medium"
                              : licensing.subscription.daysRemaining <= 30
                                ? "text-yellow-600 font-medium"
                                : "text-green-600"
                          }>
                            {licensing.subscription.daysRemaining} days remaining
                          </span>
                        </div>
                        {licensing.subscription.daysRemaining <= 30 && (
                          <p className="text-xs text-yellow-600">
                            Subscription expiring soon. Contact support to renew.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        No active subscription
                        <p className="text-xs mt-1 text-red-600">Contact support immediately</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentActivity.length > 0 ? (
                    recentActivity.slice(0, 5).map((activity, index) => (
                      <div key={index} className="flex items-start gap-3 pb-3 border-b last:border-0">
                        <div className="bg-[#FF6B35]/10 p-2 rounded-lg">
                          <Activity className="h-4 w-4 text-[#FF6B35]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#1E3A5F]">{activity.patient}</p>
                          <p className="text-sm text-muted-foreground">{activity.action}</p>
                          <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Alerts & Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {alerts && alerts.noShows > 0 && (
                    <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-yellow-900">{alerts.noShows} No-shows today</p>
                        <p className="text-xs text-yellow-700 mt-1">Follow up with patients to reschedule</p>
                      </div>
                    </div>
                  )}

                  {alerts && alerts.pendingConfirmations > 0 && (
                    <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-blue-900">{alerts.pendingConfirmations} Pending confirmations</p>
                        <p className="text-xs text-blue-700 mt-1">Appointments need patient confirmation</p>
                      </div>
                    </div>
                  )}

                  {modules?.includes('triage') && stats && stats.activeTriageQueue > 0 && (
                    <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                      <Activity className="h-5 w-5 text-red-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-900">{stats.activeTriageQueue} Patients in triage</p>
                        <p className="text-xs text-red-700 mt-1">Patients waiting for assessment</p>
                      </div>
                    </div>
                  )}

                  {(!alerts || (alerts.noShows === 0 && alerts.pendingConfirmations === 0)) && (!stats || stats.activeTriageQueue === 0) && (
                    <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                      <Activity className="h-5 w-5 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-900">All clear!</p>
                        <p className="text-xs text-green-700 mt-1">No urgent alerts at this time</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

