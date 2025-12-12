'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock, MapPin, User, Phone } from 'lucide-react'
import { formatDate, formatTime } from '@/lib/utils/date-utils'

interface AppointmentCardProps {
  appointment: {
    id: string
    date: Date
    time: string
    doctorName: string
    specialty: string
    location: string
    status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
    type: 'in-person' | 'telehealth'
    notes?: string
  }
  onCancel?: (appointmentId: string) => void
  onReschedule?: (appointmentId: string) => void
  showActions?: boolean
}

const statusColors = {
  scheduled: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-800',
  cancelled: 'bg-red-100 text-red-800',
}

const typeColors = {
  'in-person': 'bg-[#1E3A5F] text-white',
  'telehealth': 'bg-[#FF6B35] text-white',
}

export default function AppointmentCard({ 
  appointment, 
  onCancel, 
  onReschedule, 
  showActions = true 
}: AppointmentCardProps) {
  const canCancel = appointment.status === 'scheduled' || appointment.status === 'confirmed'
  const canReschedule = appointment.status === 'scheduled'

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg text-[#1E3A5F]">
            {appointment.doctorName}
          </CardTitle>
          <div className="flex gap-2">
            <Badge className={statusColors[appointment.status]}>
              {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
            </Badge>
            <Badge className={typeColors[appointment.type]}>
              {appointment.type === 'telehealth' ? 'Video Call' : 'In-Person'}
            </Badge>
          </div>
        </div>
        <p className="text-sm text-gray-600">{appointment.specialty}</p>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Date and Time */}
        <div className="flex items-center gap-4">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2" />
            {formatDate(appointment.date)}
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Clock className="h-4 w-4 mr-2" />
            {appointment.time}
          </div>
        </div>

        {/* Location */}
        <div className="flex items-center text-sm text-gray-600">
          <MapPin className="h-4 w-4 mr-2" />
          {appointment.location}
        </div>

        {/* Notes */}
        {appointment.notes && (
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
            <strong>Notes:</strong> {appointment.notes}
          </div>
        )}

        {/* Actions */}
        {showActions && (canCancel || canReschedule) && (
          <div className="flex gap-2 pt-2">
            {canReschedule && onReschedule && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onReschedule(appointment.id)}
                className="text-[#1E3A5F] border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white"
              >
                Reschedule
              </Button>
            )}
            {canCancel && onCancel && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCancel(appointment.id)}
                className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
              >
                Cancel
              </Button>
            )}
            {appointment.type === 'telehealth' && appointment.status === 'confirmed' && (
              <Button
                size="sm"
                className="bg-[#10B981] hover:bg-[#059669] text-white"
              >
                <Phone className="h-4 w-4 mr-2" />
                Join Call
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}