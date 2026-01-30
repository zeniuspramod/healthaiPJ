"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { Calendar, User, Stethoscope, Target, Pill, Scissors, ClipboardCheck, Edit } from "lucide-react"
import { format } from "date-fns"

interface TreatmentPlan {
  id: string
  patientId: string
  doctorId: string
  diagnosis: string
  goals?: string
  medications?: string
  procedures?: string
  followUp?: string
  startDate: string
  endDate?: string
  status: string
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
  createdAt: string
}

interface ViewTreatmentPlanDialogProps {
  plan: TreatmentPlan
  open: boolean
  onOpenChange: (open: boolean) => void
  onPlanUpdated: () => void
}

export function ViewTreatmentPlanDialog({
  plan,
  open,
  onOpenChange,
  onPlanUpdated,
}: ViewTreatmentPlanDialogProps) {
  const { toast } = useToast()
  const [updating, setUpdating] = useState(false)

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-blue-100 text-blue-800"
      case "on-hold":
        return "bg-yellow-100 text-yellow-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    setUpdating(true)
    try {
      const response = await fetch(`/api/treatment-plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error("Failed to update status")
      }

      toast({
        title: "Status Updated",
        description: `Treatment plan status changed to ${newStatus}`,
      })

      onPlanUpdated()
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to update treatment plan status",
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Treatment Plan Details</DialogTitle>
              <DialogDescription>Complete treatment plan information</DialogDescription>
            </div>
            <Badge variant="secondary" className={getStatusColor(plan.status)}>
              {plan.status}
            </Badge>
          </div>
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
                  {plan.patient.firstName} {plan.patient.lastName}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Date of Birth</Label>
                <p className="font-medium">
                  {format(new Date(plan.patient.dateOfBirth), "MMMM d, yyyy")}
                </p>
              </div>
              {plan.patient.gender && (
                <div>
                  <Label className="text-muted-foreground">Gender</Label>
                  <p className="font-medium capitalize">{plan.patient.gender}</p>
                </div>
              )}
              {plan.patient.mrn && (
                <div>
                  <Label className="text-muted-foreground">MRN</Label>
                  <p className="font-medium">{plan.patient.mrn}</p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t my-4" />

          {/* Treatment Plan Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-lg">Plan Timeline</h3>
            </div>
            <div className="grid grid-cols-2 gap-4 pl-7">
              <div>
                <Label className="text-muted-foreground">Doctor</Label>
                <p className="font-medium">
                  Dr. {plan.doctor.firstName} {plan.doctor.lastName}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Start Date</Label>
                <p className="font-medium">
                  {format(new Date(plan.startDate), "MMMM d, yyyy")}
                </p>
              </div>
              {plan.endDate && (
                <div>
                  <Label className="text-muted-foreground">End Date</Label>
                  <p className="font-medium">
                    {format(new Date(plan.endDate), "MMMM d, yyyy")}
                  </p>
                </div>
              )}
              <div>
                <Label className="text-muted-foreground">Duration</Label>
                <p className="font-medium">
                  {plan.endDate
                    ? `${Math.ceil(
                        (new Date(plan.endDate).getTime() - new Date(plan.startDate).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )} days`
                    : "Ongoing"}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t my-4" />

          {/* Diagnosis */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-lg">Diagnosis</h3>
            </div>
            <div className="pl-7">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{plan.diagnosis}</p>
            </div>
          </div>

          {/* Goals */}
          {plan.goals && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-600" />
                  <h3 className="font-semibold text-lg">Treatment Goals</h3>
                </div>
                <div className="pl-7">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{plan.goals}</p>
                </div>
              </div>
            </>
          )}

          {/* Medications */}
          {plan.medications && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-red-600" />
                  <h3 className="font-semibold text-lg">Medications</h3>
                </div>
                <div className="pl-7">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
                      {plan.medications}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Procedures */}
          {plan.procedures && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Scissors className="h-5 w-5 text-orange-600" />
                  <h3 className="font-semibold text-lg">Procedures</h3>
                </div>
                <div className="pl-7">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{plan.procedures}</p>
                </div>
              </div>
            </>
          )}

          {/* Follow-up */}
          {plan.followUp && (
            <>
              <div className="border-t my-4" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-blue-600" />
                  <h3 className="font-semibold text-lg">Follow-up Instructions</h3>
                </div>
                <div className="pl-7">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{plan.followUp}</p>
                </div>
              </div>
            </>
          )}

          <div className="border-t my-4" />

          {/* Status Update Actions */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-gray-600" />
              <h3 className="font-semibold text-lg">Update Status</h3>
            </div>
            <div className="pl-7 flex gap-2">
              {plan.status !== "active" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleStatusChange("active")}
                  disabled={updating}
                  className="bg-green-50 hover:bg-green-100"
                >
                  Mark as Active
                </Button>
              )}
              {plan.status !== "completed" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleStatusChange("completed")}
                  disabled={updating}
                  className="bg-blue-50 hover:bg-blue-100"
                >
                  Mark as Completed
                </Button>
              )}
              {plan.status !== "on-hold" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleStatusChange("on-hold")}
                  disabled={updating}
                  className="bg-yellow-50 hover:bg-yellow-100"
                >
                  Put On Hold
                </Button>
              )}
              {plan.status !== "cancelled" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleStatusChange("cancelled")}
                  disabled={updating}
                  className="bg-red-50 hover:bg-red-100"
                >
                  Cancel Plan
                </Button>
              )}
            </div>
          </div>

          {/* Record Metadata */}
          <div className="border-t my-4" />
          <div className="pl-7 text-xs text-muted-foreground">
            Plan created on {format(new Date(plan.createdAt), "MMMM d, yyyy 'at' h:mm a")}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
