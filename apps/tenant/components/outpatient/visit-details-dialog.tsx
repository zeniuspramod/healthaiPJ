"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { User, Stethoscope, Calendar, Clock, FileText, Pill, Activity } from "lucide-react"
import { formatDateTime, formatTime } from "@/lib/utils/date-utils"

interface VisitDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  visit: any
}

export function VisitDetailsDialog({ open, onOpenChange, visit }: VisitDetailsDialogProps) {
  if (!visit) return null

  const patient = visit.patient
  const doctor = visit.doctor

  // Parse vital signs from notes if they exist
  const vitalSignsMatch = visit.notes?.match(/VITAL SIGNS:\n([^\n]+)/)
  const vitalSigns = vitalSignsMatch ? vitalSignsMatch[1] : null

  // Parse lab orders from notes
  const labOrdersMatch = visit.notes?.match(/LAB ORDERS:\n((?:\d+\. .+\n?)+)/)
  const labOrders = labOrdersMatch ? labOrdersMatch[1].trim().split('\n') : []

  // Parse follow-up date from notes
  const followUpMatch = visit.notes?.match(/FOLLOW-UP: (.+)/)
  const followUpDate = followUpMatch ? followUpMatch[1] : null

  // Parse consultation fee from notes
  const feeMatch = visit.notes?.match(/CONSULTATION FEE: ₹(.+)/)
  const consultationFee = feeMatch ? feeMatch[1] : null

  // Clean notes (remove parsed sections)
  let cleanNotes = visit.notes || ""
  if (vitalSignsMatch) cleanNotes = cleanNotes.replace(/VITAL SIGNS:\n[^\n]+\n\n/, "")
  if (labOrdersMatch) cleanNotes = cleanNotes.replace(/\n\nLAB ORDERS:\n(?:\d+\. .+\n?)+/, "")
  if (followUpMatch) cleanNotes = cleanNotes.replace(/\n\nFOLLOW-UP: .+/, "")
  if (feeMatch) cleanNotes = cleanNotes.replace(/\n\nCONSULTATION FEE: ₹.+/, "")

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-500"
      case "in-consultation":
        return "bg-blue-500"
      case "completed":
        return "bg-green-500"
      case "cancelled":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getVisitTypeColor = (type: string) => {
    switch (type) {
      case "new":
        return "bg-purple-500"
      case "follow-up":
        return "bg-blue-500"
      case "emergency":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Visit Details - Queue #{visit.queueNumber}</DialogTitle>
          <DialogDescription>Complete consultation information</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Patient & Visit Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <User className="h-4 w-4" />
                Patient Information
              </div>
              <div className="space-y-2 pl-6">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium">
                    {patient?.firstName} {patient?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">MRN</p>
                  <p className="font-medium">{patient?.mrn}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Gender</p>
                  <p className="font-medium capitalize">{patient?.gender}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Stethoscope className="h-4 w-4" />
                Doctor Information
              </div>
              <div className="space-y-2 pl-6">
                <div>
                  <p className="text-sm text-muted-foreground">Doctor</p>
                  <p className="font-medium">
                    Dr. {doctor?.firstName} {doctor?.lastName}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Visit Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Calendar className="h-4 w-4" />
              Visit Information
            </div>
            <div className="grid grid-cols-2 gap-4 pl-6">
              <div>
                <p className="text-sm text-muted-foreground">Visit Date</p>
                <p className="font-medium">{formatDateTime(visit.visitDate)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Queue Number</p>
                <p className="font-medium text-lg">#{visit.queueNumber}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Visit Type</p>
                <Badge className={`${getVisitTypeColor(visit.visitType)} text-white`}>
                  {visit.visitType}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge className={`${getStatusColor(visit.status)} text-white`}>{visit.status}</Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Check-in Time</p>
                <p className="font-medium">{formatTime(visit.checkInTime)}</p>
              </div>
              {visit.consultationStartTime && (
                <div>
                  <p className="text-sm text-muted-foreground">Consultation Started</p>
                  <p className="font-medium">{formatTime(visit.consultationStartTime)}</p>
                </div>
              )}
              {visit.consultationEndTime && (
                <div>
                  <p className="text-sm text-muted-foreground">Consultation Ended</p>
                  <p className="font-medium">{formatTime(visit.consultationEndTime)}</p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Chief Complaint & Symptoms */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <FileText className="h-4 w-4" />
              Chief Complaint
            </div>
            <div className="pl-6">
              <p className="text-sm">{visit.chiefComplaint}</p>
              {visit.symptoms && visit.symptoms.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground">Symptoms:</p>
                  <p className="text-sm">{visit.symptoms.join(", ")}</p>
                </div>
              )}
            </div>
          </div>

          {/* Vital Signs */}
          {vitalSigns && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Activity className="h-4 w-4" />
                  Vital Signs
                </div>
                <div className="pl-6">
                  <p className="text-sm">{vitalSigns}</p>
                </div>
              </div>
            </>
          )}

          {/* Diagnosis */}
          {visit.diagnosis && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  Diagnosis
                </div>
                <div className="pl-6">
                  <p className="text-sm">{visit.diagnosis}</p>
                </div>
              </div>
            </>
          )}

          {/* Prescriptions */}
          {visit.prescription && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Pill className="h-4 w-4" />
                  Prescriptions
                </div>
                <div className="pl-6">
                  <div className="space-y-1">
                    {visit.prescription.split('\n').map((med: string, idx: number) => (
                      <p key={idx} className="text-sm">
                        {idx + 1}. {med}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Lab Orders */}
          {labOrders.length > 0 && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  Lab Orders
                </div>
                <div className="pl-6">
                  <div className="space-y-1">
                    {labOrders.map((order: string, idx: number) => (
                      <p key={idx} className="text-sm">
                        {order}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Clinical Notes */}
          {cleanNotes.trim() && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  Clinical Notes
                </div>
                <div className="pl-6">
                  <p className="text-sm whitespace-pre-wrap">{cleanNotes.trim()}</p>
                </div>
              </div>
            </>
          )}

          {/* Follow-up & Fee */}
          {(followUpDate || consultationFee) && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4 pl-6">
                {followUpDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Follow-up Date</p>
                    <p className="font-medium">{followUpDate}</p>
                  </div>
                )}
                {consultationFee && (
                  <div>
                    <p className="text-sm text-muted-foreground">Consultation Fee</p>
                    <p className="font-medium">₹{consultationFee}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
