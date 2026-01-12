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

interface ImagingFindingsFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    imagingOrder: any
    onSubmit: (data: any) => Promise<void>
}

export function ImagingFindingsForm({
    open,
    onOpenChange,
    imagingOrder,
    onSubmit,
}: ImagingFindingsFormProps) {
    const [findings, setFindings] = useState(imagingOrder?.findings || "")
    const [impression, setImpression] = useState(imagingOrder?.impression || "")
    const [radiologistId, setRadiologistId] = useState(imagingOrder?.radiologistId || "")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        setLoading(true)
        try {
            await onSubmit({
                findings,
                impression,
                radiologistId,
                status: "completed",
            })
            onOpenChange(false)
        } catch (error) {
            console.error("Error submitting findings:", error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Enter Imaging Findings</DialogTitle>
                    <DialogDescription>
                        {imagingOrder?.imagingType} - {imagingOrder?.bodyPart}
                        <br />
                        Patient: {imagingOrder?.patient?.firstName} {imagingOrder?.patient?.lastName}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Order Details */}
                    <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                        <div className="text-sm">
                            <span className="font-medium">Order Number:</span> {imagingOrder?.orderNumber}
                        </div>
                        <div className="text-sm">
                            <span className="font-medium">Clinical Indication:</span> {imagingOrder?.clinicalIndication}
                        </div>
                    </div>

                    {/* Radiologist ID */}
                    <div className="space-y-2">
                        <Label htmlFor="radiologistId">Radiologist ID</Label>
                        <Input
                            id="radiologistId"
                            placeholder="Enter radiologist ID"
                            value={radiologistId}
                            onChange={(e) => setRadiologistId(e.target.value)}
                        />
                    </div>

                    {/* Findings */}
                    <div className="space-y-2">
                        <Label htmlFor="findings">Findings *</Label>
                        <Textarea
                            id="findings"
                            placeholder="Enter detailed radiological findings..."
                            value={findings}
                            onChange={(e) => setFindings(e.target.value)}
                            rows={6}
                        />
                        <p className="text-xs text-muted-foreground">
                            Describe what was observed in the imaging study
                        </p>
                    </div>

                    {/* Impression */}
                    <div className="space-y-2">
                        <Label htmlFor="impression">Impression *</Label>
                        <Textarea
                            id="impression"
                            placeholder="Enter clinical impression and conclusion..."
                            value={impression}
                            onChange={(e) => setImpression(e.target.value)}
                            rows={4}
                        />
                        <p className="text-xs text-muted-foreground">
                            Provide the clinical interpretation and diagnosis
                        </p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading || !findings || !impression}>
                        {loading ? "Submitting..." : "Submit Findings"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
