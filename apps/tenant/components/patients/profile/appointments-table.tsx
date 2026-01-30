"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Calendar, FileText, MapPin, Video } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Appointment } from "@/lib/types"
import { EnhancedAppointmentDialog } from "../../appointments/enhanced-appointment-dialog"
import { AppointmentDetailsDialog } from "../../appointments/appointment-details-dialog"

interface AppointmentsTableProps {
  appointments: Appointment[]
  patientId: string
}

export function AppointmentsTable({ appointments, patientId }: AppointmentsTableProps) {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  // Sort appointments by date (newest first)
  const sortedAppointments = [...appointments].sort(
    (a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
  )

  const handleViewDetails = (appointmentId: string) => {
    setSelectedAppointmentId(appointmentId)
    setIsDetailsOpen(true)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
      case "completed":
        return "bg-green-100 text-green-800 hover:bg-green-200 border-green-200"
      case "scheduled":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200"
      case "cancelled":
      case "no-show":
        return "bg-red-100 text-red-800 hover:bg-red-200 border-red-200"
      case "in-progress":
        return "bg-purple-100 text-purple-800 hover:bg-purple-200 border-purple-200"
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200"
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Appointments History</CardTitle>
        <EnhancedAppointmentDialog patientId={patientId} />
      </CardHeader>
      <CardContent>
        {sortedAppointments.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAppointments.map((appointment) => (
                  <TableRow key={appointment.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{formatDateTime(new Date(appointment.appointmentDate))}</span>
                        <span className="text-xs text-muted-foreground">{appointment.duration} mins</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {appointment.type === "telehealth" ? (
                          <Video className="h-4 w-4 text-blue-500" />
                        ) : (
                          <MapPin className="h-4 w-4 text-gray-500" />
                        )}
                        <span className="capitalize">{appointment.type}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {/* In a real app we'd lookup doctor name or pass it included in the appointment */}
                      <span className="text-sm">Dr. {appointment.doctorId.substring(0, 8)}...</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[200px] truncate text-sm text-muted-foreground" title={appointment.reasonForVisit}>
                        {appointment.reasonForVisit}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleViewDetails(appointment.id)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No appointments found for this patient.</p>
            <Button variant="link" className="mt-2 text-primary">
              Schedule first appointment
            </Button>
          </div>
        )}
      </CardContent>

      {/* Appointment Details Dialog */}
      <AppointmentDetailsDialog
        appointmentId={selectedAppointmentId}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        onAppointmentUpdated={() => {
          // Optionally refresh appointments list here
        }}
      />
    </Card>
  )
}
