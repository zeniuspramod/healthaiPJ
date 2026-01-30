"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { Loader2, Activity } from "lucide-react"

interface StartConsultationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  visit: any
  onSuccess: () => void
}

export function StartConsultationDialog({
  open,
  onOpenChange,
  visit,
  onSuccess,
}: StartConsultationDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [vitalSigns, setVitalSigns] = useState({
    bloodPressure: "",
    heartRate: "",
    temperature: "",
    respiratoryRate: "",
    oxygenSaturation: "",
    weight: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    setLoading(true)
    try {
      const response = await fetch(`/api/outpatient/visits/${visit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "in-consultation",
          consultationStartTime: new Date().toISOString(),
          ...vitalSigns,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to start consultation")
      }

      toast({
        title: "Consultation Started",
        description: `Now consulting with ${visit.patient.firstName} ${visit.patient.lastName}`,
      })

      onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      console.error("Start consultation error:", error)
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Start Consultation</DialogTitle>
          <DialogDescription>
            Record vital signs for {visit?.patient?.firstName} {visit?.patient?.lastName} (Queue #{visit?.queueNumber})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg border p-4 bg-muted/50">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Vital Signs</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bloodPressure">Blood Pressure</Label>
                <Input
                  id="bloodPressure"
                  placeholder="120/80"
                  value={vitalSigns.bloodPressure}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, bloodPressure: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="heartRate">Heart Rate (bpm)</Label>
                <Input
                  id="heartRate"
                  type="number"
                  placeholder="72"
                  value={vitalSigns.heartRate}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, heartRate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature (°F)</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.1"
                  placeholder="98.6"
                  value={vitalSigns.temperature}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, temperature: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="respiratoryRate">Respiratory Rate (breaths/min)</Label>
                <Input
                  id="respiratoryRate"
                  type="number"
                  placeholder="16"
                  value={vitalSigns.respiratoryRate}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, respiratoryRate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="oxygenSaturation">Oxygen Saturation (%)</Label>
                <Input
                  id="oxygenSaturation"
                  type="number"
                  step="0.1"
                  placeholder="98"
                  value={vitalSigns.oxygenSaturation}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, oxygenSaturation: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  placeholder="70"
                  value={vitalSigns.weight}
                  onChange={(e) => setVitalSigns({ ...vitalSigns, weight: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border p-4 bg-blue-50 dark:bg-blue-950">
            <p className="text-sm">
              <strong>Chief Complaint:</strong> {visit?.chiefComplaint}
            </p>
            {visit?.symptoms && visit.symptoms.length > 0 && (
              <p className="text-sm mt-2">
                <strong>Symptoms:</strong> {visit.symptoms.join(", ")}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Start Consultation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
