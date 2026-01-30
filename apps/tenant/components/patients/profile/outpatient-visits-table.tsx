"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Stethoscope } from "lucide-react"

interface OutpatientVisit {
  id: string
  visitDate: string
  visitType: string
  status: string
  queueNumber?: string | null
  checkInTime?: string | null
  checkOutTime?: string | null
  chiefComplaint?: string | null
  diagnosis?: string | null
  prescription?: string | null
  notes?: string | null
  doctorId: string
}

interface OutpatientVisitsTableProps {
  outpatientVisits: OutpatientVisit[]
}

export function OutpatientVisitsTable({ outpatientVisits }: OutpatientVisitsTableProps) {
  if (!outpatientVisits || outpatientVisits.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Outpatient Visits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No outpatient visits found.</p>
        </CardContent>
      </Card>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-100 text-yellow-800"
      case "in-consultation":
        return "bg-blue-100 text-blue-800"
      case "completed":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getVisitTypeColor = (type: string) => {
    switch (type) {
      case "emergency":
        return "bg-red-100 text-red-800"
      case "new":
        return "bg-blue-100 text-blue-800"
      case "follow-up":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5" />
          Outpatient Visits ({outpatientVisits.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {outpatientVisits.map((visit) => (
            <div key={visit.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{formatDateTime(visit.visitDate)}</p>
                  {visit.queueNumber && (
                    <p className="text-xs text-muted-foreground">Queue: {visit.queueNumber}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Badge className={getStatusColor(visit.status)}>
                    {visit.status}
                  </Badge>
                  <Badge className={getVisitTypeColor(visit.visitType)}>
                    {visit.visitType}
                  </Badge>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                {visit.checkInTime && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Check-in:</span>
                    <p>{formatDateTime(visit.checkInTime)}</p>
                  </div>
                )}
                {visit.checkOutTime && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Check-out:</span>
                    <p>{formatDateTime(visit.checkOutTime)}</p>
                  </div>
                )}
              </div>
              
              {visit.chiefComplaint && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Chief Complaint:</span>
                  <p className="text-sm">{visit.chiefComplaint}</p>
                </div>
              )}
              
              {visit.diagnosis && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Diagnosis:</span>
                  <p className="text-sm">{visit.diagnosis}</p>
                </div>
              )}
              
              {visit.prescription && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Prescription:</span>
                  <p className="text-sm">{visit.prescription}</p>
                </div>
              )}
              
              {visit.notes && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Notes:</span>
                  <p className="text-sm">{visit.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
