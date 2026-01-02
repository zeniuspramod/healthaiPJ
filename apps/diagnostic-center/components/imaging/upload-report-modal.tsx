"use client"

import { useState } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Label, Textarea, Input
} from "@healthai/ui"
import { Upload, X, FileImage, Loader2 } from "lucide-react"
import { useToast } from "@healthai/ui"

interface UploadReportModalProps {
    open: boolean
    onClose: () => void
    orderId: string
    orderNumber: string
    patientName: string
    onSuccess: () => void
}

export function UploadReportModal({
    open,
    onClose,
    orderId,
    orderNumber,
    patientName,
    onSuccess
}: UploadReportModalProps) {
    const [findings, setFindings] = useState("")
    const [impression, setImpression] = useState("")
    const [images, setImages] = useState<File[]>([])
    const [uploading, setUploading] = useState(false)
    const { toast } = useToast()

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files)
            setImages(prev => [...prev, ...newFiles])
        }
    }

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = async () => {
        if (!findings.trim() || !impression.trim()) {
            toast({
                title: "Validation Error",
                description: "Please provide both findings and impression",
                variant: "destructive"
            })
            return
        }

        setUploading(true)
        try {
            // Upload images first (if any)
            let imageUrls: string[] = []
            if (images.length > 0) {
                const formData = new FormData()
                images.forEach(img => formData.append('images', img))
                formData.append('orderId', orderId)

                const uploadRes = await fetch('/api/imaging-orders/upload-images', {
                    method: 'POST',
                    body: formData
                })

                if (uploadRes.ok) {
                    const data = await uploadRes.json()
                    imageUrls = data.imageUrls
                }
            }

            // Update order with report
            const res = await fetch(`/api/imaging-orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: 'completed',
                    findings,
                    impression,
                    imageUrls,
                    reportedAt: new Date().toISOString()
                })
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Report uploaded successfully"
                })
                onSuccess()
                handleClose()
            } else {
                throw new Error('Failed to upload report')
            }
        } catch (error) {
            console.error('Error uploading report:', error)
            toast({
                title: "Error",
                description: "Failed to upload report. Please try again.",
                variant: "destructive"
            })
        } finally {
            setUploading(false)
        }
    }

    const handleClose = () => {
        setFindings("")
        setImpression("")
        setImages([])
        onClose()
    }

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Upload Imaging Report</DialogTitle>
                    <div className="text-sm text-muted-foreground mt-2">
                        <p>Order: {orderNumber}</p>
                        <p>Patient: {patientName}</p>
                    </div>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Findings */}
                    <div className="space-y-2">
                        <Label htmlFor="findings">Findings *</Label>
                        <Textarea
                            id="findings"
                            placeholder="Enter detailed findings from the imaging study..."
                            value={findings}
                            onChange={(e) => setFindings(e.target.value)}
                            rows={6}
                            className="resize-none"
                        />
                    </div>

                    {/* Impression */}
                    <div className="space-y-2">
                        <Label htmlFor="impression">Impression *</Label>
                        <Textarea
                            id="impression"
                            placeholder="Enter clinical impression and diagnosis..."
                            value={impression}
                            onChange={(e) => setImpression(e.target.value)}
                            rows={4}
                            className="resize-none"
                        />
                    </div>

                    {/* Image Upload */}
                    <div className="space-y-2">
                        <Label>Images (Optional)</Label>
                        <div className="border-2 border-dashed rounded-lg p-4">
                            <Input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageSelect}
                                className="hidden"
                                id="image-upload"
                            />
                            <label
                                htmlFor="image-upload"
                                className="flex flex-col items-center justify-center cursor-pointer"
                            >
                                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                                <p className="text-sm text-muted-foreground">
                                    Click to upload images
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    PNG, JPG, JPEG up to 10MB each
                                </p>
                            </label>
                        </div>

                        {/* Image Preview */}
                        {images.length > 0 && (
                            <div className="grid grid-cols-3 gap-2 mt-3">
                                {images.map((img, idx) => (
                                    <div key={idx} className="relative group">
                                        <div className="aspect-square rounded-lg border bg-muted flex items-center justify-center overflow-hidden">
                                            <FileImage className="h-8 w-8 text-muted-foreground" />
                                            <span className="absolute bottom-1 left-1 text-xs bg-black/50 text-white px-1 rounded">
                                                {img.name.substring(0, 15)}...
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => removeImage(idx)}
                                            className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose} disabled={uploading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={uploading}>
                        {uploading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <Upload className="mr-2 h-4 w-4" />
                                Upload Report
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
