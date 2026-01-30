"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Calendar, User, Stethoscope, FileText, Pill, ClipboardList } from "lucide-react"
import { format } from "date-fns"

interface MedicalRecord {
  id: string
  patientId: string
  doctorId: string
  visitDate: string
  chiefComplaint: string
  symptoms?: string
  diagnosis: string
  prescription?: string
  notes: string
  patient: {
    firstName: string
    lastName: string
    dateOfBirth: string
    gender?: string
    mrn?: string
  }
  doctor: {
    firstName: string
    lastName: string
  }
  createdAt?: string
}

interface ViewMedicalRecordDialogProps {
  record: MedicalRecord
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ViewMedicalRecordDialog({
  record,
  open,
  onOpenChange,
}: ViewMedicalRecordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Medical Record Details</DialogTitle>
          <DialogDescription>
            Complete medical record information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Patient Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-[#FF6B35]" />
              <h3 className="font-semibold text-lg">Patient Information</h3>
            </div>
            <div className="grid grid-cols-2 gap-4 pl-7">
              <div>
                <Label className="text-muted-foreground">Name</Label>
                <p className="font-medium">
                  {record.patient.firstName} {record.patient.lastName}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Date of Birth</Label>
                <p className="font-medium">
                  {format(new Date(record.patient.dateOfBirth), "MMMM d, yyyy")}
                </p>
              </div>
              {record.patient.gender && (
                <div>
                  <Label className="text-muted-foreground">Gender</Label>
                  <p className="font-medium capitalize">{record.patient.gender}</p>
                </div>
              )}
              {record.patient.mrn && (
                <div>
                  <Label className="text-muted-foreground">MRN</Label>
                  <p className="font-medium">{record.patient.mrn}</p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t my-4" />

          {/* Visit Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-lg">Visit Information</h3>
            </div>
            <div className="grid grid-cols-2 gap-4 pl-7">
              <div>
                <Label className="text-muted-foreground">Visit Date</Label>
                <p className="font-medium">
                  {format(new Date(record.visitDate), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Doctor</Label>
                <p className="font-medium">
                  Dr. {record.doctor.firstName} {record.doctor.lastName}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t my-4" />

          {/* Chief Complaint */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold text-lg">Chief Complaint</h3>
            </div>
            <div className="pl-7">
              <p className="text-sm leading-relaxed">{record.chiefComplaint}</p>
            </div>
          </div>

          {/* Symptoms */}
          {record.symptoms && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-orange-600" />
                  <h3 className="font-semibold text-lg">Symptoms</h3>
                </div>
                <div className="pl-7">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{record.symptoms}</p>
                </div>
              </div>
            </>
          )}

          <div className="border-t my-4" />

          {/* Diagnosis */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-lg">Diagnosis</h3>
            </div>
            <div className="pl-7">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{record.diagnosis}</p>
            </div>
          </div>

          {/* Prescription */}
          {record.prescription && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-red-600" />
                  <h3 className="font-semibold text-lg">Prescription</h3>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    Available
                  </Badge>
                </div>
                <div className="pl-7">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
                      {record.prescription}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="border-t my-4" />

          {/* Additional Notes */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-600" />
              <h3 className="font-semibold text-lg">Additional Notes</h3>
            </div>
            <div className="pl-7">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{record.notes}</p>
            </div>
          </div>

          {/* Record Metadata */}
          {record.createdAt && (
            <>
              <div className="border-t my-4" />
              <div className="pl-7 text-xs text-muted-foreground">
                Record created on {format(new Date(record.createdAt), "MMMM d, yyyy 'at' h:mm a")}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
