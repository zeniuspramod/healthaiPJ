"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { toast } from "sonner"

interface EditSymptomDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    symptom: {
        id: string
        symptom: string
        severity: number
        duration?: string
        triggers?: string
        notes?: string
    }
    onSuccess: () => void
}

export function EditSymptomDialog({ open, onOpenChange, symptom, onSuccess }: EditSymptomDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        symptom: "",
        severity: 5,
        duration: "",
        triggers: "",
        notes: ""
    })

    useEffect(() => {
        if (symptom) {
            setFormData({
                symptom: symptom.symptom || "",
                severity: symptom.severity || 5,
                duration: symptom.duration || "",
                triggers: symptom.triggers || "",
                notes: symptom.notes || ""
            })
        }
    }, [symptom])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.symptom.trim()) {
            toast.error("Please enter a symptom")
            return
        }

        setLoading(true)
        try {
            const response = await fetch(`/api/symptoms/${symptom.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    symptom: formData.symptom,
                    severity: formData.severity,
                    duration: formData.duration || null,
                    triggers: formData.triggers || null,
                    notes: formData.notes || null
                })
            })

            if (response.ok) {
                toast.success("Symptom updated successfully")
                onOpenChange(false)
                onSuccess()
            } else {
                const error = await response.json()
                toast.error(error.message || "Failed to update symptom")
            }
        } catch (error) {
            toast.error("Error updating symptom")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Symptom</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="symptom">Symptom *</Label>
                            <Input
                                id="symptom"
                                value={formData.symptom}
                                onChange={(e) => setFormData({ ...formData, symptom: e.target.value })}
                                placeholder="e.g., Headache, Nausea, Fatigue"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>Severity: {formData.severity}/10</Label>
                            <Slider
                                value={[formData.severity]}
                                onValueChange={(value) => setFormData({ ...formData, severity: value[0] })}
                                min={1}
                                max={10}
                                step={1}
                                className="w-full"
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Mild</span>
                                <span>Moderate</span>
                                <span>Severe</span>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="duration">Duration</Label>
                            <Input
                                id="duration"
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                placeholder="e.g., 2 hours, 3 days"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="triggers">Triggers (comma-separated)</Label>
                            <Input
                                id="triggers"
                                value={formData.triggers}
                                onChange={(e) => setFormData({ ...formData, triggers: e.target.value })}
                                placeholder="e.g., stress, food, weather"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Additional details..."
                                rows={3}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Updating..." : "Update Symptom"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
