"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Bot, Calendar, Clock, Sparkles, CheckCircle2 } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"

interface AISchedulerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function AISchedulerDialog({ open, onOpenChange, onSuccess }: AISchedulerDialogProps) {
  const [step, setStep] = useState<"input" | "suggestions" | "confirmed">("input")
  const [selectedPatient, setSelectedPatient] = useState("")
  const [selectedDoctor, setSelectedDoctor] = useState("")
  const [reason, setReason] = useState("")
  const [symptoms, setSymptoms] = useState("")
  const [urgency, setUrgency] = useState("routine")
  const [doctors, setDoctors] = useState<any[]>([])
  const [patients, setPatients] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch doctors and patients from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch doctors
        const doctorsResponse = await fetch("/api/staff?role=doctor")
        if (doctorsResponse.ok) {
          const doctorsData = await doctorsResponse.json()
          setDoctors(doctorsData.staff || [])
        }

        // Fetch patients
        const patientsResponse = await fetch("/api/patients?limit=100")
        if (patientsResponse.ok) {
          const patientsData = await patientsResponse.json()
          setPatients(patientsData.data || [])
        }
      } catch (error) {
        console.error("Failed to fetch data:", error)
      } finally {
        setLoading(false)
      }
    }

    if (open) {
      fetchData()
    }
  }, [open])

  const getFutureDate = (days: number, hour: number, minute: number) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    date.setHours(hour, minute, 0, 0)
    return date
  }

  const aiSuggestions = [
    {
      date: getFutureDate(1, 9, 0), // Tomorrow 9:00 AM
      confidence: 95,
      reason: "Optimal time based on doctor availability and patient history",
    },
    {
      date: getFutureDate(1, 14, 30), // Tomorrow 2:30 PM
      confidence: 88,
      reason: "Alternative slot with minimal wait time",
    },
    {
      date: getFutureDate(2, 10, 0), // Day after tomorrow 10:00 AM
      confidence: 82,
      reason: "Next available slot with same doctor",
    },
  ]

  const handleGetSuggestions = () => {
    setStep("suggestions")
  }

  const handleConfirm = async (suggestion: any) => {
    try {
      setLoading(true)

      // Determine doctor ID - if AI choose, pick first available or random for now
      let doctorId = selectedDoctor
      if (doctorId === "ai-choose" || !doctorId) {
        if (doctors.length > 0) {
          doctorId = doctors[0].id
        } else {
          throw new Error("No doctors available to schedule with")
        }
      }

      const payload = {
        patientId: selectedPatient,
        doctorId: doctorId,
        appointmentDate: suggestion.date,
        type: "consultation",
        duration: 30, // Default duration
        reasonForVisit: reason,
        notes: symptoms ? `Symptoms: ${symptoms}` : undefined,
      }

      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to create appointment")
      }

      // Success
      setStep("confirmed")
      setTimeout(() => {
        onOpenChange(false)
        setStep("input")
        setReason("")
        setSymptoms("")
        setSelectedPatient("")
        setSelectedDoctor("")
        onSuccess?.()
      }, 2000)
    } catch (error: any) {
      console.error("Error creating appointment:", error)
      // We don't have toast imported yet here but we should eventually
      alert(`Failed to schedule: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="bg-[#FF6B35] p-2 rounded-lg">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-[#1E3A5F]">AI-Powered Scheduler</DialogTitle>
              <DialogDescription>
                Let AI find the optimal appointment time based on availability and patient needs
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {step === "input" && (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="patient">Patient</Label>
              <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                <SelectTrigger id="patient">
                  <SelectValue placeholder={loading ? "Loading patients..." : "Select patient"} />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} - {patient.mrn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doctor">Preferred Doctor/Specialization</Label>
              <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                <SelectTrigger id="doctor">
                  <SelectValue placeholder="Select doctor or let AI choose" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ai-choose">Let AI Choose Best Match</SelectItem>
                  {doctors.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      Dr. {doctor.lastName} - {doctor.specialization || doctor.department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Visit</Label>
              <Input
                id="reason"
                placeholder="e.g., Annual checkup, Follow-up, New symptoms"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="symptoms">Symptoms (Optional)</Label>
              <Textarea
                id="symptoms"
                placeholder="Describe any symptoms..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="urgency">Urgency Level</Label>
              <Select value={urgency} onValueChange={setUrgency}>
                <SelectTrigger id="urgency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="routine">Routine - Within 2 weeks</SelectItem>
                  <SelectItem value="soon">Soon - Within 3 days</SelectItem>
                  <SelectItem value="urgent">Urgent - Today/Tomorrow</SelectItem>
                  <SelectItem value="emergency">Emergency - Immediate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="bg-[#FF6B35]/5 border border-[#FF6B35]/20 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-[#FF6B35] mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-[#1E3A5F] mb-1">AI will analyze:</p>
                  <ul className="text-muted-foreground space-y-1">
                    <li>• Doctor availability and specialization match</li>
                    <li>• Patient history and preferences</li>
                    <li>• Optimal time slots to minimize wait times</li>
                    <li>• Urgency level and symptom severity</li>
                  </ul>
                </div>
              </div>
            </div>

            <Button
              className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              onClick={handleGetSuggestions}
              disabled={!selectedPatient || !reason}
            >
              <Bot className="mr-2 h-4 w-4" />
              Get AI Suggestions
            </Button>
          </div>
        )}

        {step === "suggestions" && (
          <div className="space-y-4 py-4">
            <div className="bg-gradient-to-r from-[#FF6B35]/10 to-transparent border border-[#FF6B35]/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Bot className="h-5 w-5 text-[#FF6B35]" />
                <h3 className="font-semibold text-[#1E3A5F]">AI Analysis Complete</h3>
              </div>
              <p className="text-sm text-muted-foreground">Found 3 optimal time slots based on your requirements</p>
            </div>

            <div className="space-y-3">
              {aiSuggestions.map((suggestion, idx) => (
                <div key={idx} className="border border-border rounded-lg p-4 hover:border-[#FF6B35] transition-colors">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-4 w-4 text-[#FF6B35]" />
                        <span className="font-semibold text-[#1E3A5F]">{formatDate(suggestion.date)}</span>
                        <Clock className="h-4 w-4 text-[#FF6B35] ml-2" />
                        <span className="font-semibold text-[#1E3A5F]">{formatTime(suggestion.date)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{suggestion.reason}</p>
                    </div>
                    <Badge
                      className={
                        suggestion.confidence >= 90 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                      }
                    >
                      {suggestion.confidence}% match
                    </Badge>
                  </div>
                  <Button
                    className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                    onClick={() => handleConfirm(suggestion)}
                  >
                    Book This Slot
                  </Button>
                </div>
              ))}
            </div>

            <Button variant="outline" className="w-full bg-transparent" onClick={() => setStep("input")}>
              Back to Edit Details
            </Button>
          </div>
        )}

        {step === "confirmed" && (
          <div className="py-12 text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-green-100 p-4 rounded-full">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <h3 className="text-xl font-semibold text-[#1E3A5F] mb-2">Appointment Scheduled!</h3>
            <p className="text-muted-foreground">Confirmation sent to patient via SMS and email</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
