"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Plus, Check } from "lucide-react"
import { toast } from "sonner"
import { SlotSelectionStep } from "./slot-selection-step"
import { useDoctors } from "@/lib/hooks/use-doctors"
import { usePatients } from "@/lib/hooks/use-patients"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"

interface EnhancedAppointmentDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  patientId?: string
  doctorId?: string
  onAppointmentCreated?: () => void
}

type Step = "details" | "slot" | "payment" | "confirmation"

export function EnhancedAppointmentDialog({
  open: controlledOpen,
  onOpenChange,
  patientId: initialPatientId,
  doctorId: initialDoctorId,
  onAppointmentCreated,
}: EnhancedAppointmentDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState<Step>("details")
  
  // Form data
  const [patientId, setPatientId] = useState(initialPatientId || "")
  const [doctorId, setDoctorId] = useState(initialDoctorId || "")
  const [appointmentType, setAppointmentType] = useState("consultation")
  const [reasonForVisit, setReasonForVisit] = useState("")
  const [notes, setNotes] = useState("")
  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [consultationFee, setConsultationFee] = useState<number>(500)
  const [appointmentId, setAppointmentId] = useState<string | null>(null)

  const { doctors } = useDoctors()
  const { patients } = usePatients()

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen

  const handleClose = () => {
    setOpen(false)
    // Reset after animation
    setTimeout(() => {
      setCurrentStep("details")
      setPatientId(initialPatientId || "")
      setDoctorId(initialDoctorId || "")
      setAppointmentType("consultation")
      setReasonForVisit("")
      setNotes("")
      setSelectedSlot(null)
      setSelectedSlotId(null)
      setSelectedDate(new Date())
      setConsultationFee(500)
      setAppointmentId(null)
    }, 300)
  }

  const handleDetailsNext = () => {
    if (!patientId || !doctorId || !reasonForVisit) {
      toast.error("Please fill in all required fields")
      return
    }
    setCurrentStep("slot")
  }

  const handleSlotSelected = (slotId: string, slotData: any) => {
    setSelectedSlotId(slotId)
    setSelectedSlot(slotData)
  }

  const handleSlotNext = () => {
    if (!selectedSlotId) {
      toast.error("Please select a time slot")
      return
    }
    setCurrentStep("payment")
  }

  const handlePaymentComplete = async (paymentData: any, createdAppointmentId: string) => {
    setAppointmentId(createdAppointmentId)
    setCurrentStep("confirmation")
    onAppointmentCreated?.()
  }

  const steps = [
    { id: "details", label: "Details", completed: currentStep !== "details" },
    { id: "slot", label: "Time Slot", completed: ["payment", "confirmation"].includes(currentStep) },
    { id: "payment", label: "Payment", completed: currentStep === "confirmation" },
    { id: "confirmation", label: "Confirm", completed: false },
  ]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!controlledOpen && (
        <DialogTrigger asChild>
          <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
            <Plus className="mr-2 h-4 w-4" />
            New Appointment
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            {currentStep === "details" && "Enter appointment details"}
            {currentStep === "slot" && "Select an available time slot"}
            {currentStep === "payment" && "Complete payment"}
            {currentStep === "confirmation" && "Appointment confirmed"}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step.completed
                      ? "bg-green-500 text-white"
                      : currentStep === step.id
                      ? "bg-[#FF6B35] text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {step.completed ? <Check className="h-4 w-4" /> : index + 1}
                </div>
                <span className="text-xs mt-1 text-center">{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-2 ${
                    step.completed ? "bg-green-500" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="space-y-6">
          {/* Step 1: Details */}
          {currentStep === "details" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Patient *</Label>
                  <Select value={patientId} onValueChange={setPatientId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.firstName} {patient.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Doctor *</Label>
                  <Select value={doctorId} onValueChange={setDoctorId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors?.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          Dr. {doctor.firstName} {doctor.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Appointment Type</Label>
                <Select value={appointmentType} onValueChange={setAppointmentType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultation</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                    <SelectItem value="telehealth">Telehealth</SelectItem>
                    <SelectItem value="procedure">Procedure</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Reason for Visit *</Label>
                <Textarea
                  placeholder="e.g., Annual checkup, Fever, Follow-up consultation"
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  placeholder="Additional notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button onClick={handleDetailsNext} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  Next: Select Time Slot
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Slot Selection */}
          {currentStep === "slot" && doctorId && (
            <SlotSelectionStep
              doctorId={doctorId}
              selectedDate={selectedDate}
              selectedSlot={selectedSlotId}
              onSlotSelect={handleSlotSelected}
              onDateChange={setSelectedDate}
              onNext={handleSlotNext}
              onBack={() => setCurrentStep("details")}
            />
          )}

          {/* Step 3: Payment */}
          {currentStep === "payment" && selectedSlotId && selectedSlot && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Payment Details</h3>
                <p className="text-sm text-muted-foreground">
                  Complete the payment to confirm your appointment
                </p>
              </div>

              {/* Appointment Summary */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Patient:</span>
                      <span className="font-medium">
                        {patients?.find(p => p.id === patientId)?.firstName} {patients?.find(p => p.id === patientId)?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Doctor:</span>
                      <span className="font-medium">
                        Dr. {doctors?.find(d => d.id === doctorId)?.firstName} {doctors?.find(d => d.id === doctorId)?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date:</span>
                      <span className="font-medium">{selectedSlot?.date ? new Date(selectedSlot.date).toLocaleDateString() : "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Time:</span>
                      <span className="font-medium">{selectedSlot?.startTime}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium capitalize">{appointmentType}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method */}
              <div className="space-y-3">
                <Label>Payment Method</Label>
                <Select defaultValue="cash">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card (Credit/Debit)</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <Label htmlFor="consultationFee">Consultation Fee (₹)</Label>
                <input
                  id="consultationFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(parseFloat(e.target.value) || 0)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter consultation fee"
                />
                <p className="text-xs text-muted-foreground">Enter the consultation fee amount</p>
              </div>

              {/* Fee Summary */}
              <Card className="bg-green-50 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Total Amount:</span>
                    <span className="text-2xl font-bold text-[#FF6B35]">₹{consultationFee.toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Navigation */}
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setCurrentStep("slot")}>
                  Back
                </Button>
                <Button
                  onClick={async () => {
                    try {
                      // Book the appointment
                      const response = await fetch("/api/appointments/book", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          patientId,
                          doctorId,
                          slotId: selectedSlotId,
                          type: appointmentType,
                          reasonForVisit,
                          notes,
                        }),
                      })

                      if (!response.ok) throw new Error("Failed to book appointment")

                      const data = await response.json()
                      handlePaymentComplete(null, data.appointment.id)
                      toast.success("Appointment booked successfully!")
                    } catch (error) {
                      toast.error("Failed to book appointment")
                      console.error(error)
                    }
                  }}
                  className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                >
                  Confirm & Book Appointment
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {currentStep === "confirmation" && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Appointment Confirmed!</h3>
              <p className="text-muted-foreground mb-6">
                Your appointment has been successfully booked.
              </p>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Date:</span>
                    <p className="font-medium">{selectedSlot?.date ? new Date(selectedSlot.date).toLocaleDateString() : "-"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Time:</span>
                    <p className="font-medium">{selectedSlot?.startTime} - {selectedSlot?.endTime}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Doctor:</span>
                    <p className="font-medium">
                      Dr. {doctors?.find(d => d.id === doctorId)?.firstName} {doctors?.find(d => d.id === doctorId)?.lastName}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <p className="font-medium capitalize">{appointmentType}</p>
                  </div>
                </div>
              </div>
              <Button onClick={handleClose} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
