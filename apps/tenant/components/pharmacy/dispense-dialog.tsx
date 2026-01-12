"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ScrollArea } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { AlertTriangle, CheckCircle, Pill, User, FileText, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { toast } from "sonner"
import { mutate } from "swr"

interface DispenseDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    prescription: any
    onDispenseComplete: () => void
}

export function DispenseDialog({ open, onOpenChange, prescription, onDispenseComplete }: DispenseDialogProps) {
    const [isDispensing, setIsDispensing] = useState(false)

    if (!prescription) return null

    const handleDispense = async () => {
        setIsDispensing(true)
        try {
            const res = await fetch("/api/pharmacy/dispense", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: prescription.id }),
            })

            if (!res.ok) {
                const errorData = await res.text()
                throw new Error(errorData || "Failed to dispense")
            }

            toast.success("Prescription dispensed successfully")
            onDispenseComplete()
            onOpenChange(false)
            mutate("/api/pharmacy/dispense")
            mutate((key: string) => key.startsWith("/api/pharmacy/medications"))
            mutate("/api/pharmacy/transactions")
        } catch (error: any) {
            toast.error(error.message)
        } finally {
            setIsDispensing(false)
        }
    }

    const allInStock = prescription.medications.every((med: any) => {
        // Note: In a real app, we'd need to check against the *current* stock from the meds list, 
        // but here we assume the backend validation holds. 
        // For UI feedback, we might need to pass the full medications list to this component or fetch it.
        // For now, we'll rely on the backend error if stock is low, 
        // or we could assume the parent passes stock info if available.
        return true
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Dispense Prescription
                    </DialogTitle>
                    <DialogDescription>
                        Review prescription details and confirm dispensing.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-6 py-4">
                    {/* Patient & Doctor Info */}
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                            <div>
                                <div className="font-semibold">Patient Details</div>
                                <div className="text-sm">{prescription.patient?.firstName} {prescription.patient?.lastName}</div>
                                <div className="text-xs text-muted-foreground">MRN: {prescription.patient?.mrn}</div>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                            <div>
                                <div className="font-semibold">Prescribing Doctor</div>
                                <div className="text-sm">Dr. {prescription.doctor?.firstName} {prescription.doctor?.lastName}</div>
                                <div className="text-xs text-muted-foreground">Date: {formatDate(prescription.prescriptionDate)}</div>
                            </div>
                        </div>
                    </div>

                    {/* Prescription Details */}
                    <div className="space-y-4">
                        <div className="font-semibold flex items-center gap-2">
                            <Pill className="h-4 w-4" />
                            Medications
                        </div>
                        <ScrollArea className="h-[200px] pr-4">
                            <div className="space-y-3">
                                {prescription.medications.map((med: any, idx: number) => (
                                    <div key={idx} className="border rounded p-3 text-sm space-y-1">
                                        <div className="font-medium flex justify-between">
                                            <span>{med.medicationName}</span>
                                            <Badge variant="outline">x{med.quantity}</Badge>
                                        </div>
                                        <div className="text-muted-foreground">
                                            {med.dosage} • {med.frequency} • {med.duration}
                                        </div>
                                        <div className="text-xs italic bg-yellow-50 dark:bg-yellow-950/30 p-1 rounded text-yellow-800 dark:text-yellow-200">
                                            <span className="font-semibold">Sig:</span> {med.instructions}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </div>
                </div>

                {prescription.notes && (
                    <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-lg flex gap-2 text-sm text-blue-800 dark:text-blue-200">
                        <AlertCircle className="h-4 w-4 mt-0.5" />
                        <div>
                            <span className="font-semibold">Notes:</span> {prescription.notes}
                        </div>
                    </div>
                )}

                <Separator />

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleDispense} disabled={isDispensing}>
                        {isDispensing ? "Dispensing..." : "Confirm & Dispense"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
