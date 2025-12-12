"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { toast } from "sonner"

interface LogSymptomDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    patientId: string
    onSuccess: () => void
}

export function LogSymptomDialog({ open, onOpenChange, patientId, onSuccess }: LogSymptomDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        symptom: "",
        severity: 5,
        duration: "",
        triggers: "",
        notes: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.symptom.trim()) {
            toast.error("Please enter a symptom")
            return
        }

        setLoading(true)
        try {
            const response = await fetch("/api/symptoms", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId,
                    symptom: formData.symptom,
                    severity: formData.severity,
                    duration: formData.duration || null,
                    triggers: formData.triggers || null,
                    notes: formData.notes || null,
                    onset: new Date().toISOString()
                })
            })

            if (response.ok) {
                toast.success("Symptom logged successfully")
                setFormData({
                    symptom: "",
                    severity: 5,
                    duration: "",
                    triggers: "",
                    notes: ""
                })
                onOpenChange(false)
                onSuccess()
            } else {
                const error = await response.json()
                toast.error(error.message || "Failed to log symptom")
            }
        } catch (error) {
            toast.error("Error logging symptom")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Log Symptom</DialogTitle>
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
                            {loading ? "Logging..." : "Log Symptom"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
