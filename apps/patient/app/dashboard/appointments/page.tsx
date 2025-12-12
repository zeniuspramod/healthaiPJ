'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Calendar, 
  Clock, 
  Plus,
  Filter,
  Search,
  MapPin,
  Phone,
  Video
} from 'lucide-react'
import { PatientAppointmentService } from '@/lib/services/patient-appointment-service'
import type { Appointment } from '@/lib/types'

export default function AppointmentsPage() {
  const { user } = useAuth()
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([])
  const [pastAppointments, setPastAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('upcoming')

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadAppointments()
    }
  }, [user])

  const loadAppointments = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      setLoading(true)
      
      // Load upcoming appointments
      const upcoming = await PatientAppointmentService.getMyAppointments(
        user.patientId, 
        user.tenantId,
        {
          startDate: new Date(),
          status: ['scheduled', 'confirmed', 'checked-in'],
          limit: 50
        }
      )

      // Load past appointments
      const past = await PatientAppointmentService.getAppointmentHistory(
        user.patientId,
        user.tenantId,
        20
      )

      setUpcomingAppointments(upcoming)
      setPastAppointments(past)
    } catch (error) {
      console.error('Failed to load appointments:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'default'
      case 'scheduled':
        return 'secondary'
      case 'completed':
        return 'outline'
      case 'cancelled':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  const AppointmentCard = ({ appointment }: { appointment: Appointment }) => (
    <Card className="mb-4">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              {appointment.type === 'telehealth' ? (
                <Video className="h-6 w-6 text-primary" />
              ) : (
                <MapPin className="h-6 w-6 text-primary" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                Dr. {appointment.doctor?.firstName} {appointment.doctor?.lastName}
              </h3>
              <p className="text-muted-foreground capitalize">{appointment.doctor?.role}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDate(appointment.appointmentDate)}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatTime(appointment.appointmentDate)} ({appointment.duration} min)
                </div>
              </div>
            </div>
          </div>
          <Badge variant={getStatusColor(appointment.status)}>
            {appointment.status}
          </Badge>
        </div>

        <div className="space-y-2 mb-4">
          <div>
            <span className="font-medium">Reason for Visit:</span>
            <p className="text-muted-foreground">{appointment.reasonForVisit}</p>
          </div>
          
          {appointment.notes && (
            <div>
              <span className="font-medium">Notes:</span>
              <p className="text-muted-foreground">{appointment.notes}</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="font-medium">Type:</span>
            <Badge variant="outline" className="capitalize">
              {appointment.type}
            </Badge>
          </div>
        </div>

        {appointment.status === 'scheduled' || appointment.status === 'confirmed' ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Reschedule
            </Button>
            <Button variant="outline" size="sm">
              Cancel
            </Button>
            {appointment.type === 'telehealth' && (
              <Button size="sm">
                <Video className="h-4 w-4 mr-2" />
                Join Video Call
              </Button>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Calendar className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your appointments...</p>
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
              <h1 className="text-3xl font-bold text-foreground">Appointments</h1>
              <p className="text-muted-foreground mt-1">
                Manage your healthcare appointments
              </p>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Schedule New Appointment
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between mb-6">
            <TabsList>
              <TabsTrigger value="upcoming">
                Upcoming ({upcomingAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="past">
                Past ({pastAppointments.length})
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline" size="sm">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
          </div>

          <TabsContent value="upcoming">
            {upcomingAppointments.length > 0 ? (
              <div>
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Upcoming Appointments</h3>
                  <p className="text-muted-foreground mb-6">
                    You don't have any scheduled appointments. Book one with your healthcare provider.
                  </p>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Schedule Your First Appointment
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="past">
            {pastAppointments.length > 0 ? (
              <div>
                {pastAppointments.map((appointment) => (
                  <AppointmentCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Clock className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Past Appointments</h3>
                  <p className="text-muted-foreground">
                    Your appointment history will appear here after you've had visits with your healthcare providers.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}