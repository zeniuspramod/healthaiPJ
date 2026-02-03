"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ArrowUpDown } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"

interface OutpatientHistoryTableProps {
  visits: any[]
  doctors: any[]
  onViewDetails: (visit: any) => void
}

type SortField = "visitDate" | "patient" | "doctor" | "diagnosis" | "fee"
type SortDirection = "asc" | "desc"

export function OutpatientHistoryTable({ visits, doctors, onViewDetails }: OutpatientHistoryTableProps) {
  const [sortField, setSortField] = useState<SortField>("visitDate")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection(field === "visitDate" ? "desc" : "asc")
    }
  }

  const sortedVisits = [...visits].sort((a, b) => {
    let comparison = 0

    switch (sortField) {
      case "visitDate":
        comparison = new Date(a.visitDate).getTime() - new Date(b.visitDate).getTime()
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
      case "diagnosis":
        comparison = (a.diagnosis || "").localeCompare(b.diagnosis || "")
        break
      case "fee":
        comparison = (a.consultationFee || 0) - (b.consultationFee || 0)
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
              <SortButton field="visitDate">Visit Date</SortButton>
            </TableHead>
            <TableHead>
              <SortButton field="diagnosis">Diagnosis</SortButton>
            </TableHead>
            <TableHead>Prescription</TableHead>
            <TableHead>
              <SortButton field="fee">Fee</SortButton>
            </TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedVisits.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No completed visits found
              </TableCell>
            </TableRow>
          ) : (
            sortedVisits.map((visit) => {
              const patient = visit.patient
              const doctor = doctors.find((d) => d.id === visit.doctorId)
              const consultationFee = visit.consultationFee || 0

              return (
                <TableRow key={visit.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div>
                      <div className="font-semibold text-[#1E3A5F]">
                        {patient?.firstName} {patient?.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">MRN: {patient?.mrn}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      Dr. {doctor?.firstName} {doctor?.lastName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{formatDateTime(visit.visitDate)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] truncate" title={visit.diagnosis}>
                      {visit.diagnosis || "-"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] truncate" title={visit.prescription}>
                      {visit.prescription
                        ? visit.prescription.split("\n").slice(0, 2).join(", ") +
                          (visit.prescription.split("\n").length > 2 ? "..." : "")
                        : "-"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-lg">₹{consultationFee.toLocaleString()}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        onViewDetails(visit)
                      }}
                    >
                      View Full Record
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
