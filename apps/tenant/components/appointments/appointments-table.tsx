"use client"

import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Video, ArrowUpDown } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"
import { getStatusColor } from "@/lib/utils/format-utils"
import type { AppointmentWithRelations } from "@/lib/hooks/use-appointments"

interface AppointmentsTableProps {
  appointments: AppointmentWithRelations[]
  onViewDetails: (id: string) => void
}

type SortField = "date" | "patient" | "doctor" | "status" | "type"
type SortDirection = "asc" | "desc"

export function AppointmentsTable({ appointments, onViewDetails }: AppointmentsTableProps) {
  const [sortField, setSortField] = useState<SortField>("date")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const sortedAppointments = [...appointments].sort((a, b) => {
    let comparison = 0

    switch (sortField) {
      case "date":
        comparison = new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()
        break
      case "patient":
        comparison = `${a.patient.lastName} ${a.patient.firstName}`.localeCompare(
          `${b.patient.lastName} ${b.patient.firstName}`
        )
        break
      case "doctor":
        comparison = a.doctor.lastName.localeCompare(b.doctor.lastName)
        break
      case "status":
        comparison = a.status.localeCompare(b.status)
        break
      case "type":
        comparison = a.type.localeCompare(b.type)
        break
    }

    return sortDirection === "asc" ? comparison : -comparison
  })

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 -ml-3 hover:bg-transparent"
      onClick={() => handleSort(field)}
    >
      {children}
      <ArrowUpDown className="ml-2 h-4 w-4" />
    </Button>
  )

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <SortButton field="patient">Patient</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="doctor">Doctor</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="date">Date & Time</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="type">Type</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="status">Status</SortButton>
            </TableHead>
            <TableHead>Reason</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedAppointments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No appointments found
              </TableCell>
            </TableRow>
          ) : (
            sortedAppointments.map((appointment) => (
              <TableRow key={appointment.id} className="cursor-pointer hover:bg-muted/50">
                <TableCell className="font-medium">
                  <div>
                    <div className="font-semibold text-[#1E3A5F]">
                      {appointment.patient.firstName} {appointment.patient.lastName}
                    </div>
                    <div className="text-xs text-muted-foreground">MRN: {appointment.patient.mrn}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">Dr. {appointment.doctor.lastName}</div>
                  <div className="text-xs text-muted-foreground">{appointment.doctor.firstName}</div>
                </TableCell>
                <TableCell>
                  <div>{formatDate(appointment.appointmentDate)}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatTime(appointment.appointmentDate)} ({appointment.duration}min)
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {appointment.type === "telehealth" && <Video className="h-4 w-4 text-[#FF6B35]" />}
                    <span className="capitalize">{appointment.type}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                </TableCell>
                <TableCell>
                  <div className="max-w-[200px] truncate" title={appointment.reasonForVisit}>
                    {appointment.reasonForVisit}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      onViewDetails(appointment.id)
                    }}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
