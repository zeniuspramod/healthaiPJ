"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@healthai/ui"
import { Button } from "@healthai/ui"
import { CheckCircle } from "lucide-react"
import { toast } from "sonner"

interface CheckInDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    appointment: any
    onSuccess: () => void
}

export function CheckInDialog({
    open,
    onOpenChange,
    appointment,
    onSuccess
}: CheckInDialogProps) {
    const [loading, setLoading] = useState(false)

    const handleCheckIn = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/appointments/${appointment.id}/check-in`, {
                method: 'POST'
            })

            if (res.ok) {
                onSuccess()
            } else {
                toast.error('Failed to check in patient')
            }
        } catch (error) {
            console.error('Error checking in:', error)
            toast.error('Failed to check in patient')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5" />
                        Check In Patient
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div>
                        <div className="text-sm text-muted-foreground mb-1">Patient Name</div>
                        <div className="font-semibold">
                            {appointment.patient.firstName} {appointment.patient.lastName}
                        </div>
                    </div>

                    <div>
                        <div className="text-sm text-muted-foreground mb-1">MRN</div>
                        <div className="font-semibold">{appointment.patient.mrn}</div>
                    </div>

                    <div>
                        <div className="text-sm text-muted-foreground mb-1">Appointment Time</div>
                        <div className="font-semibold">{appointment.slot.startTime}</div>
                    </div>

                    <div>
                        <div className="text-sm text-muted-foreground mb-1">Tests</div>
                        <div className="space-y-1">
                            {appointment.tests.map((test: any, idx: number) => (
                                <div key={idx} className="text-sm">• {test.name}</div>
                            ))}
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleCheckIn} disabled={loading}>
                        {loading ? 'Checking In...' : 'Confirm Check In'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
