"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { formatDateTime } from "@/lib/utils/date-utils"
import { FileText } from "lucide-react"

interface MedicalRecord {
  id: string
  visitDate: string
  chiefComplaint: string
  symptoms?: string
  diagnosis: string
  prescription?: string
  notes: string
  doctor?: {
    id: string
    firstName: string
    lastName: string
  }
}

interface MedicalRecordsTableProps {
  medicalRecords: MedicalRecord[]
}

export function MedicalRecordsTable({ medicalRecords }: MedicalRecordsTableProps) {
  if (!medicalRecords || medicalRecords.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Medical Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No medical records found.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Medical Records ({medicalRecords.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {medicalRecords.map((record) => (
            <div key={record.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{formatDateTime(record.visitDate)}</p>
                  {record.doctor && (
                    <p className="text-xs text-muted-foreground">
                      Dr. {record.doctor.firstName} {record.doctor.lastName}
                    </p>
                  )}
                </div>
                <Badge variant="outline">{record.diagnosis}</Badge>
              </div>
              
              <div className="space-y-1">
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Chief Complaint:</span>
                  <p className="text-sm">{record.chiefComplaint}</p>
                </div>
                
                {record.symptoms && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Symptoms:</span>
                    <p className="text-sm">{record.symptoms}</p>
                  </div>
                )}
                
                {record.prescription && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Prescription:</span>
                    <p className="text-sm">{record.prescription}</p>
                  </div>
                )}
                
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Notes:</span>
                  <p className="text-sm">{record.notes}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
