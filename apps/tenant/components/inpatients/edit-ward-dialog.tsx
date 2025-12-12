"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface EditWardDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
    ward: any
}

export function EditWardDialog({
    open,
    onOpenChange,
    onSuccess,
    ward,
}: EditWardDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: "",
        type: "",
        floor: "",
        capacity: "",
        nurseInCharge: "",
        phone: "",
    })

    useEffect(() => {
        if (ward) {
            setFormData({
                name: ward.name || "",
                type: ward.type || "",
                floor: ward.floor?.toString() || "",
                capacity: ward.capacity?.toString() || "",
                nurseInCharge: ward.nurseInCharge || "",
                phone: ward.phone || "",
            })
        }
    }, [ward])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`/api/inpatient/wards/${ward.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Ward updated successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || "Failed to update ward")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit Ward</DialogTitle>
                    <DialogDescription>
                        Update ward information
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
                            Note: Changing capacity won't automatically add/remove beds
                        </p>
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
                            Update Ward
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
