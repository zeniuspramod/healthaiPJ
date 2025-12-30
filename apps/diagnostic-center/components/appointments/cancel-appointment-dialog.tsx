"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Button, Label, Textarea } from "@healthai/ui"
import { XCircle, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface CancelAppointmentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    appointment: any
    onSuccess: () => void
}

export function CancelAppointmentDialog({ open, onOpenChange, appointment, onSuccess }: CancelAppointmentDialogProps) {
    const [reason, setReason] = useState('')
    const [loading, setLoading] = useState(false)

    const handleCancel = async () => {
        if (!reason.trim()) {
            toast.error('Please provide a cancellation reason')
            return
        }

        setLoading(true)
        try {
            const res = await fetch(`/api/appointments/${appointment.id}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason })
            })

            if (res.ok) {
                toast.success('Appointment cancelled')
                onSuccess()
                onOpenChange(false)
                setReason('')
            } else {
                const error = await res.text()
                toast.error(error)
            }
        } catch (error) {
            toast.error('Failed to cancel appointment')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <XCircle className="h-5 w-5 text-destructive" />
                        Cancel Appointment
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="p-3 bg-muted rounded-lg text-sm">
                        <p><strong>Patient:</strong> {appointment.patient.firstName} {appointment.patient.lastName}</p>
                        <p><strong>Appointment:</strong> {appointment.appointmentNumber}</p>
                    </div>

                    <div className="space-y-2">
                        <Label>Cancellation Reason *</Label>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Please provide a reason for cancellation..."
                            rows={4}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Keep Appointment
                    </Button>
                    <Button variant="destructive" onClick={handleCancel} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Cancel Appointment
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
