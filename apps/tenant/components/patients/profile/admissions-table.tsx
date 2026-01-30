"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Building2 } from "lucide-react"

interface Admission {
  id: string
  admissionDate: string
  dischargeDate?: string | null
  status: string
  admissionType: string
  diagnosis: string
  treatmentPlan?: string
  notes?: string
  doctorId: string
  bedAssignments?: Array<{
    id: string
    assignedDate: string
    releasedDate?: string | null
    bed: {
      id: string
      bedNumber: string
      ward: {
        id: string
        name: string
        floor?: string | null
      }
    }
  }>
}

interface AdmissionsTableProps {
  admissions: Admission[]
}

export function AdmissionsTable({ admissions }: AdmissionsTableProps) {
  if (!admissions || admissions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Inpatient Admissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No inpatient admissions found.</p>
        </CardContent>
      </Card>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "admitted":
        return "bg-blue-100 text-blue-800"
      case "discharged":
        return "bg-green-100 text-green-800"
      case "transferred":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getAdmissionTypeColor = (type: string) => {
    switch (type) {
      case "emergency":
        return "bg-red-100 text-red-800"
      case "planned":
        return "bg-blue-100 text-blue-800"
      case "transfer":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Inpatient Admissions ({admissions.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {admissions.map((admission) => {
            const currentBed = admission.bedAssignments?.find(ba => !ba.releasedDate)
            
            return (
              <div key={admission.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{admission.diagnosis}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(admission.status)}>
                      {admission.status}
                    </Badge>
                    <Badge className={getAdmissionTypeColor(admission.admissionType)}>
                      {admission.admissionType}
                    </Badge>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Admitted:</span>
                    <p>{formatDateTime(admission.admissionDate)}</p>
                  </div>
                  {admission.dischargeDate && (
                    <div>
                      <span className="text-xs font-medium text-muted-foreground">Discharged:</span>
                      <p>{formatDateTime(admission.dischargeDate)}</p>
                    </div>
                  )}
                </div>
                
                {currentBed && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Current Bed:</span>
                    <p className="text-sm">
                      {currentBed.bed.ward.name} - Bed {currentBed.bed.bedNumber}
                      {currentBed.bed.ward.floor && ` (Floor ${currentBed.bed.ward.floor})`}
                    </p>
                  </div>
                )}
                
                {admission.treatmentPlan && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Treatment Plan:</span>
                    <p className="text-sm">{admission.treatmentPlan}</p>
                  </div>
                )}
                
                {admission.notes && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Notes:</span>
                    <p className="text-sm">{admission.notes}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
