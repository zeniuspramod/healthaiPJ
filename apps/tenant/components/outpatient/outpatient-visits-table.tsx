"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ArrowUpDown, Users, Clock, Stethoscope } from "lucide-react"
import { formatTime, formatDateTime } from "@/lib/utils/date-utils"
import Link from "next/link"

interface OutpatientVisitsTableProps {
  visits: any[]
  doctors: any[]
  onStartConsultation?: (visit: any) => void
  onCompleteConsultation?: (visit: any) => void
  onViewDetails: (visit: any) => void
  showActions?: boolean
}

type SortField = "queueNumber" | "patient" | "doctor" | "checkInTime" | "status" | "visitType"
type SortDirection = "asc" | "desc"

export function OutpatientVisitsTable({
  visits,
  doctors,
  onStartConsultation,
  onCompleteConsultation,
  onViewDetails,
  showActions = true,
}: OutpatientVisitsTableProps) {
  const [sortField, setSortField] = useState<SortField>("queueNumber")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const sortedVisits = [...visits].sort((a, b) => {
    let comparison = 0

    switch (sortField) {
      case "queueNumber":
        comparison = a.queueNumber - b.queueNumber
        break
      case "patient":
        comparison = `${a.patient?.lastName} ${a.patient?.firstName}`.localeCompare(
          `${b.patient?.lastName} ${b.patient?.firstName}`
        )
        break
      case "doctor":
        const doctorA = doctors.find((d) => d.id === a.doctorId)
        const doctorB = doctors.find((d) => d.id === b.doctorId)
        comparison = (doctorA?.lastName || "").localeCompare(doctorB?.lastName || "")
        break
      case "checkInTime":
        comparison = new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime()
        break
      case "status":
        comparison = a.status.localeCompare(b.status)
        break
      case "visitType":
        comparison = a.visitType.localeCompare(b.visitType)
        break
    }

    return sortDirection === "asc" ? comparison : -comparison
  })

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button variant="ghost" size="sm" className="h-8 -ml-3 hover:bg-transparent" onClick={() => handleSort(field)}>
      {children}
      <ArrowUpDown className="ml-2 h-4 w-4" />
    </Button>
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-500 text-white"
      case "in-consultation":
        return "bg-blue-500 text-white"
      case "completed":
        return "bg-green-500 text-white"
      case "cancelled":
        return "bg-red-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getVisitTypeColor = (type: string) => {
    switch (type) {
      case "new":
        return "bg-purple-500 text-white"
      case "follow-up":
        return "bg-blue-500 text-white"
      case "emergency":
        return "bg-red-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const calculateWaitTime = (checkInTime: string | Date, consultationStartTime?: string | Date) => {
    if (!checkInTime) return 0
    const start = consultationStartTime ? new Date(consultationStartTime) : new Date()
    const checkIn = new Date(checkInTime)
    const diff = start.getTime() - checkIn.getTime()
    return Math.floor(diff / (1000 * 60))
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <SortButton field="queueNumber">Queue #</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="patient">Patient</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="doctor">Doctor</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="checkInTime">Check-in Time</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="visitType">Visit Type</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="status">Status</SortButton>
            </TableHead>
            <TableHead>Chief Complaint</TableHead>
            {showActions && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedVisits.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showActions ? 8 : 7} className="text-center py-8 text-muted-foreground">
                No visits found
              </TableCell>
            </TableRow>
          ) : (
            sortedVisits.map((visit) => {
              const patient = visit.patient
              const doctor = doctors.find((d) => d.id === visit.doctorId)
              const waitTime = calculateWaitTime(visit.checkInTime, visit.consultationStartTime)

              return (
                <TableRow key={visit.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white font-bold">
                      {visit.queueNumber}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <div>
                      <Link
                        href={`/dashboard/patients/${patient?.id}`}
                        className="font-semibold text-[#1E3A5F] hover:underline"
                      >
                        {patient?.firstName} {patient?.lastName}
                      </Link>
                      <div className="text-xs text-muted-foreground">MRN: {patient?.mrn}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium">
                        Dr. {doctor?.firstName} {doctor?.lastName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span>{formatTime(visit.checkInTime)}</span>
                    </div>
                    {visit.status === "waiting" && (
                      <div className="text-xs text-yellow-600 font-medium mt-1">Waiting: {waitTime} mins</div>
                    )}
                    {visit.consultationStartTime && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                        <Stethoscope className="h-3 w-3" />
                        Started: {formatTime(visit.consultationStartTime)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge className={`${getVisitTypeColor(visit.visitType)} text-xs`}>{visit.visitType}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${getStatusColor(visit.status)} text-xs`}>{visit.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] truncate" title={visit.chiefComplaint}>
                      {visit.chiefComplaint}
                    </div>
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        {visit.status === "waiting" && onStartConsultation && (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              onStartConsultation(visit)
                            }}
                          >
                            Start
                          </Button>
                        )}
                        {visit.status === "in-consultation" && onCompleteConsultation && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              onCompleteConsultation(visit)
                            }}
                          >
                            Complete
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            onViewDetails(visit)
                          }}
                        >
                          View
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
