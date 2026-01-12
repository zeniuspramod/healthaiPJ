"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"

interface SampleStatusDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    sample: any
    onUpdate: (data: any) => Promise<void>
}

export function SampleStatusDialog({ open, onOpenChange, sample, onUpdate }: SampleStatusDialogProps) {
    const [status, setStatus] = useState(sample?.status || "collected")
    const [rejectionReason, setRejectionReason] = useState("")
    const [notes, setNotes] = useState(sample?.notes || "")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        setLoading(true)
        try {
            await onUpdate({
                status,
                rejectionReason: status === "rejected" ? rejectionReason : undefined,
                notes,
            })
            onOpenChange(false)
        } catch (error) {
            console.error("Error updating sample:", error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Update Sample Status</DialogTitle>
                    <DialogDescription>
                        Sample: {sample?.sampleNumber}
                        <br />
                        Patient: {sample?.labOrder?.patient?.firstName} {sample?.labOrder?.patient?.lastName}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Current Status */}
                    <div className="space-y-2">
                        <Label>Current Status</Label>
                        <Badge variant="outline" className="capitalize">
                            {sample?.status}
                        </Badge>
                    </div>

                    {/* New Status */}
                    <div className="space-y-2">
                        <Label htmlFor="status">New Status *</Label>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger id="status">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="collected">Collected</SelectItem>
                                <SelectItem value="received">Received</SelectItem>
                                <SelectItem value="processing">Processing</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Rejection Reason (if status is rejected) */}
                    {status === "rejected" && (
                        <div className="space-y-2">
                            <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                            <Textarea
                                id="rejectionReason"
                                placeholder="Enter reason for sample rejection..."
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                rows={3}
                            />
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea
                            id="notes"
                            placeholder="Additional notes..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={loading || (status === "rejected" && !rejectionReason)}
                    >
                        {loading ? "Updating..." : "Update Status"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
