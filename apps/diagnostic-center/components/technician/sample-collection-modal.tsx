"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button, Input, Label } from "@healthai/ui"
import { QrCode, CheckCircle2, Loader2, TestTube } from "lucide-react"
import { toast } from "sonner"

interface SampleCollectionModalProps {
    trigger: React.ReactNode
    orderId: string
    orderNumber: string
    patientName: string
    onSuccess?: () => void
}

export function SampleCollectionModal({ trigger, orderId, orderNumber, patientName, onSuccess }: SampleCollectionModalProps) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(1) // 1: Details, 2: Success
    const [sampleType, setSampleType] = useState("blood")
    const [containerType, setContainerType] = useState("EDTA")
    const [notes, setNotes] = useState("")
    const [loading, setLoading] = useState(false)
    const [barcode, setBarcode] = useState("")

    const handleCollect = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/lab-orders/${orderId}/collect-sample`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sampleType,
                    containerType,
                    notes
                })
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            const data = await res.json()
            setBarcode(data.sample.barcodeNumber)
            setStep(2)
            toast.success('Sample collected successfully')
            onSuccess?.()
        } catch (error: any) {
            console.error('Error collecting sample:', error)
            toast.error('Failed to collect sample: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const handleClose = () => {
        setOpen(false)
        setTimeout(() => {
            setStep(1)
            setSampleType("blood")
            setContainerType("EDTA")
            setNotes("")
            setBarcode("")
        }, 300)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Sample Collection</DialogTitle>
                </DialogHeader>

                <div className="py-4">
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="p-3 bg-muted rounded-lg">
                                <p className="text-sm font-medium">Order: {orderNumber}</p>
                                <p className="text-sm text-muted-foreground">Patient: {patientName}</p>
                            </div>

                            <div className="space-y-2">
                                <Label>Sample Type</Label>
                                <select
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={sampleType}
                                    onChange={(e) => setSampleType(e.target.value)}
                                >
                                    <option value="blood">Blood</option>
                                    <option value="urine">Urine</option>
                                    <option value="serum">Serum</option>
                                    <option value="plasma">Plasma</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <Label>Container Type</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant={containerType === "EDTA" ? "default" : "outline"}
                                        className="justify-start gap-2 h-auto py-3"
                                        onClick={() => setContainerType("EDTA")}
                                    >
                                        <div className="w-3 h-8 bg-purple-500 rounded-sm" /> EDTA
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={containerType === "Serum" ? "default" : "outline"}
                                        className="justify-start gap-2 h-auto py-3"
                                        onClick={() => setContainerType("Serum")}
                                    >
                                        <div className="w-3 h-8 bg-yellow-500 rounded-sm" /> Serum
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Notes (Optional)</Label>
                                <Input
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Any special observations..."
                                />
                            </div>

                            <Button className="w-full" onClick={handleCollect} disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Confirm Collection
                            </Button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="text-center space-y-4 py-4">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                                <TestTube className="h-8 w-8 text-green-600" />
                            </div>
                            <h3 className="font-semibold text-lg">Sample Collected</h3>
                            <div className="p-3 bg-muted rounded-lg">
                                <p className="text-sm font-medium">Barcode</p>
                                <p className="text-lg font-mono font-bold">{barcode}</p>
                            </div>
                            <p className="text-muted-foreground text-sm">Sample ready for processing</p>
                            <Button onClick={handleClose} className="w-full">Done</Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
