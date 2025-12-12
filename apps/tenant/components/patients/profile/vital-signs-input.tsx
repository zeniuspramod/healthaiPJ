"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Activity, Plus } from "lucide-react"
import { toast } from "sonner"

interface VitalSignsInputProps {
    patientId: string
    onSuccess?: () => void
}

export function VitalSignsInput({ patientId, onSuccess }: VitalSignsInputProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        bloodPressureSystolic: "",
        bloodPressureDiastolic: "",
        heartRate: "",
        temperature: "",
        weight: "",
        height: "",
        oxygenSaturation: "",
        painLevel: "",
        respiratoryRate: "",
        notes: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const response = await fetch("/api/vital-signs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId,
                    ...formData
                })
            })

            if (!response.ok) {
                throw new Error("Failed to record vital signs")
            }

            toast.success("Vital signs recorded successfully!")

            // Reset form
            setFormData({
                bloodPressureSystolic: "",
                bloodPressureDiastolic: "",
                heartRate: "",
                temperature: "",
                weight: "",
                height: "",
                oxygenSaturation: "",
                painLevel: "",
                respiratoryRate: "",
                notes: ""
            })

            if (onSuccess) {
                onSuccess()
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to record vital signs")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-[#FF6B35]" />
                    Record Vital Signs
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Blood Pressure */}
                        <div className="space-y-2">
                            <Label>Blood Pressure (mmHg)</Label>
                            <div className="flex gap-2">
                                <Input
                                    type="number"
                                    placeholder="Systolic"
                                    value={formData.bloodPressureSystolic}
                                    onChange={(e) => setFormData({ ...formData, bloodPressureSystolic: e.target.value })}
                                />
                                <span className="self-center">/</span>
                                <Input
                                    type="number"
                                    placeholder="Diastolic"
                                    value={formData.bloodPressureDiastolic}
                                    onChange={(e) => setFormData({ ...formData, bloodPressureDiastolic: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Heart Rate */}
                        <div className="space-y-2">
                            <Label htmlFor="heartRate">Heart Rate (bpm)</Label>
                            <Input
                                id="heartRate"
                                type="number"
                                placeholder="e.g., 72"
                                value={formData.heartRate}
                                onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                            />
                        </div>

                        {/* Temperature */}
                        <div className="space-y-2">
                            <Label htmlFor="temperature">Temperature (°C)</Label>
                            <Input
                                id="temperature"
                                type="number"
                                step="0.1"
                                placeholder="e.g., 36.5"
                                value={formData.temperature}
                                onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                            />
                        </div>

                        {/* Oxygen Saturation */}
                        <div className="space-y-2">
                            <Label htmlFor="oxygenSaturation">Oxygen Saturation (%)</Label>
                            <Input
                                id="oxygenSaturation"
                                type="number"
                                placeholder="e.g., 98"
                                value={formData.oxygenSaturation}
                                onChange={(e) => setFormData({ ...formData, oxygenSaturation: e.target.value })}
                            />
                        </div>

                        {/* Respiratory Rate */}
                        <div className="space-y-2">
                            <Label htmlFor="respiratoryRate">Respiratory Rate (breaths/min)</Label>
                            <Input
                                id="respiratoryRate"
                                type="number"
                                placeholder="e.g., 16"
                                value={formData.respiratoryRate}
                                onChange={(e) => setFormData({ ...formData, respiratoryRate: e.target.value })}
                            />
                        </div>

                        {/* Weight */}
                        <div className="space-y-2">
                            <Label htmlFor="weight">Weight (kg)</Label>
                            <Input
                                id="weight"
                                type="number"
                                step="0.1"
                                placeholder="e.g., 70.5"
                                value={formData.weight}
                                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                            />
                        </div>

                        {/* Height */}
                        <div className="space-y-2">
                            <Label htmlFor="height">Height (cm)</Label>
                            <Input
                                id="height"
                                type="number"
                                placeholder="e.g., 175"
                                value={formData.height}
                                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                            />
                        </div>

                        {/* Pain Level */}
                        <div className="space-y-2">
                            <Label htmlFor="painLevel">Pain Level (0-10)</Label>
                            <Input
                                id="painLevel"
                                type="number"
                                min="0"
                                max="10"
                                placeholder="0 (no pain) - 10 (worst pain)"
                                value={formData.painLevel}
                                onChange={(e) => setFormData({ ...formData, painLevel: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                            id="notes"
                            placeholder="Any additional observations..."
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            rows={3}
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Recording..." : "Record Vital Signs"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
