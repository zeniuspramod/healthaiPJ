import { useState } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Label
} from "@healthai/ui"
import { Button } from "@healthai/ui"
import { ArrowRight, Check, Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { PatientLookup } from "./patient-lookup"
import { TestSelection } from "./test-selection"
import { SlotSelection } from "./slot-selection"

export function AppointmentModal({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(1) // 1: Patient, 2: Tests, 3: Slot, 4: Success
    const [patient, setPatient] = useState<any>(null)
    const [tests, setTests] = useState<any[]>([])
    const [slot, setSlot] = useState<any>(null)
    const [appointmentType, setAppointmentType] = useState<string>('scheduled')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [appointmentNumber, setAppointmentNumber] = useState("")

    const totalAmount = tests.reduce((sum, item) => sum + item.price, 0)

    const handleNext = () => setStep(step + 1)
    const handleBack = () => setStep(step - 1)

    const handleSubmit = async () => {
        setIsSubmitting(true)
        try {
            const res = await fetch("/api/appointments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patient,
                    tests,
                    slot,
                    appointmentType
                })
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error || "Booking failed")
            }

            const data = await res.json()
            setAppointmentNumber(data.appointmentNumber || "N/A")
            setStep(4) // Success step
        } catch (error: any) {
            console.error("Booking error:", error)
            toast.error(error.message || "Failed to book appointment. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        setOpen(false)
        // Reset state after animation
        setTimeout(() => {
            setStep(1)
            setPatient(null)
            setTests([])
            setSlot(null)
            setAppointmentType('scheduled')
            setAppointmentNumber("")
        }, 300)
    }

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <PatientLookup
                        onSelect={(p) => {
                            setPatient(p)
                            handleNext()
                        }}
                    />
                )
            case 2:
                return (
                    <div className="space-y-4">
                        <TestSelection
                            onSelectionChange={setTests}
                        />

                        {/* Appointment Type Selector */}
                        <div className="space-y-2 pt-4 border-t">
                            <Label htmlFor="appointmentType" className="text-sm font-medium">
                                Appointment Type
                            </Label>
                            <Select value={appointmentType} onValueChange={setAppointmentType}>
                                <SelectTrigger id="appointmentType">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="scheduled">Scheduled</SelectItem>
                                    <SelectItem value="emergency">Emergency</SelectItem>
                                    <SelectItem value="follow_up">Follow-up</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Select appointment type for reporting and priority handling
                            </p>
                        </div>

                        <div className="flex gap-2 pt-4">
                            <Button variant="outline" onClick={handleBack} className="flex-1">
                                Back
                            </Button>
                            <Button
                                onClick={handleNext}
                                disabled={tests.length === 0}
                                className="flex-1"
                            >
                                Next
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )
            case 3:
                return (
                    <div className="space-y-4">
                        <SlotSelection
                            testIds={tests.map(t => t.id)}
                            onSlotSelect={(s) => {
                                setSlot(s)
                            }}
                        />
                        <div className="flex gap-2 pt-4 border-t">
                            <Button variant="outline" onClick={handleBack} className="flex-1">
                                Back
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                disabled={!slot || isSubmitting}
                                className="flex-1"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Booking...
                                    </>
                                ) : (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Confirm Booking
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                )
            case 4:
                return (
                    <div className="text-center py-8 space-y-4">
                        <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                            <Check className="h-8 w-8 text-green-600" />
                        </div>
                        <div>
                            <h3 className="text-xl font-semibold mb-2">Appointment Booked!</h3>
                            <p className="text-muted-foreground mb-4">
                                Appointment has been successfully scheduled
                            </p>
                            <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Appointment Number:</span>
                                    <span className="font-semibold">{appointmentNumber}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Patient:</span>
                                    <span className="font-semibold">{patient?.firstName} {patient?.lastName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Date & Time:</span>
                                    <span className="font-semibold">
                                        {slot?.date ? new Date(slot.date).toLocaleDateString() : 'N/A'} • {slot?.startTime}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total Amount:</span>
                                    <span className="font-semibold">₹{totalAmount.toLocaleString()}</span>
                                </div>
                                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-blue-900 text-xs">
                                    <strong>Note:</strong> Payment will be collected at check-in
                                </div>
                            </div>
                        </div>
                        <Button onClick={handleClose} className="w-full">
                            Done
                        </Button>
                    </div>
                )
            default:
                return null
        }
    }

    const getStepTitle = () => {
        switch (step) {
            case 1: return "Select Patient"
            case 2: return "Select Tests"
            case 3: return "Select Slot"
            case 4: return "Appointment Confirmed"
            default: return "Book Appointment"
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {getStepTitle()}
                    </DialogTitle>
                </DialogHeader>

                {/* Progress Indicator */}
                {step < 4 && (
                    <div className="flex items-center gap-2 mb-4">
                        {[1, 2, 3].map((s) => (
                            <div key={s} className="flex-1">
                                <div className={`h-2 rounded-full ${s <= step ? 'bg-primary' : 'bg-muted'}`} />
                            </div>
                        ))}
                    </div>
                )}

                {renderStep()}
            </DialogContent>
        </Dialog>
    )
}
