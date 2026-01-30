"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import { Video, Clock, Users, Calendar, Loader2, Shield, AlertTriangle } from "lucide-react"
import { formatDate, formatTime, formatDateTime } from "@/lib/utils/date-utils"
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"
import { AppointmentDetailsDialog } from "@/components/appointments/appointment-details-dialog"
import Link from "next/link"

interface Appointment {
  id: string
  patientId: string
  doctorId: string
  appointmentDate: string
  duration: number
  type: string
  status: string
  reasonForVisit: string
  patient: {
    id: string
    firstName: string
    lastName: string
  }
  doctor: {
    id: string
    firstName: string
    lastName: string
  }
  telehealthSession?: {
    id: string
    roomUrl: string
    status: string
  }
}

export default function TelehealthPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  
  // License validation for telehealth feature
  const { 
    hasFeature: hasTelehealthLicense, 
    isLoading: licenseLoading, 
    error: licenseError,
    warningMessage 
  } = useLicenseValidation('telehealth')

  useEffect(() => {
    fetchTelehealthAppointments()
  }, [])

  const fetchTelehealthAppointments = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch('/api/appointments?type=telehealth')

      if (!response.ok) {
        throw new Error('Failed to fetch appointments')
      }

      const data = await response.json()
      setAppointments(data.data || [])
    } catch (err) {
      console.error('Error fetching telehealth appointments:', err)
      setError('Failed to load telehealth appointments')
    } finally {
      setIsLoading(false)
    }
  }

  const upcomingSessions = appointments
    .filter((apt) => apt.status !== "completed" && apt.status !== "cancelled")
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())

  const completedSessions = appointments
    .filter((apt) => apt.status === "completed")
    .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())

  // Calculate stats from real data
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const todaySessions = appointments.filter(apt => {
    const aptDate = new Date(apt.appointmentDate)
    return aptDate >= today && aptDate < tomorrow
  })

  const stats = [
    { label: "Today's Sessions", value: todaySessions.length.toString(), icon: Video },
    { label: "Upcoming Sessions", value: upcomingSessions.length.toString(), icon: Clock },
    { label: "Completed Sessions", value: completedSessions.length.toString(), icon: Calendar },
    { label: "Total Sessions", value: appointments.length.toString(), icon: Users },
  ]

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (error) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={fetchTelehealthAppointments}>Try Again</Button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  // Show license loading state
  if (licenseLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
            <span className="ml-2 text-muted-foreground">Validating telehealth license...</span>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  // Show license error or no access
  if (licenseError || !hasTelehealthLicense) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Telehealth Pramod</h1>
              <p className="text-muted-foreground">Virtual consultations and video sessions</p>
            </div>
            
            <Alert className="border-red-200 bg-red-50">
              <Shield className="h-4 w-4 text-red-600" />
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {licenseError 
                  ? `License validation failed: ${licenseError}` 
                  : "Your organization does not have access to the Telehealth feature. Please contact your administrator to upgrade your subscription."
                }
              </AlertDescription>
            </Alert>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* License Warning */}
          {warningMessage && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                {warningMessage}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Telehealth</h1>
              <p className="text-muted-foreground">Virtual consultations and video sessions</p>
            </div>
            <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              <Video className="mr-2 h-4 w-4" />
              Start Instant Session
            </Button>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold text-[#1E3A5F] mt-1">{stat.value}</p>
                    </div>
                    <div className="bg-[#FF6B35]/10 p-3 rounded-lg">
                      <stat.icon className="h-5 w-5 text-[#FF6B35]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Sessions Tabs */}
          <Tabs defaultValue="upcoming" className="space-y-4">
            <TabsList>
              <TabsTrigger value="upcoming">Upcoming ({upcomingSessions.length})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({completedSessions.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4">
              {upcomingSessions.length > 0 ? (
                upcomingSessions.map((appointment) => (
                  <Card key={appointment.id} className="hover:border-[#FF6B35] transition-colors">
                    <CardContent className="pt-6">
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-[#1E3A5F]">
                                  {appointment.patient.firstName} {appointment.patient.lastName}
                                </h3>
                                <Badge variant="outline" className="gap-1">
                                  <Video className="h-3 w-3" />
                                  Telehealth
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{appointment.reasonForVisit}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <span>{formatDate(new Date(appointment.appointmentDate))}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="h-4 w-4" />
                              <span>
                                {formatTime(new Date(appointment.appointmentDate))} ({appointment.duration}min)
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <Link href={`/dashboard/telehealth/${appointment.id}`}>
                            <Button className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                              <Video className="mr-2 h-4 w-4" />
                              Join Session
                            </Button>
                          </Link>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setSelectedAppointmentId(appointment.id)
                              setDetailsOpen(true)
                            }}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No upcoming telehealth sessions</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {completedSessions.length > 0 ? (
                completedSessions.map((appointment) => (
                  <Card key={appointment.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-[#1E3A5F]">
                              {appointment.patient.firstName} {appointment.patient.lastName}
                            </h3>
                            <Badge className="bg-green-100 text-green-700">Completed</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{appointment.reasonForVisit}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(new Date(appointment.appointmentDate))} â€¢ {appointment.duration} minutes
                          </p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedAppointmentId(appointment.id)
                            setDetailsOpen(true)
                          }}
                        >
                          View Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No completed telehealth sessions</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <AppointmentDetailsDialog
          appointmentId={selectedAppointmentId}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          onAppointmentUpdated={() => fetchTelehealthAppointments()}
        />
      </DashboardLayout>
    </ProtectedRoute>
  )
}

