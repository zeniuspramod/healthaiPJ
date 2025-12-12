"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface TransferDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    admission: any
    wards: any[]
    onSuccess: () => void
}

export function TransferDialog({
    open,
    onOpenChange,
    admission,
    wards,
    onSuccess,
}: TransferDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        targetWardId: "",
        targetBedId: "",
        transferReason: "",
        transferDate: new Date(),
    })
    const [availableBeds, setAvailableBeds] = useState<any[]>([])

    // Filter available beds when ward is selected
    useEffect(() => {
        if (formData.targetWardId) {
            const ward = wards.find(w => w.id === formData.targetWardId)
            if (ward) {
                const beds = ward.beds?.filter((bed: any) => bed.status === "available" && bed.id !== currentBed?.id) || []
                setAvailableBeds(beds)
                if (beds.length > 0) {
                    setFormData(prev => ({ ...prev, targetBedId: beds[0].id }))
                }
            }
        } else {
            setAvailableBeds([])
        }
    }, [formData.targetWardId, wards])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`/api/inpatient/admissions/${admission.id}/transfer`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Patient transferred successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || "Failed to transfer patient")
        } finally {
            setLoading(false)
        }
    }

    if (!admission) return null

    const currentBed = admission.bed
    const currentWard = currentBed?.ward

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Transfer Patient</DialogTitle>
                    <DialogDescription>
                        Transfer {admission.patient?.firstName} {admission.patient?.lastName} to another ward
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Current Location */}
                    <div className="p-4 bg-muted rounded-lg">
                        <h4 className="font-semibold mb-2">Current Location</h4>
                        <p className="text-sm">
                            Ward: {currentWard?.name || "Not assigned"}<br />
                            Bed: {currentBed?.bedNumber || "Not assigned"}
                        </p>
                    </div>

                    {/* Target Ward */}
                    <div className="space-y-2">
                        <Label htmlFor="targetWard">Target Ward *</Label>
                        <Select
                            value={formData.targetWardId}
                            onValueChange={(value) => setFormData({ ...formData, targetWardId: value, targetBedId: "" })}
                            required
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select ward" />
                            </SelectTrigger>
                            <SelectContent>
                                {wards.map((ward) => (
                                    <SelectItem key={ward.id} value={ward.id}>
                                        {ward.name} ({ward.capacity - ward.occupiedBeds} beds available)
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Target Bed */}
                    {formData.targetWardId && (
                        <div className="space-y-2">
                            <Label htmlFor="targetBed">Target Bed *</Label>
                            <Select
                                value={formData.targetBedId}
                                onValueChange={(value) => setFormData({ ...formData, targetBedId: value })}
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select bed" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableBeds.map((bed) => (
                                        <SelectItem key={bed.id} value={bed.id}>
                                            {bed.bedNumber} (${bed.dailyRate}/day)
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {availableBeds.length === 0 && (
                                <p className="text-sm text-destructive">No available beds in this ward</p>
                            )}
                        </div>
                    )}

                    {/* Transfer Date */}
                    <div className="space-y-2">
                        <Label>Transfer Date *</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(formData.transferDate, "PPP")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar
                                    mode="single"
                                    selected={formData.transferDate}
                                    onSelect={(date) => date && setFormData({ ...formData, transferDate: date })}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    {/* Transfer Reason */}
                    <div className="space-y-2">
                        <Label htmlFor="transferReason">Transfer Reason</Label>
                        <Textarea
                            id="transferReason"
                            value={formData.transferReason}
                            onChange={(e) => setFormData({ ...formData, transferReason: e.target.value })}
                            placeholder="Reason for transfer"
                            rows={3}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading || !formData.targetBedId}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Transfer Patient
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
