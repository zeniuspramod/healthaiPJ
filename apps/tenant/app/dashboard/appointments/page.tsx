"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, Input, Button, Badge, Pagination } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Calendar, Clock, Plus, Bot, Filter, Video, MapPin, Loader2, Search } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"
import { getStatusColor } from "@/lib/utils/format-utils"
import { useState, useEffect } from "react"
import { EnhancedCalendar } from "@/components/appointments/enhanced-calendar"
import { AISchedulerDialog } from "@/components/appointments/ai-scheduler-dialog"
import { EnhancedAppointmentDialog } from "@/components/appointments/enhanced-appointment-dialog"
import { useAppointments, AppointmentWithRelations } from "@/lib/hooks/use-appointments"
import { AppointmentDetailsDialog } from "@/components/appointments/appointment-details-dialog"
import { AppointmentFilters, type AppointmentFiltersState } from "@/components/appointments/appointment-filters"
import { AppointmentsTable } from "@/components/appointments/appointments-table"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { useAISchedulerStats } from "@/lib/hooks/use-ai-scheduler-stats"
import { FeatureGuard } from "@/components/feature-guard"

export default function AppointmentsPage() {
  const [view, setView] = useState<"list" | "calendar" | "table">("table")
  const [showAIScheduler, setShowAIScheduler] = useState(false)
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [filters, setFilters] = useState<AppointmentFiltersState>({
    date: new Date(), // Default to today's date
  })

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Calculate start/end date for filter
  const filterParams = {
    page: currentPage,
    limit: pageSize,
    status: filters.status,
    type: filters.type,
    doctorId: filters.doctorId,
    startDate: filters.date ? new Date(filters.date.setHours(0, 0, 0, 0)).toISOString() : undefined,
    endDate: filters.date ? new Date(filters.date.setHours(23, 59, 59, 999)).toISOString() : undefined,
  }

  // Fetch appointments using the hook
  const { appointments, isLoading, isError, meta, mutate } = useAppointments(filterParams)

  // Fetch AI scheduler statistics
  const { stats, isLoading: statsLoading, isError: statsError, mutate: mutateStats } = useAISchedulerStats()

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filters.status, filters.type, filters.doctorId, filters.date])

  const handleViewDetails = (id: string) => {
    setSelectedAppointmentId(id)
    setDetailsOpen(true)
  }

  const today = new Date()
  const hasActiveFilters = Object.values(filters).some((v) => v !== undefined)

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Appointments</h1>
              <p className="text-muted-foreground">Manage and schedule patient appointments</p>
            </div>
            <div className="flex gap-2">
              <FeatureGuard
                license="FEATURE_AI_SCHEDULER"
                showLock
                fallback={
                  <Button variant="outline" disabled className="opacity-50 border-[#FF6B35] text-[#FF6B35]">
                    <Bot className="mr-2 h-4 w-4" />
                    AI Scheduler
                  </Button>
                }
              >
                <Button
                  variant="outline"
                  onClick={() => setShowAIScheduler(true)}
                  className="border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35]/10"
                >
                  <Bot className="mr-2 h-4 w-4" />
                  AI Scheduler
                </Button>
              </FeatureGuard>
              <EnhancedAppointmentDialog
                onAppointmentCreated={() => {
                  mutate()
                  mutateStats()
                }}
              />
            </div>
          </div>

          {/* AI Scheduler Stats */}
          <FeatureGuard license="FEATURE_AI_SCHEDULER">
            <Card className="border-[#FF6B35]/20 bg-gradient-to-r from-[#FF6B35]/5 to-transparent">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="bg-[#FF6B35] p-3 rounded-lg">
                    <Bot className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-[#1E3A5F]">AI Scheduler Active</h3>
                      {statsLoading && <Loader2 className="h-4 w-4 animate-spin text-[#FF6B35]" />}
                      {statsError && <span className="text-xs text-red-600">Unable to load statistics</span>}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Intelligently managing appointments, optimizing schedules, and reducing no-shows
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-2xl font-bold text-[#FF6B35]">
                          {statsLoading ? "..." : stats.autoScheduledToday}
                        </p>
                        <p className="text-xs text-muted-foreground">Auto-scheduled today</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#FF6B35]">
                          {statsLoading ? "..." : stats.conflictsResolvedToday}
                        </p>
                        <p className="text-xs text-muted-foreground">Conflicts resolved</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#FF6B35]">
                          {statsLoading ? "..." : `${stats.optimizationRate.toFixed(0)}%`}
                        </p>
                        <p className="text-xs text-muted-foreground">Optimization rate</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#FF6B35]">
                          {statsLoading ? "..." : `${stats.avgBookingTime.toFixed(0)}min`}
                        </p>
                        <p className="text-xs text-muted-foreground">Avg booking time</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </FeatureGuard>

          {/* Content Card - Standardized */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <div className="flex items-center gap-4 flex-1">
                <Tabs value={view} onValueChange={(v) => setView(v as "list" | "calendar" | "table")}>
                  <TabsList>
                    <TabsTrigger value="list">List View</TabsTrigger>
                    <TabsTrigger value="table">Table View</TabsTrigger>
                    <TabsTrigger value="calendar">Calendar View</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={hasActiveFilters ? "bg-accent" : ""}>
                    <Filter className="mr-2 h-4 w-4" />
                    Filters
                    {hasActiveFilters && <span className="ml-1 rounded-full bg-primary w-2 h-2" />}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80" align="end">
                  <AppointmentFilters filters={filters} onFiltersChange={setFilters} />
                </PopoverContent>
              </Popover>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-red-600">Failed to load appointments. Please try again.</p>
                </div>
              ) : view === "calendar" ? (
                <EnhancedCalendar
                  appointments={appointments}
                  onAppointmentClick={handleViewDetails}
                  onAppointmentChange={() => mutate()}
                />
              ) : view === "table" ? (
                <>
                  <AppointmentsTable appointments={appointments} onViewDetails={handleViewDetails} />

                  {/* Pagination for table view */}
                  {meta && (
                    <Pagination
                      currentPage={currentPage}
                      totalPages={Math.max(1, meta.totalPages)}
                      pageSize={pageSize}
                      pageSizeOptions={[10, 25, 50, 100]}
                      total={meta.total}
                      itemName="appointments"
                      onPageChange={(page) => setCurrentPage(page)}
                      onPageSizeChange={(newPageSize) => {
                        setPageSize(newPageSize)
                        setCurrentPage(1)
                      }}
                      isLoading={isLoading}
                      isError={isError}
                      error={isError ? new Error("Failed to load appointments") : null}
                      onRetry={() => mutate()}
                    />
                  )}
                </>
              ) : (
                <>
                  {appointments.length > 0 ? (
                    <>
                      <div className="space-y-4">
                        {appointments.map((appointment) => (
                          <AppointmentCard
                            key={appointment.id}
                            appointment={appointment}
                            onViewDetails={() => handleViewDetails(appointment.id)}
                          />
                        ))}
                      </div>

                      {/* Pagination for list view */}
                      {meta && (
                        <Pagination
                          currentPage={currentPage}
                          totalPages={Math.max(1, meta.totalPages)}
                          pageSize={pageSize}
                          pageSizeOptions={[10, 25, 50, 100]}
                          total={meta.total}
                          itemName="appointments"
                          onPageChange={(page) => setCurrentPage(page)}
                          onPageSizeChange={(newPageSize) => {
                            setPageSize(newPageSize)
                            setCurrentPage(1)
                          }}
                          isLoading={isLoading}
                          isError={isError}
                          error={isError ? new Error("Failed to load appointments") : null}
                          onRetry={() => mutate()}
                        />
                      )}
                    </>
                  ) : (
                    <div className="py-12 text-center">
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">
                        {hasActiveFilters ? "No appointments match your filters" : "No appointments found"}
                      </p>
                      {hasActiveFilters && (
                        <Button variant="ghost" size="sm" onClick={() => setFilters({})} className="mt-2">
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <AISchedulerDialog
          open={showAIScheduler}
          onOpenChange={setShowAIScheduler}
          onSuccess={() => {
            mutate()
            mutateStats()
          }}
        />

        <AppointmentDetailsDialog
          appointmentId={selectedAppointmentId}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          onAppointmentUpdated={() => mutate()}
        />
      </DashboardLayout>
    </ProtectedRoute>
  )
}

function AppointmentCard({
  appointment,
  onViewDetails,
}: {
  appointment: AppointmentWithRelations
  onViewDetails: () => void
}) {
  return (
    <Card className="hover:border-[#FF6B35] transition-colors cursor-pointer" onClick={onViewDetails}>
      <CardContent className="pt-6">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h3 className="font-semibold text-[#1E3A5F]">
                    {appointment.patient.firstName} {appointment.patient.lastName}
                  </h3>
                  <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                  {appointment.type === "telehealth" && (
                    <Badge variant="outline" className="gap-1">
                      <Video className="h-3 w-3" />
                      Telehealth
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{appointment.reasonForVisit}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(appointment.appointmentDate)}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>
                  {formatTime(appointment.appointmentDate)} ({appointment.duration}min)
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="font-medium">Dr. {appointment.doctor.lastName}</span>
              </div>
              {appointment.roomNumber && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>Room {appointment.roomNumber}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex md:flex-col gap-2">
            {appointment.type === "telehealth" && appointment.status === "confirmed" && (
              <Button size="sm" className="bg-[#FF6B35] hover:bg-[#FF6B35]/90" onClick={(e) => e.stopPropagation()}>
                <Video className="mr-2 h-4 w-4" />
                Join Call
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails()
              }}
            >
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
