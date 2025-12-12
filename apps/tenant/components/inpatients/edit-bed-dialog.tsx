"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface EditBedDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
    bed: any
}

export function EditBedDialog({
    open,
    onOpenChange,
    onSuccess,
    bed,
}: EditBedDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        bedNumber: "",
        status: "",
        dailyRate: "",
        isIsolation: false,
        features: "",
        cleaningAssignedTo: "",
    })

    useEffect(() => {
        if (bed) {
            setFormData({
                bedNumber: bed.bedNumber || "",
                status: bed.status || "",
                dailyRate: bed.dailyRate?.toString() || "",
                isIsolation: bed.isIsolation || false,
                features: bed.features?.join(", ") || "",
                cleaningAssignedTo: bed.cleaningAssignedTo || "",
            })
        }
    }, [bed])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`/api/inpatient/beds/${bed.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    features: formData.features.split(",").map((f) => f.trim()).filter(Boolean),
                }),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Bed updated successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || "Failed to update bed")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit Bed</DialogTitle>
                    <DialogDescription>
                        Update bed information
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Bed Number */}
                    <div className="space-y-2">
                        <Label htmlFor="bedNumber">Bed Number *</Label>
                        <Input
                            id="bedNumber"
                            value={formData.bedNumber}
                            onChange={(e) => setFormData({ ...formData, bedNumber: e.target.value })}
                            placeholder="e.g., GEN-01"
                            required
                        />
                    </div>

                    {/* Status */}
                    <div className="space-y-2">
                        <Label htmlFor="status">Status *</Label>
                        <Select
                            value={formData.status}
                            onValueChange={(value) => setFormData({ ...formData, status: value })}
                            required
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="available">Available</SelectItem>
                                <SelectItem value="occupied">Occupied</SelectItem>
                                <SelectItem value="maintenance">Maintenance</SelectItem>
                                <SelectItem value="reserved">Reserved</SelectItem>
                                <SelectItem value="cleaning">Cleaning</SelectItem>
                                <SelectItem value="held">Held (Occupied)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Cleaning Assignment */}
                    {formData.status === "cleaning" && (
                        <div className="space-y-2">
                            <Label htmlFor="cleaningAssignedTo">Assigned Staff</Label>
                            <Input
                                id="cleaningAssignedTo"
                                value={formData.cleaningAssignedTo}
                                onChange={(e) => setFormData({ ...formData, cleaningAssignedTo: e.target.value })}
                                placeholder="Staff Name or ID"
                            />
                        </div>
                    )}

                    {/* Daily Rate */}
                    <div className="space-y-2">
                        <Label htmlFor="dailyRate">Daily Rate ($) *</Label>
                        <Input
                            id="dailyRate"
                            type="number"
                            step="0.01"
                            value={formData.dailyRate}
                            onChange={(e) => setFormData({ ...formData, dailyRate: e.target.value })}
                            placeholder="e.g., 150"
                            min="0"
                            required
                        />
                    </div>

                    {/* Features */}
                    <div className="space-y-2">
                        <Label htmlFor="features">Features (comma separated)</Label>
                        <Input
                            id="features"
                            value={formData.features}
                            onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                            placeholder="e.g., Ventilator, Cardiac Monitor"
                        />
                    </div>

                    {/* Isolation */}
                    <div className="flex items-center space-x-2">
                        <Switch
                            id="isIsolation"
                            checked={formData.isIsolation}
                            onCheckedChange={(checked: boolean) => setFormData({ ...formData, isIsolation: checked })}
                        />
                        <Label htmlFor="isIsolation">Isolation Room</Label>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Bed
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
