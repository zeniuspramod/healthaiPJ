"use client"

import { useState } from "react"
import { format } from "date-fns"
import {
  Calendar,
  Clock,
  User,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Stethoscope,
  Pill,
  ClipboardList,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@healthai/ui"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Label } from "@healthai/ui"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@healthai/ui"

import { useAppointment, updateAppointment } from "@/lib/hooks/use-appointments"
import { cn } from "@/lib/utils"
import type { AppointmentStatus } from "@/lib/types"

interface AppointmentDetailsDialogProps {
  appointmentId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onAppointmentUpdated?: () => void
}

interface CompletionData {
  diagnosis: string
  prescription: string
  remarks: string
  followUpRequired: boolean
  followUpNotes: string
}

export function AppointmentDetailsDialog({
  appointmentId,
  open,
  onOpenChange,
  onAppointmentUpdated,
}: AppointmentDetailsDialogProps) {
  const { appointment, isLoading, isError, mutate } = useAppointment(appointmentId)
  const [isUpdating, setIsUpdating] = useState(false)
  const [showCompletionForm, setShowCompletionForm] = useState(false)
  const [completionData, setCompletionData] = useState<CompletionData>({
    diagnosis: "",
    prescription: "",
    remarks: "",
    followUpRequired: false,
    followUpNotes: "",
  })

  const handleStatusChange = async (newStatus: AppointmentStatus, additionalData?: Partial<CompletionData>) => {
    if (!appointmentId) return

    setIsUpdating(true)
    try {
      const updateData: any = { status: newStatus }

      // Add completion data to metadata if completing appointment
      if (newStatus === "completed" && additionalData) {
        updateData.metadata = {
          ...appointment?.metadata,
          completionData: additionalData,
          completedAt: new Date().toISOString(),
        }
      }

      await updateAppointment(appointmentId, updateData)
      await mutate() // Refresh local data
      onAppointmentUpdated?.() // Notify parent
      toast.success(`Appointment ${newStatus}`)

      // Reset form and close completion dialog
      if (showCompletionForm) {
        setShowCompletionForm(false)
        setCompletionData({
          diagnosis: "",
          prescription: "",
          remarks: "",
          followUpRequired: false,
          followUpNotes: "",
        })
      }
    } catch (error) {
      toast.error("Failed to update appointment status")
      console.error(error)
    } finally {
      setIsUpdating(false)
    }
  }

  // Get next status in the workflow
  const getNextStatus = (currentStatus: string): AppointmentStatus | null => {
    const statusFlow: Record<string, AppointmentStatus> = {
      scheduled: "confirmed",
      confirmed: "checked-in",
      "checked-in": "completed",
    }
    return statusFlow[currentStatus] || null
  }

  // Get status button label
  const getStatusButtonLabel = (currentStatus: string): string => {
    const labels: Record<string, string> = {
      scheduled: "Confirm Appointment",
      confirmed: "Check In Patient",
      "checked-in": "Complete Visit",
    }
    return labels[currentStatus] || "Update"
  }

  // Get status button icon
  const getStatusButtonIcon = (currentStatus: string) => {
    const icons: Record<string, any> = {
      scheduled: CheckCircle2,
      confirmed: User,
      "checked-in": Stethoscope,
    }
    return icons[currentStatus] || CheckCircle2
  }

  const handleNextStatus = () => {
    const nextStatus = getNextStatus(appointment?.status || "")

    // If moving to completed, show completion form
    if (nextStatus === "completed") {
      setShowCompletionForm(true)
    } else if (nextStatus) {
      handleStatusChange(nextStatus)
    }
  }

  const handleCompleteAppointment = () => {
    handleStatusChange("completed", completionData)
  }

  return (
    <>
      {/* Main Appointment Details Dialog */}
      <Dialog open={open && !showCompletionForm} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
            <DialogDescription>View and manage appointment information.</DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : isError || !appointment ? (
            <div className="flex h-40 flex-col items-center justify-center text-destructive">
              <AlertCircle className="mb-2 h-8 w-8" />
              <p>Failed to load appointment details</p>
            </div>
          ) : (
            <>
              <div className="space-y-6 overflow-y-auto pr-2 flex-1">
                {/* Added scrollable container */}
                {/* Header Status & Type */}
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <Badge
                      variant={
                        appointment.status === "completed"
                          ? "default"
                          : appointment.status === "cancelled"
                            ? "destructive"
                            : "outline"
                      }
                      className={cn(
                        "capitalize",
                        appointment.status === "completed" && "bg-green-600",
                        appointment.status === "confirmed" && "bg-blue-600 text-white",
                        appointment.status === "checked-in" && "bg-purple-600 text-white"
                      )}
                    >
                      {appointment.status === "checked-in" ? "Checked In" : appointment.status}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {appointment.type}
                    </Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">ID: {appointment.id.slice(0, 8)}</span>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Patient Info */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Patient</h4>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      <span className="font-medium">
                        {appointment.patient.firstName} {appointment.patient.lastName}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-6">{appointment.patient.email}</p>
                    <p className="text-xs text-muted-foreground pl-6">{appointment.patient.phone}</p>
                  </div>

                  {/* Doctor Info */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Doctor</h4>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      <span className="font-medium">
                        Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-6">{appointment.doctor.email}</p>
                  </div>

                  {/* Date & Time */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Date & Time</h4>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span>{format(new Date(appointment.appointmentDate), "MMMM d, yyyy")}</span>
                    </div>
                    <div className="flex items-center gap-2 pl-6">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(appointment.appointmentDate), "h:mm a")} ({appointment.duration} min)
                      </span>
                    </div>
                  </div>

                  {/* Reason */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Reason</h4>
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 text-primary" />
                      <span>{appointment.reasonForVisit}</span>
                    </div>
                  </div>
                </div>

                {appointment.notes && (
                  <div className="space-y-1 rounded-md bg-muted p-3">
                    <h4 className="text-sm font-medium">Appointment Notes</h4>
                    <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                  </div>
                )}

                {/* Clinical Details for Completed Appointments */}
                {appointment.status === "completed" && (
                  <>
                    <Separator />
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-primary" />
                        Clinical Summary
                      </h3>

                      {appointment.metadata?.completionData ? (
                        <>
                          {/* Diagnosis */}
                          {appointment.metadata.completionData.diagnosis && (
                            <div className="space-y-2 rounded-lg border bg-card p-4">
                              <div className="flex items-center gap-2">
                                <ClipboardList className="h-4 w-4 text-primary" />
                                <h4 className="font-semibold">Diagnosis</h4>
                              </div>
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap pl-6">
                                {appointment.metadata.completionData.diagnosis}
                              </p>
                            </div>
                          )}

                          {/* Prescription */}
                          {appointment.metadata.completionData.prescription && (
                            <div className="space-y-2 rounded-lg border bg-card p-4">
                              <div className="flex items-center gap-2">
                                <Pill className="h-4 w-4 text-primary" />
                                <h4 className="font-semibold">Prescription</h4>
                              </div>
                              <div className="text-sm text-muted-foreground whitespace-pre-wrap pl-6">
                                {appointment.metadata.completionData.prescription.split("\n").map(
                                  (line: string, idx: number) =>
                                    line.trim() && (
                                      <div key={idx} className="flex items-start gap-2 mb-1">
                                        <span className="text-primary mt-1">•</span>
                                        <span>{line.trim()}</span>
                                      </div>
                                    )
                                )}
                              </div>
                            </div>
                          )}

                          {/* Clinical Remarks */}
                          {appointment.metadata.completionData.remarks && (
                            <div className="space-y-2 rounded-lg border bg-card p-4">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-primary" />
                                <h4 className="font-semibold">Clinical Remarks</h4>
                              </div>
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap pl-6">
                                {appointment.metadata.completionData.remarks}
                              </p>
                            </div>
                          )}

                          {/* Follow-up */}
                          {appointment.metadata.completionData.followUpRequired && (
                            <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-4">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-blue-600" />
                                <h4 className="font-semibold text-blue-900">Follow-up Required</h4>
                              </div>
                              {appointment.metadata.completionData.followUpNotes && (
                                <p className="text-sm text-blue-800 whitespace-pre-wrap pl-6">
                                  {appointment.metadata.completionData.followUpNotes}
                                </p>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="rounded-lg border border-dashed bg-muted/50 p-6 text-center">
                          <p className="text-sm text-muted-foreground">
                            No clinical details recorded for this appointment.
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Clinical details are added when completing an appointment.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
              {/* Close scrollable container */}

              <Separator />

              <DialogFooter className="gap-2 sm:justify-between">
                {/* Footer stays at bottom */}
                <div className="flex gap-2">
                  {/* Sequential status flow buttons */}
                  {appointment.status !== "completed" && appointment.status !== "cancelled" && (
                    <>
                      {getNextStatus(appointment.status) && (
                        <Button variant="default" size="sm" onClick={handleNextStatus} disabled={isUpdating}>
                          {(() => {
                            const Icon = getStatusButtonIcon(appointment.status)
                            return <Icon className="mr-2 h-4 w-4" />
                          })()}
                          {getStatusButtonLabel(appointment.status)}
                        </Button>
                      )}

                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-destructive text-destructive hover:bg-destructive/10"
                            disabled={isUpdating}
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            Cancel Appointment
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Cancel Appointment?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will cancel the appointment for {appointment.patient.firstName}{" "}
                              {appointment.patient.lastName}. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Keep Appointment</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleStatusChange("cancelled")}
                            >
                              Yes, Cancel Appointment
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  )}
                </div>

                <Button variant="secondary" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Completion Form Dialog */}
      <Dialog open={showCompletionForm} onOpenChange={setShowCompletionForm}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary" />
              Complete Appointment
            </DialogTitle>
            <DialogDescription>
              Add clinical notes, diagnosis, and prescription details before completing the visit.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Patient Info Summary */}
            {appointment && (
              <div className="rounded-lg bg-muted p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {appointment.patient.firstName} {appointment.patient.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{appointment.reasonForVisit}</p>
                  </div>
                  <Badge variant="outline">{format(new Date(appointment.appointmentDate), "MMM d, yyyy")}</Badge>
                </div>
              </div>
            )}

            {/* Diagnosis */}
            <div className="space-y-2">
              <Label htmlFor="diagnosis" className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" />
                Diagnosis <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="diagnosis"
                placeholder="Enter primary diagnosis and any secondary conditions..."
                value={completionData.diagnosis}
                onChange={(e) => setCompletionData({ ...completionData, diagnosis: e.target.value })}
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">Include ICD codes if applicable</p>
            </div>

            {/* Prescription */}
            <div className="space-y-2">
              <Label htmlFor="prescription" className="flex items-center gap-2">
                <Pill className="h-4 w-4 text-primary" />
                Prescription
              </Label>
              <Textarea
                id="prescription"
                placeholder="List medications, dosage, frequency, and duration...&#10;Example: Amoxicillin 500mg, 3 times daily, 7 days"
                value={completionData.prescription}
                onChange={(e) => setCompletionData({ ...completionData, prescription: e.target.value })}
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">One medication per line with complete instructions</p>
            </div>

            {/* Clinical Remarks */}
            <div className="space-y-2">
              <Label htmlFor="remarks" className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Clinical Remarks <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="remarks"
                placeholder="Document examination findings, treatment provided, patient response, and any other relevant clinical notes..."
                value={completionData.remarks}
                onChange={(e) => setCompletionData({ ...completionData, remarks: e.target.value })}
                rows={5}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                Include vital signs, examination findings, and treatment details
              </p>
            </div>

            {/* Follow-up */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="followUp"
                  checked={completionData.followUpRequired}
                  onChange={(e) => setCompletionData({ ...completionData, followUpRequired: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="followUp" className="cursor-pointer font-medium">
                  Follow-up Required
                </Label>
              </div>

              {completionData.followUpRequired && (
                <div className="space-y-2 pl-6">
                  <Label htmlFor="followUpNotes">Follow-up Instructions</Label>
                  <Textarea
                    id="followUpNotes"
                    placeholder="Specify when patient should return and what to monitor..."
                    value={completionData.followUpNotes}
                    onChange={(e) => setCompletionData({ ...completionData, followUpNotes: e.target.value })}
                    rows={2}
                    className="resize-none"
                  />
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowCompletionForm(false)
                setCompletionData({
                  diagnosis: "",
                  prescription: "",
                  remarks: "",
                  followUpRequired: false,
                  followUpNotes: "",
                })
              }}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCompleteAppointment}
              disabled={isUpdating || !completionData.diagnosis || !completionData.remarks}
            >
              {isUpdating ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Completing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Complete Appointment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
