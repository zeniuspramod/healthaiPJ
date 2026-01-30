"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { Loader2, FileText, Pill } from "lucide-react"

interface CompleteConsultationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  visit: any
  onSuccess: () => void
}

export function CompleteConsultationDialog({
  open,
  onOpenChange,
  visit,
  onSuccess,
}: CompleteConsultationDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    diagnosis: "",
    notes: "",
    prescriptions: "",
    labOrders: "",
    followUpDate: "",
    consultationFee: "500",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.diagnosis) {
      toast({
        title: "Missing Information",
        description: "Please provide a diagnosis",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // Build notes with lab orders and follow-up info
      let notesContent = formData.notes

      if (formData.labOrders) {
        const labOrdersList = formData.labOrders
          .split("\n")
          .filter((l) => l.trim())
        if (labOrdersList.length > 0) {
          notesContent += `\n\nLAB ORDERS:\n${labOrdersList.map((l, i) => `${i + 1}. ${l}`).join("\n")}`
        }
      }

      if (formData.followUpDate) {
        notesContent += `\n\nFOLLOW-UP: ${new Date(formData.followUpDate).toLocaleDateString()}`
      }

      if (formData.consultationFee) {
        notesContent += `\n\nCONSULTATION FEE: ₹${formData.consultationFee}`
      }

      const response = await fetch(`/api/outpatient/visits/${visit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          consultationEndTime: new Date().toISOString(),
          diagnosis: formData.diagnosis,
          notes: notesContent,
          prescriptions: formData.prescriptions
            .split("\n")
            .filter((p) => p.trim())
            .map((p) => ({ medication: p.trim() })),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to complete consultation")
      }

      toast({
        title: "Consultation Completed",
        description: `Consultation for ${visit.patient.firstName} ${visit.patient.lastName} has been completed`,
      })

      onSuccess()
      onOpenChange(false)
      setFormData({
        diagnosis: "",
        notes: "",
        prescriptions: "",
        labOrders: "",
        followUpDate: "",
        consultationFee: "500",
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Complete Consultation</DialogTitle>
          <DialogDescription>
            Finalize consultation for {visit?.patient?.firstName} {visit?.patient?.lastName} (Queue #{visit?.queueNumber})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Patient Info Summary */}
          <div className="rounded-lg border p-4 bg-muted/50">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Patient</p>
                <p className="font-medium">
                  {visit?.patient?.firstName} {visit?.patient?.lastName}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">MRN</p>
                <p className="font-medium">{visit?.patient?.mrn}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Chief Complaint</p>
                <p className="font-medium">{visit?.chiefComplaint}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Visit Type</p>
                <p className="font-medium capitalize">{visit?.visitType}</p>
              </div>
            </div>
          </div>

          {/* Vital Signs Display */}
          {(visit?.bloodPressure || visit?.heartRate || visit?.temperature) && (
            <div className="rounded-lg border p-4">
              <h3 className="font-semibold mb-2 text-sm">Recorded Vital Signs</h3>
              <div className="grid grid-cols-3 gap-3 text-sm">
                {visit.bloodPressure && (
                  <div>
                    <p className="text-muted-foreground">BP</p>
                    <p className="font-medium">{visit.bloodPressure}</p>
                  </div>
                )}
                {visit.heartRate && (
                  <div>
                    <p className="text-muted-foreground">HR</p>
                    <p className="font-medium">{visit.heartRate} bpm</p>
                  </div>
                )}
                {visit.temperature && (
                  <div>
                    <p className="text-muted-foreground">Temp</p>
                    <p className="font-medium">{visit.temperature}°F</p>
                  </div>
                )}
                {visit.oxygenSaturation && (
                  <div>
                    <p className="text-muted-foreground">SpO2</p>
                    <p className="font-medium">{visit.oxygenSaturation}%</p>
                  </div>
                )}
                {visit.respiratoryRate && (
                  <div>
                    <p className="text-muted-foreground">RR</p>
                    <p className="font-medium">{visit.respiratoryRate}/min</p>
                  </div>
                )}
                {visit.weight && (
                  <div>
                    <p className="text-muted-foreground">Weight</p>
                    <p className="font-medium">{visit.weight} kg</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Diagnosis */}
          <div className="space-y-2">
            <Label htmlFor="diagnosis">
              <FileText className="inline h-4 w-4 mr-1" />
              Diagnosis *
            </Label>
            <Textarea
              id="diagnosis"
              placeholder="Enter diagnosis..."
              value={formData.diagnosis}
              onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
              rows={3}
              required
            />
          </div>

          {/* Clinical Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Clinical Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes, observations, treatment plan..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
            />
          </div>

          {/* Prescriptions */}
          <div className="space-y-2">
            <Label htmlFor="prescriptions">
              <Pill className="inline h-4 w-4 mr-1" />
              Prescriptions (one per line)
            </Label>
            <Textarea
              id="prescriptions"
              placeholder="e.g., Paracetamol 500mg - 1 tablet twice daily for 5 days"
              value={formData.prescriptions}
              onChange={(e) => setFormData({ ...formData, prescriptions: e.target.value })}
              rows={4}
            />
          </div>

          {/* Lab Orders */}
          <div className="space-y-2">
            <Label htmlFor="labOrders">Lab Orders (one per line)</Label>
            <Textarea
              id="labOrders"
              placeholder="e.g., Complete Blood Count (CBC)"
              value={formData.labOrders}
              onChange={(e) => setFormData({ ...formData, labOrders: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Follow-up Date */}
            <div className="space-y-2">
              <Label htmlFor="followUpDate">Follow-up Date</Label>
              <Input
                id="followUpDate"
                type="date"
                value={formData.followUpDate}
                onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
              />
            </div>

            {/* Consultation Fee */}
            <div className="space-y-2">
              <Label htmlFor="consultationFee">Consultation Fee (₹)</Label>
              <Input
                id="consultationFee"
                type="number"
                step="0.01"
                value={formData.consultationFee}
                onChange={(e) => setFormData({ ...formData, consultationFee: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Complete Consultation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
