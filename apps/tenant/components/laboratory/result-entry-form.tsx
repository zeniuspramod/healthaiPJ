"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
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

interface ResultEntryFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    labOrder: any
    onSubmit: (data: any) => Promise<void>
}

export function ResultEntryForm({ open, onOpenChange, labOrder, onSubmit }: ResultEntryFormProps) {
    const [resultItems, setResultItems] = useState<any[]>([
        { parameter: "", value: "", unit: "", normalRange: "", flag: "normal", notes: "" },
    ])
    const [interpretation, setInterpretation] = useState("")
    const [loading, setLoading] = useState(false)

    const addResultItem = () => {
        setResultItems([
            ...resultItems,
            { parameter: "", value: "", unit: "", normalRange: "", flag: "normal", notes: "" },
        ])
    }

    const updateResultItem = (index: number, field: string, value: string) => {
        const updated = [...resultItems]
        updated[index] = { ...updated[index], [field]: value }
        setResultItems(updated)
    }

    const removeResultItem = (index: number) => {
        setResultItems(resultItems.filter((_, i) => i !== index))
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            await onSubmit({
                labOrderId: labOrder.id,
                testId: labOrder.testId || "test-id",
                testName: labOrder.testName || "Lab Test",
                resultItems: resultItems.filter((item) => item.parameter && item.value),
                interpretation,
            })
            onOpenChange(false)
            setResultItems([{ parameter: "", value: "", unit: "", normalRange: "", flag: "normal", notes: "" }])
            setInterpretation("")
        } catch (error) {
            console.error("Error submitting results:", error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Enter Test Results</DialogTitle>
                    <DialogDescription>
                        Enter individual test parameters and values for {labOrder?.patient?.firstName}{" "}
                        {labOrder?.patient?.lastName}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Result Items */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label>Test Parameters</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addResultItem}>
                                + Add Parameter
                            </Button>
                        </div>

                        {resultItems.map((item, index) => (
                            <div key={index} className="border rounded-lg p-4 space-y-3">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium">Parameter {index + 1}</span>
                                    {resultItems.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeResultItem(index)}
                                        >
                                            Remove
                                        </Button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <Label>Parameter Name *</Label>
                                        <Input
                                            placeholder="e.g., Hemoglobin"
                                            value={item.parameter}
                                            onChange={(e) => updateResultItem(index, "parameter", e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Value *</Label>
                                        <Input
                                            placeholder="e.g., 14.5"
                                            value={item.value}
                                            onChange={(e) => updateResultItem(index, "value", e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Unit</Label>
                                        <Input
                                            placeholder="e.g., g/dL"
                                            value={item.unit}
                                            onChange={(e) => updateResultItem(index, "unit", e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Normal Range</Label>
                                        <Input
                                            placeholder="e.g., 12.0-16.0"
                                            value={item.normalRange}
                                            onChange={(e) => updateResultItem(index, "normalRange", e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Flag</Label>
                                        <Select
                                            value={item.flag}
                                            onValueChange={(value) => updateResultItem(index, "flag", value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="normal">Normal</SelectItem>
                                                <SelectItem value="abnormal">Abnormal</SelectItem>
                                                <SelectItem value="critical-low">Critical Low</SelectItem>
                                                <SelectItem value="critical-high">Critical High</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Notes</Label>
                                        <Input
                                            placeholder="Optional notes"
                                            value={item.notes}
                                            onChange={(e) => updateResultItem(index, "notes", e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Interpretation */}
                    <div className="space-y-2">
                        <Label htmlFor="interpretation">Clinical Interpretation</Label>
                        <Textarea
                            id="interpretation"
                            placeholder="Enter clinical interpretation of results..."
                            value={interpretation}
                            onChange={(e) => setInterpretation(e.target.value)}
                            rows={4}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading ? "Submitting..." : "Submit Results"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
