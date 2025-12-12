"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface NewWardDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

export function NewWardDialog({
    open,
    onOpenChange,
    onSuccess,
}: NewWardDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: "",
        type: "",
        floor: "",
        capacity: "",
        nurseInCharge: "",
        phone: "",
        defaultDailyRate: "100",
        amenities: "",
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch("/api/inpatient/wards", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    defaultDailyRate: parseFloat(formData.defaultDailyRate),
                    amenities: formData.amenities.split(",").map(a => a.trim()).filter(Boolean),
                }),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Ward created successfully with auto-generated beds")
            onSuccess()
            onOpenChange(false)
            resetForm()
        } catch (error: any) {
            toast.error(error.message || "Failed to create ward")
        } finally {
            setLoading(false)
        }
    }

    const resetForm = () => {
        setFormData({
            name: "",
            type: "",
            floor: "",
            capacity: "",
            nurseInCharge: "",
            phone: "",
            defaultDailyRate: "100",
            amenities: "",
        })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Create New Ward</DialogTitle>
                    <DialogDescription>
                        Add a new ward to the hospital. Beds will be automatically created.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Ward Name */}
                    <div className="space-y-2">
                        <Label htmlFor="name">Ward Name *</Label>
                        <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g., General Ward A"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Ward Type */}
                        <div className="space-y-2">
                            <Label htmlFor="type">Ward Type *</Label>
                            <Select
                                value={formData.type}
                                onValueChange={(value) => setFormData({ ...formData, type: value })}
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="general">General</SelectItem>
                                    <SelectItem value="icu">ICU</SelectItem>
                                    <SelectItem value="emergency">Emergency</SelectItem>
                                    <SelectItem value="maternity">Maternity</SelectItem>
                                    <SelectItem value="pediatric">Pediatric</SelectItem>
                                    <SelectItem value="surgical">Surgical</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Floor */}
                        <div className="space-y-2">
                            <Label htmlFor="floor">Floor *</Label>
                            <Input
                                id="floor"
                                type="number"
                                value={formData.floor}
                                onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                                placeholder="e.g., 3"
                                min="0"
                                required
                            />
                        </div>
                    </div>

                    {/* Capacity */}
                    <div className="space-y-2">
                        <Label htmlFor="capacity">Capacity (Number of Beds) *</Label>
                        <Input
                            id="capacity"
                            type="number"
                            value={formData.capacity}
                            onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                            placeholder="e.g., 20"
                            min="1"
                            max="100"
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            Beds will be automatically created based on capacity
                        </p>
                    </div>

                    {/* Default Daily Rate */}
                    <div className="space-y-2">
                        <Label htmlFor="defaultDailyRate">Default Daily Rate ($) *</Label>
                        <Input
                            id="defaultDailyRate"
                            type="number"
                            step="0.01"
                            value={formData.defaultDailyRate}
                            onChange={(e) => setFormData({ ...formData, defaultDailyRate: e.target.value })}
                            placeholder="e.g., 150"
                            min="0"
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            This rate will be applied to all beds in this ward
                        </p>
                    </div>

                    {/* Amenities */}
                    <div className="space-y-2">
                        <Label htmlFor="amenities">Ward Amenities (comma-separated)</Label>
                        <Input
                            id="amenities"
                            value={formData.amenities}
                            onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                            placeholder="e.g., WiFi, TV, Private Bathroom, Air Conditioning"
                        />
                    </div>

                    {/* Nurse in Charge */}
                    <div className="space-y-2">
                        <Label htmlFor="nurseInCharge">Nurse in Charge</Label>
                        <Input
                            id="nurseInCharge"
                            value={formData.nurseInCharge}
                            onChange={(e) => setFormData({ ...formData, nurseInCharge: e.target.value })}
                            placeholder="e.g., Nurse Smith"
                        />
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                        <Label htmlFor="phone">Contact Phone</Label>
                        <Input
                            id="phone"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            placeholder="e.g., +1 234-567-8900"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Ward
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
