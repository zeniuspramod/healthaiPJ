"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ArrowUpDown, ArrowUp, ArrowDown, Users, Bed, Clock, Calendar } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import Link from "next/link"

interface AdmissionsHistoryTableProps {
  admissions: any[]
  onViewDetails: (admission: any) => void
}

type SortField = "patient" | "doctor" | "admissionDate" | "dischargeDate" | "ward" | "duration"
type SortOrder = "asc" | "desc" | null

export function AdmissionsHistoryTable({ admissions, onViewDetails }: AdmissionsHistoryTableProps) {
  const [sortField, setSortField] = useState<SortField | null>("dischargeDate")
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc") // Default: newest first

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null
      if (sortOrder === "asc") {
        setSortOrder("desc")
      } else if (sortOrder === "desc") {
        setSortField(null)
        setSortOrder(null)
      }
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-2 h-4 w-4" />
    }
    if (sortOrder === "asc") {
      return <ArrowUp className="ml-2 h-4 w-4" />
    }
    return <ArrowDown className="ml-2 h-4 w-4" />
  }

  const calculateDuration = (admissionDate: string, dischargeDate: string) => {
    const admission = new Date(admissionDate)
    const discharge = new Date(dischargeDate)
    const diffTime = Math.abs(discharge.getTime() - admission.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const sortedAdmissions = [...admissions].sort((a, b) => {
    if (!sortField || !sortOrder) return 0

    let aValue: any
    let bValue: any

    switch (sortField) {
      case "patient":
        aValue = `${a.patient?.firstName} ${a.patient?.lastName}`.toLowerCase()
        bValue = `${b.patient?.firstName} ${b.patient?.lastName}`.toLowerCase()
        break
      case "doctor":
        aValue = `${a.doctor?.firstName} ${a.doctor?.lastName}`.toLowerCase()
        bValue = `${b.doctor?.firstName} ${b.doctor?.lastName}`.toLowerCase()
        break
      case "admissionDate":
        aValue = new Date(a.admissionDate).getTime()
        bValue = new Date(b.admissionDate).getTime()
        break
      case "dischargeDate":
        aValue = a.dischargeDate ? new Date(a.dischargeDate).getTime() : 0
        bValue = b.dischargeDate ? new Date(b.dischargeDate).getTime() : 0
        break
      case "ward":
        const aBed = a.bed || (a.bedAssignments && a.bedAssignments[0]?.bed)
        const bBed = b.bed || (b.bedAssignments && b.bedAssignments[0]?.bed)
        aValue = aBed?.ward?.name?.toLowerCase() || ""
        bValue = bBed?.ward?.name?.toLowerCase() || ""
        break
      case "duration":
        aValue = a.dischargeDate ? calculateDuration(a.admissionDate, a.dischargeDate) : 0
        bValue = b.dischargeDate ? calculateDuration(b.admissionDate, b.dischargeDate) : 0
        break
      default:
        return 0
    }

    if (aValue < bValue) return sortOrder === "asc" ? -1 : 1
    if (aValue > bValue) return sortOrder === "asc" ? 1 : -1
    return 0
  })

  const getAdmissionTypeColor = (type: string) => {
    switch (type) {
      case "emergency":
        return "bg-red-500"
      case "planned":
        return "bg-blue-500"
      case "transfer":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("patient")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Patient
                {getSortIcon("patient")}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("doctor")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Doctor
                {getSortIcon("doctor")}
              </Button>
            </TableHead>
            <TableHead>Diagnosis</TableHead>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("ward")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Ward/Bed
                {getSortIcon("ward")}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("admissionDate")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Admission Date
                {getSortIcon("admissionDate")}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("dischargeDate")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Discharge Date
                {getSortIcon("dischargeDate")}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                onClick={() => handleSort("duration")}
                className="hover:bg-transparent p-0 h-auto font-semibold"
              >
                Duration
                {getSortIcon("duration")}
              </Button>
            </TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedAdmissions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                No discharge history found
              </TableCell>
            </TableRow>
          ) : (
            sortedAdmissions.map((admission) => {
              const patient = admission.patient
              const doctor = admission.doctor
              const bed = admission.bed || (admission.bedAssignments && admission.bedAssignments[0]?.bed)
              const ward = bed?.ward
              const duration = admission.dischargeDate
                ? calculateDuration(admission.admissionDate, admission.dischargeDate)
                : 0

              return (
                <TableRow key={admission.id} className="hover:bg-muted/50">
                  <TableCell>
                    <div className="space-y-1">
                      <Link
                        href={`/dashboard/patients/${patient?.id}`}
                        className="font-medium hover:underline text-[#1E3A5F]"
                      >
                        {patient?.firstName} {patient?.lastName}
                      </Link>
                      <div className="text-xs text-muted-foreground">MRN: {patient?.mrn}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm">
                        Dr. {doctor?.firstName} {doctor?.lastName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] truncate text-sm" title={admission.diagnosis}>
                      {admission.diagnosis}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Bed className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm">{bed ? `${bed.bedNumber} - ${ward?.name}` : "No Bed Assigned"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm">{formatDate(admission.admissionDate)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm">
                        {admission.dischargeDate ? formatDate(admission.dischargeDate) : "N/A"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {duration} {duration === 1 ? "day" : "days"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${getAdmissionTypeColor(admission.admissionType)} text-white text-xs`}>
                      {admission.admissionType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => onViewDetails(admission)}>
                      View Details
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
