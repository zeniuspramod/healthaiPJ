"use client"

import { useState } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
    toast
} from "@healthai/ui"
import { Button } from "@healthai/ui"
import { ArrowRight, Check, Printer, UserPlus, Loader2 } from "lucide-react"
import { PatientLookup } from "./patient-lookup"
import { TestSelection } from "./test-selection"
import { PaymentCollection } from "./payment-collection"

export function RegistrationModal({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(1) // 1: Patient, 2: Tests, 3: Payment, 4: Success
    const [patient, setPatient] = useState<any>(null)
    const [tests, setTests] = useState<any[]>([])
    const [payment, setPayment] = useState<any>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [generatedToken, setGeneratedToken] = useState<string | null>(null)

    //  const { toast } = useToast()

    const totalAmount = tests.reduce((sum, item) => sum + item.price, 0)

    const handleNext = () => setStep(step + 1)
    const handleBack = () => setStep(step - 1)

    const handleSubmit = async () => {
        setIsSubmitting(true)
        try {
            const res = await fetch("/api/queue/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patient,
                    tests,
                    payment: {
                        amount: totalAmount, // Full payment implied for now, or match modal logic
                        method: payment?.method || 'CASH',
                        cashReceived: payment?.cashReceived,
                        changeGiven: payment?.changeGiven
                    }
                })
            })

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ message: "Registration failed" }))
                throw new Error(errorData.message || errorData.error || "Registration failed")
            }

            const data = await res.json()
            setGeneratedToken(data.queueToken)
            setStep(4)
        } catch (error: any) {
            console.error("Registration error:", error)
            toast({
                title: "Registration Failed",
                description: error.message || "An unexpected error occurred. Please try again.",
                variant: "destructive"
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const reset = () => {
        setStep(1)
        setPatient(null)
        setTests([])
        setPayment(null)
        setGeneratedToken(null)
        setOpen(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen} modal={false}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent
                className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0"
                onInteractOutside={(e) => {
                    // Don't close dialog when clicking on popover content
                    const target = e.target as HTMLElement;
                    if (target.closest('[data-radix-popper-content-wrapper]')) {
                        e.preventDefault();
                    }
                }}
            >
                <DialogHeader className="p-6 border-b">
                    <DialogTitle className="flex items-center gap-2">
                        {step === 1 && "Identify Patient"}
                        {step === 2 && "Select Tests"}
                        {step === 3 && "Collect Payment"}
                        {step === 4 && "Registration Complete"}
                    </DialogTitle>
                    {step < 4 && (
                        <div className="flex gap-1 mt-2">
                            {[1, 2, 3].map((s) => (
                                <div
                                    key={s}
                                    className={`h-1 flex-1 rounded-full text-xs ${s <= step ? 'bg-primary' : 'bg-muted'}`}
                                />
                            ))}
                        </div>
                    )}
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6">
                    {step === 1 && (
                        <PatientLookup
                            onSelect={(p) => setPatient(p)}
                            selectedPatient={patient}
                        />
                    )}

                    {step === 2 && (
                        <TestSelection
                            onSelectionChange={setTests}
                        />
                    )}

                    {step === 3 && (
                        <PaymentCollection
                            amount={totalAmount}
                            onPaymentComplete={setPayment}
                        />
                    )}

                    {step === 4 && (
                        <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center animate-in zoom-in-50 duration-300">
                                <Check className="h-10 w-10 text-green-600" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-foreground">Registration Successful</h3>
                                <p className="text-muted-foreground">Patient has been added to the queue.</p>
                            </div>

                            <div className="bg-muted p-6 rounded-lg w-full max-w-sm mt-4 border-2 border-dashed border-primary/20">
                                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Token Number</p>
                                <p className="text-5xl font-black text-primary mt-2">{generatedToken}</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 border-t bg-muted/5 flex justify-between items-center">
                    {step === 4 ? (
                        <div className="flex w-full gap-3">
                            <Button variant="outline" className="flex-1" onClick={reset}>
                                Close
                            </Button>
                            <Button className="flex-1" onClick={() => window.print()}>
                                <Printer className="mr-2 h-4 w-4" />
                                Print Receipt
                            </Button>
                            <Button className="flex-1" onClick={reset}>
                                <UserPlus className="mr-2 h-4 w-4" />
                                New Patient
                            </Button>
                        </div>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                onClick={handleBack}
                                disabled={step === 1 || isSubmitting}
                            >
                                Back
                            </Button>

                            <div className="flex items-center gap-4">
                                {step === 2 && (
                                    <span className="font-semibold">
                                        Total: ₹{totalAmount}
                                    </span>
                                )}
                                <Button
                                    onClick={step === 3 ? handleSubmit : handleNext}
                                    disabled={
                                        (step === 1 && !patient) ||
                                        (step === 2 && tests.length === 0) ||
                                        isSubmitting
                                    }
                                >
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {step === 3 ? "Confirm & Register" : "Next"}
                                    {step !== 3 && !isSubmitting && <ArrowRight className="ml-2 h-4 w-4" />}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
