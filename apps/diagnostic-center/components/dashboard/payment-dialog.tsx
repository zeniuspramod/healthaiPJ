"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@healthai/ui"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { DollarSign } from "lucide-react"
import { toast } from "sonner"

interface PaymentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    appointment: any
    onSuccess: () => void
}

export function PaymentDialog({
    open,
    onOpenChange,
    appointment,
    onSuccess
}: PaymentDialogProps) {
    const [loading, setLoading] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('cash')
    const [amountReceived, setAmountReceived] = useState(appointment?.totalAmount || 0)

    const handlePayment = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/appointments/${appointment.id}/payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: amountReceived,
                    paymentMethod,
                    status: 'completed'
                })
            })

            if (res.ok) {
                onSuccess()
            } else {
                toast.error('Failed to process payment')
            }
        } catch (error) {
            console.error('Error processing payment:', error)
            toast.error('Failed to process payment')
        } finally {
            setLoading(false)
        }
    }

    const change = amountReceived - (appointment?.totalAmount || 0)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Collect Payment
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div>
                        <div className="text-sm text-muted-foreground mb-1">Patient</div>
                        <div className="font-semibold">
                            {appointment.patient.firstName} {appointment.patient.lastName}
                        </div>
                    </div>

                    <div className="border-t pt-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-muted-foreground">Total Amount</span>
                            <span className="text-lg font-bold">₹{appointment.totalAmount?.toLocaleString() || '0'}</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Payment Method</Label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="cash">Cash</SelectItem>
                                <SelectItem value="card">Card</SelectItem>
                                <SelectItem value="upi">UPI</SelectItem>
                                <SelectItem value="online">Online</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Amount Received</Label>
                        <Input
                            type="number"
                            value={amountReceived}
                            onChange={(e) => setAmountReceived(parseFloat(e.target.value) || 0)}
                            min={0}
                        />
                    </div>

                    {change > 0 && (
                        <div className="bg-muted p-3 rounded-lg">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-medium">Change to Return</span>
                                <span className="text-lg font-bold text-green-600">₹{change.toLocaleString()}</span>
                            </div>
                        </div>
                    )}

                    {change < 0 && (
                        <div className="bg-destructive/10 p-3 rounded-lg">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-destructive">Amount Short</span>
                                <span className="text-lg font-bold text-destructive">₹{Math.abs(change).toLocaleString()}</span>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handlePayment} disabled={loading || change < 0}>
                        {loading ? 'Processing...' : 'Collect Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
