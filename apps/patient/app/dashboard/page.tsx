'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  FileText, 
  Pill, 
  Activity, 
  MessageSquare, 
  User,
  Clock,
  AlertCircle,
  Heart,
  TrendingUp
} from 'lucide-react'
import Link from 'next/link'
import { PatientMedicalRecordsService } from '@/lib/services/patient-medical-records-service'
import { PatientAppointmentService } from '@/lib/services/patient-appointment-service'
import { PatientMessagingService } from '@/lib/services/patient-messaging-service'
import type { Appointment, MedicalRecord, PrescriptionOrder, VitalSign } from '@/lib/types'

export default function DashboardPage() {
  const { user } = useAuth()
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([])
  const [recentRecords, setRecentRecords] = useState<MedicalRecord[]>([])
  const [activePrescriptions, setActivePrescriptions] = useState<PrescriptionOrder[]>([])
  const [latestVitals, setLatestVitals] = useState<VitalSign[]>([])
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      setLoading(true)
      
      // Load dashboard data in parallel
      const [appointments, records, prescriptions, vitals, messageCount] = await Promise.all([
        PatientAppointmentService.getUpcomingAppointments(user.patientId, user.tenantId, 3),
        PatientMedicalRecordsService.getRecentRecords(user.patientId, user.tenantId, 3),
        PatientMedicalRecordsService.getActivePrescriptions(user.patientId, user.tenantId),
        PatientMedicalRecordsService.getLatestVitalSigns(user.patientId, user.tenantId, 1),
        PatientMessagingService.getUnreadCount(user.patientId, user.tenantId, user.id)
      ])

      setUpcomingAppointments(appointments)
      setRecentRecords(records)
      setActivePrescriptions(prescriptions.slice(0, 3)) // Show only 3 most recent
      setLatestVitals(vitals)
      setUnreadMessages(messageCount)
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatTime = (date: Date | string) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Heart className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your health dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Welcome back, {user?.firstName}!
              </h1>
              <p className="text-muted-foreground mt-1">
                Here's an overview of your health information
              </p>
            </div>
            <div className="flex items-center gap-4">
              {unreadMessages > 0 && (
                <Link href="/dashboard/messages">
                  <Button variant="outline" className="relative">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Messages
                    <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {unreadMessages}
                    </Badge>
                  </Button>
                </Link>
              )}
              <Link href="/dashboard/appointments">
                <Button>
                  <Calendar className="h-4 w-4 mr-2" />
                  Schedule Appointment
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Upcoming Appointments</p>
                  <p className="text-2xl font-bold">{upcomingAppointments.length}</p>
                </div>
                <Calendar className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Prescriptions</p>
                  <p className="text-2xl font-bold">{activePrescriptions.length}</p>
                </div>
                <Pill className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Unread Messages</p>
                  <p className="text-2xl font-bold">{unreadMessages}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Recent Records</p>
                  <p className="text-2xl font-bold">{recentRecords.length}</p>
                </div>
                <FileText className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upcoming Appointments */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Upcoming Appointments
                    </CardTitle>
                    <CardDescription>Your scheduled healthcare visits</CardDescription>
                  </div>
                  <Link href="/dashboard/appointments">
                    <Button variant="outline" size="sm">View All</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {upcomingAppointments.length > 0 ? (
                  <div className="space-y-4">
                    {upcomingAppointments.map((appointment) => (
                      <div key={appointment.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <Clock className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">
                              Dr. {appointment.doctor?.firstName} {appointment.doctor?.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">{appointment.reasonForVisit}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(appointment.appointmentDate)} at {formatTime(appointment.appointmentDate)}
                            </p>
                          </div>
                        </div>
                        <Badge variant={appointment.status === 'confirmed' ? 'default' : 'secondary'}>
                          {appointment.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No upcoming appointments</p>
                    <Link href="/dashboard/appointments">
                      <Button className="mt-4">Schedule an Appointment</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Medical Records */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Recent Medical Records
                    </CardTitle>
                    <CardDescription>Your latest healthcare visits and treatments</CardDescription>
                  </div>
                  <Link href="/dashboard/medical-records">
                    <Button variant="outline" size="sm">View All</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {recentRecords.length > 0 ? (
                  <div className="space-y-4">
                    {recentRecords.map((record) => (
                      <div key={record.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium">
                              Dr. {record.doctor?.firstName} {record.doctor?.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(record.visitDate)}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm mb-2"><strong>Chief Complaint:</strong> {record.chiefComplaint}</p>
                        <p className="text-sm"><strong>Diagnosis:</strong> {record.diagnosis}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No recent medical records</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Latest Vital Signs */}
            {latestVitals.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Latest Vital Signs
                  </CardTitle>
                  <CardDescription>
                    Recorded on {formatDate(latestVitals[0].recordedAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {latestVitals[0].bloodPressureSystolic && latestVitals[0].bloodPressureDiastolic && (
                      <div className="flex justify-between">
                        <span className="text-sm">Blood Pressure</span>
                        <span className="font-medium">
                          {latestVitals[0].bloodPressureSystolic}/{latestVitals[0].bloodPressureDiastolic} mmHg
                        </span>
                      </div>
                    )}
                    {latestVitals[0].heartRate && (
                      <div className="flex justify-between">
                        <span className="text-sm">Heart Rate</span>
                        <span className="font-medium">{latestVitals[0].heartRate} bpm</span>
                      </div>
                    )}
                    {latestVitals[0].temperature && (
                      <div className="flex justify-between">
                        <span className="text-sm">Temperature</span>
                        <span className="font-medium">{latestVitals[0].temperature}°F</span>
                      </div>
                    )}
                    {latestVitals[0].weight && (
                      <div className="flex justify-between">
                        <span className="text-sm">Weight</span>
                        <span className="font-medium">{latestVitals[0].weight} lbs</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Active Prescriptions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Pill className="h-5 w-5" />
                      Active Prescriptions
                    </CardTitle>
                    <CardDescription>Your current medications</CardDescription>
                  </div>
                  <Link href="/dashboard/prescriptions">
                    <Button variant="outline" size="sm">View All</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {activePrescriptions.length > 0 ? (
                  <div className="space-y-3">
                    {activePrescriptions.map((prescription) => (
                      <div key={prescription.id} className="p-3 border rounded-lg">
                        <p className="font-medium text-sm">{prescription.medicationName}</p>
                        <p className="text-xs text-muted-foreground">
                          {prescription.dosage} - {prescription.frequency}
                        </p>
                        <Badge variant="outline" className="mt-1">
                          {prescription.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Pill className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No active prescriptions</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks and information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/dashboard/appointments" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Calendar className="h-4 w-4 mr-2" />
                    Schedule Appointment
                  </Button>
                </Link>
                <Link href="/dashboard/messages" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Message Provider
                  </Button>
                </Link>
                <Link href="/dashboard/profile" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <User className="h-4 w-4 mr-2" />
                    Update Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}