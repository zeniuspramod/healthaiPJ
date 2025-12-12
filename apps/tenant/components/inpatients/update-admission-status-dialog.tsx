"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface UpdateAdmissionStatusDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    admission: any
    onSuccess: () => void
}

export function UpdateAdmissionStatusDialog({
    open,
    onOpenChange,
    admission,
    onSuccess,
}: UpdateAdmissionStatusDialogProps) {
    const [loading, setLoading] = useState(false)
    const [newStatus, setNewStatus] = useState("")
    const [notes, setNotes] = useState("")

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`/api/inpatient/admissions/${admission.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus, notes }),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Admission status updated successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || "Failed to update status")
        } finally {
            setLoading(false)
        }
    }

    if (!admission) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Update Admission Status</DialogTitle>
                    <DialogDescription>
                        Change the status for {admission.patient?.firstName} {admission.patient?.lastName}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm">
                            <span className="font-semibold">Current Status:</span> {admission.status}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="status">New Status *</Label>
                        <Select
                            value={newStatus}
                            onValueChange={setNewStatus}
                            required
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select new status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="admitted">Admitted</SelectItem>
                                <SelectItem value="in-treatment">In Treatment</SelectItem>
                                <SelectItem value="transferred">Transferred</SelectItem>
                                <SelectItem value="discharged">Discharged</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Reason for status change..."
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading || !newStatus}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Status
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
