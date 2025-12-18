"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, Plus, Bot, Filter, Video, MapPin, Loader2 } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"
import { getStatusColor } from "@/lib/utils/format-utils"
import { useState } from "react"
import { EnhancedCalendar } from "@/components/appointments/enhanced-calendar"
import { AISchedulerDialog } from "@/components/appointments/ai-scheduler-dialog"
import { NewAppointmentDialog } from "@/components/appointments/new-appointment-dialog"
import { useAppointments, AppointmentWithRelations } from "@/lib/hooks/use-appointments"
import { AppointmentDetailsDialog } from "@/components/appointments/appointment-details-dialog"
import { AppointmentFilters, type AppointmentFiltersState } from "@/components/appointments/appointment-filters"
import { AppointmentsTable } from "@/components/appointments/appointments-table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useAISchedulerStats } from "@/lib/hooks/use-ai-scheduler-stats"

export default function AppointmentsPage() {
  const [view, setView] = useState<"list" | "calendar" | "table">("list")
  const [showAIScheduler, setShowAIScheduler] = useState(false)
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [filters, setFilters] = useState<AppointmentFiltersState>({})

  // Calculate start/end date for filter
  const filterParams = {
    limit: 100,
    status: filters.status,
    type: filters.type,
    doctorId: filters.doctorId,
    startDate: filters.date ? new Date(filters.date.setHours(0, 0, 0, 0)).toISOString() : undefined,
    endDate: filters.date ? new Date(filters.date.setHours(23, 59, 59, 999)).toISOString() : undefined,
  }

  // Fetch appointments using the hook
  const { appointments, isLoading, isError, mutate } = useAppointments(filterParams)

  // Fetch AI scheduler statistics
  const { stats, isLoading: statsLoading, isError: statsError, mutate: mutateStats } = useAISchedulerStats()

  const handleViewDetails = (id: string) => {
    setSelectedAppointmentId(id)
    setDetailsOpen(true)
  }

  const today = new Date()
  const hasActiveFilters = Object.values(filters).some((v) => v !== undefined)

  const todayAppointments = appointments.filter(
    (apt) => new Date(apt.appointmentDate).toDateString() === today.toDateString(),
  )

  const upcomingAppointments = appointments
    .filter((apt) => new Date(apt.appointmentDate) > today)
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())

  const pastAppointments = appointments
    .filter((apt) => new Date(apt.appointmentDate) < today || apt.status === "completed")
    .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Appointments</h1>
              <p className="text-muted-foreground">Manage and schedule patient appointments</p>
            </div>
            import {FeatureGuard} from "@/components/feature-guard"

            // ... imports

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
              <NewAppointmentDialog onAppointmentCreated={() => {
                mutate()
                mutateStats()
              }} />
            </div>
          </div>

          {/* AI Scheduler Stats */}
          <FeatureGuard license="FEATURE_AI_SCHEDULER">
            <Card className="border-[#FF6B35]/20 bg-gradient-to-r from-[#FF6B35]/5 to-transparent">
              {/* ... existing stats content ... */}
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="bg-[#FF6B35] p-3 rounded-lg">
                    <Bot className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-[#1E3A5F]">AI Scheduler Active</h3>
                      {statsLoading && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#FF6B35]" />
                      )}
                      {statsError && (
                        <span className="text-xs text-red-600">Unable to load statistics</span>
                      )}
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

          {/* View Toggle */}
          <div className="flex items-center justify-between">
            <Tabs value={view} onValueChange={(v) => setView(v as "list" | "calendar" | "table")}>
              <TabsList>
                <TabsTrigger value="list">List View</TabsTrigger>
                <TabsTrigger value="table">Table View</TabsTrigger>
                <TabsTrigger value="calendar">Calendar View</TabsTrigger>
              </TabsList>
            </Tabs>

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
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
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
            <AppointmentsTable
              appointments={appointments}
              onViewDetails={handleViewDetails}
            />
          ) : hasActiveFilters ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-muted-foreground">Filtered Results ({appointments.length})</h3>
                <Button variant="ghost" size="sm" onClick={() => setFilters({})}>Clear Filters</Button>
              </div>
              {appointments.length > 0 ? (
                appointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onViewDetails={() => handleViewDetails(appointment.id)}
                  />
                ))
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Filter className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No appointments match your filters</p>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Tabs defaultValue="today" className="space-y-4">
              <TabsList>
                <TabsTrigger value="today">Today ({todayAppointments.length})</TabsTrigger>
                <TabsTrigger value="upcoming">Upcoming ({upcomingAppointments.length})</TabsTrigger>
                <TabsTrigger value="past">Past ({pastAppointments.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="today" className="space-y-4">
                {todayAppointments.length > 0 ? (
                  todayAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      onViewDetails={() => handleViewDetails(appointment.id)}
                    />
                  ))
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No appointments scheduled for today</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="upcoming" className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onViewDetails={() => handleViewDetails(appointment.id)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="past" className="space-y-4">
                {pastAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onViewDetails={() => handleViewDetails(appointment.id)}
                  />
                ))}
              </TabsContent>
            </Tabs>
          )}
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
  onViewDetails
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
            <Button size="sm" variant="outline" onClick={(e) => {
              e.stopPropagation()
              onViewDetails()
            }}>
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
