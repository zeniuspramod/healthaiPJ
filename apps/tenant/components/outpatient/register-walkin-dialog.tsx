"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { Loader2 } from "lucide-react"

interface RegisterWalkinDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patients: any[]
  doctors: any[]
  onSuccess: () => void
}

export function RegisterWalkinDialog({
  open,
  onOpenChange,
  patients,
  doctors,
  onSuccess,
}: RegisterWalkinDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    patientId: "",
    doctorId: "",
    visitType: "new",
    chiefComplaint: "",
    symptoms: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.patientId || !formData.doctorId || !formData.chiefComplaint) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/outpatient/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          visitDate: new Date().toISOString(),
          symptoms: formData.symptoms.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(error)
      }

      const visit = await response.json()

      toast({
        title: "Patient Registered",
        description: `Queue number: ${visit.queueNumber}`,
      })

      onSuccess()
      onOpenChange(false)
      setFormData({
        patientId: "",
        doctorId: "",
        visitType: "new",
        chiefComplaint: "",
        symptoms: "",
      })
    } catch (error: any) {
      toast({
        title: "Registration Failed",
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
          <DialogTitle>Register Walk-in Patient</DialogTitle>
          <DialogDescription>Add a patient to today's OPD queue</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="patient">Patient *</Label>
              <select
                id="patient"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={formData.patientId}
                onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                required
              >
                <option value="">Select Patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.firstName} {patient.lastName} - {patient.mrn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doctor">Doctor *</Label>
              <select
                id="doctor"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={formData.doctorId}
                onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                required
              >
                <option value="">Select Doctor</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.firstName} {doctor.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="visitType">Visit Type *</Label>
            <select
              id="visitType"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={formData.visitType}
              onChange={(e) => setFormData({ ...formData, visitType: e.target.value })}
              required
            >
              <option value="new">New Visit</option>
              <option value="follow-up">Follow-up</option>
              <option value="emergency">Emergency</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="chiefComplaint">Chief Complaint *</Label>
            <Input
              id="chiefComplaint"
              placeholder="e.g., Fever and cough for 3 days"
              value={formData.chiefComplaint}
              onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="symptoms">Symptoms (comma-separated)</Label>
            <Textarea
              id="symptoms"
              placeholder="e.g., fever, cough, headache"
              value={formData.symptoms}
              onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register Patient
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
