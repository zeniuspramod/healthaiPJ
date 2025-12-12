"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

interface NewPrescriptionDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    patientId: string
    onSuccess: () => void
}

export function NewPrescriptionDialog({ open, onOpenChange, patientId, onSuccess }: NewPrescriptionDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        medicationName: "",
        dosage: "",
        frequency: "",
        instructions: "",
        duration: "",
        quantity: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.medicationName.trim() || !formData.dosage.trim() || !formData.frequency.trim()) {
            toast.error("Please fill in all required fields")
            return
        }

        setLoading(true)
        try {
            const response = await fetch("/api/prescriptions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId,
                    medicationName: formData.medicationName,
                    dosage: formData.dosage,
                    frequency: formData.frequency,
                    instructions: formData.instructions,
                    duration: formData.duration || null,
                    quantity: formData.quantity ? parseInt(formData.quantity) : null
                })
            })

            if (response.ok) {
                toast.success("Prescription created successfully")
                setFormData({
                    medicationName: "",
                    dosage: "",
                    frequency: "",
                    instructions: "",
                    duration: "",
                    quantity: ""
                })
                onOpenChange(false)
                onSuccess()
            } else {
                const error = await response.json()
                toast.error(error.message || "Failed to create prescription")
            }
        } catch (error) {
            toast.error("Error creating prescription")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>New Prescription</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="medicationName">Medication Name *</Label>
                            <Input
                                id="medicationName"
                                value={formData.medicationName}
                                onChange={(e) => setFormData({ ...formData, medicationName: e.target.value })}
                                placeholder="e.g., Amoxicillin"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="dosage">Dosage *</Label>
                                <Input
                                    id="dosage"
                                    value={formData.dosage}
                                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                                    placeholder="e.g., 500mg"
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="frequency">Frequency *</Label>
                                <Input
                                    id="frequency"
                                    value={formData.frequency}
                                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                                    placeholder="e.g., 3 times daily"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="duration">Duration</Label>
                                <Input
                                    id="duration"
                                    value={formData.duration}
                                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                    placeholder="e.g., 7 days"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="quantity">Quantity</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    value={formData.quantity}
                                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                    placeholder="e.g., 21"
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="instructions">Instructions *</Label>
                            <Textarea
                                id="instructions"
                                value={formData.instructions}
                                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                                placeholder="e.g., Take with food"
                                rows={3}
                                required
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Creating..." : "Create Prescription"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
