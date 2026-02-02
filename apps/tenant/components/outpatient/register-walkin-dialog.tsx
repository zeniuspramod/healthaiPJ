"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { Loader2, Check } from "lucide-react"
import { PatientSearchSelector } from "@/components/patients/patient-search-selector"

interface RegisterWalkinDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patients: any[]
  doctors: any[]
  onSuccess: () => void
}

type Step = "details" | "payment" | "confirmation"

export function RegisterWalkinDialog({ open, onOpenChange, patients, doctors, onSuccess }: RegisterWalkinDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [currentStep, setCurrentStep] = useState<Step>("details")
  const [visitId, setVisitId] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    patientId: "",
    doctorId: "",
    visitType: "new",
    chiefComplaint: "",
    symptoms: "",
  })

  const [paymentData, setPaymentData] = useState({
    consultationFee: 500,
    paymentMethod: "cash",
  })

  const handleDetailsNext = () => {
    if (!formData.patientId || !formData.doctorId || !formData.chiefComplaint) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }
    setCurrentStep("payment")
  }

  const handlePaymentSubmit = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/outpatient/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          visitDate: new Date().toISOString(),
          status: "waiting",
          symptoms: formData.symptoms
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          consultationFee: paymentData.consultationFee,
          paymentMethod: paymentData.paymentMethod,
          notes: `CONSULTATION FEE: ₹${paymentData.consultationFee} | PAYMENT METHOD: ${paymentData.paymentMethod.toUpperCase()} | PAYMENT STATUS: PAID`,
        }),
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(error)
      }

      const visit = await response.json()
      setVisitId(visit.id)

      toast({
        title: "Patient Registered",
        description: `Queue number: ${visit.queueNumber}. Payment of ₹${paymentData.consultationFee} received.`,
      })

      setCurrentStep("confirmation")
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

  const handleClose = () => {
    onSuccess()
    onOpenChange(false)
    // Reset form
    setTimeout(() => {
      setCurrentStep("details")
      setFormData({
        patientId: "",
        doctorId: "",
        visitType: "new",
        chiefComplaint: "",
        symptoms: "",
      })
      setPaymentData({
        consultationFee: 500,
        paymentMethod: "cash",
      })
      setVisitId(null)
    }, 300)
  }

  const steps = [
    { id: "details", label: "Details", completed: currentStep !== "details" },
    { id: "payment", label: "Payment", completed: currentStep === "confirmation" },
    { id: "confirmation", label: "Confirm", completed: false },
  ]

  const selectedPatient = patients.find((p) => p.id === formData.patientId)
  const selectedDoctor = doctors.find((d) => d.id === formData.doctorId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register Walk-in Patient</DialogTitle>
          <DialogDescription>
            {currentStep === "details" && "Enter patient and visit details"}
            {currentStep === "payment" && "Complete payment"}
            {currentStep === "confirmation" && "Registration confirmed"}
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
                <div className={`h-0.5 flex-1 mx-2 ${step.completed ? "bg-green-500" : "bg-gray-200"}`} />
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
                <PatientSearchSelector
                  value={formData.patientId}
                  onChange={(value) => setFormData({ ...formData, patientId: value })}
                  label="Patient"
                  placeholder="Search patient..."
                  required
                />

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
                <Button onClick={handleDetailsNext} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  Next: Payment
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Payment */}
          {currentStep === "payment" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Payment Details</h3>
                <p className="text-sm text-muted-foreground">Complete the payment to register the patient</p>
              </div>

              {/* Visit Summary */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Patient:</span>
                      <span className="font-medium">
                        {selectedPatient?.firstName} {selectedPatient?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Doctor:</span>
                      <span className="font-medium">
                        Dr. {selectedDoctor?.firstName} {selectedDoctor?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Visit Type:</span>
                      <span className="font-medium capitalize">{formData.visitType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Chief Complaint:</span>
                      <span className="font-medium">{formData.chiefComplaint}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method */}
              <div className="space-y-3">
                <Label>Payment Method</Label>
                <Select
                  value={paymentData.paymentMethod}
                  onValueChange={(value) => setPaymentData({ ...paymentData, paymentMethod: value })}
                >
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
                <Input
                  id="consultationFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={paymentData.consultationFee}
                  onChange={(e) => setPaymentData({ ...paymentData, consultationFee: parseFloat(e.target.value) || 0 })}
                  placeholder="Enter consultation fee"
                />
                <p className="text-xs text-muted-foreground">Enter the consultation fee amount</p>
              </div>

              {/* Fee Summary */}
              <Card className="bg-green-50 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Total Amount:</span>
                    <span className="text-2xl font-bold text-[#FF6B35]">₹{paymentData.consultationFee.toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Navigation */}
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setCurrentStep("details")}>
                  Back
                </Button>
                <Button onClick={handlePaymentSubmit} disabled={loading} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Confirm & Register Patient
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {currentStep === "confirmation" && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Patient Registered!</h3>
              <p className="text-muted-foreground mb-6">The patient has been successfully added to the queue.</p>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Patient:</span>
                    <p className="font-medium">
                      {selectedPatient?.firstName} {selectedPatient?.lastName}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Doctor:</span>
                    <p className="font-medium">
                      Dr. {selectedDoctor?.firstName} {selectedDoctor?.lastName}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Visit Type:</span>
                    <p className="font-medium capitalize">{formData.visitType}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Consultation Fee:</span>
                    <p className="font-medium">₹{paymentData.consultationFee.toFixed(2)}</p>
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
