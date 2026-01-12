"use client"

import { Dialog, DialogContent, DialogTitle } from "@healthai/ui"
import { POSInterfaceAdvanced } from "./pos-interface-advanced"

interface POSDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    prescriptionId?: string
    onSuccess?: () => void
}

export function POSDialog({ open, onOpenChange, prescriptionId, onSuccess }: POSDialogProps) {
    console.log('POSDialog render - open:', open, 'prescriptionId:', prescriptionId)

    const handleComplete = () => {
        onOpenChange(false)
        if (onSuccess) {
            onSuccess()
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="!max-w-[98vw] !w-[98vw] h-[90vh] p-4 overflow-hidden">
                <DialogTitle className="sr-only">Point of Sale</DialogTitle>
                <POSInterfaceAdvanced prescriptionId={prescriptionId} onComplete={handleComplete} />
            </DialogContent>
        </Dialog>
    )
}
