"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { Download, Mail, MessageSquare, Printer, X } from "lucide-react"
import { useToast } from "@healthai/ui"

interface ReceiptViewerProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    receiptData: {
        receiptNumber: string
        date: string
        patientName: string
        items: Array<{ name: string; amount: number }>
        total: number
        paymentMethod: string
        pdfUrl?: string
    }
}

export function ReceiptViewer({ open, onOpenChange, receiptData }: ReceiptViewerProps) {
    const [loading, setLoading] = useState(false)
    const { toast } = useToast()

    const handleDownload = () => {
        if (receiptData.pdfUrl) {
            const link = document.createElement('a')
            link.href = receiptData.pdfUrl
            link.download = `receipt_${receiptData.receiptNumber}.pdf`
            link.click()
        }
    }

    const handlePrint = () => {
        if (receiptData.pdfUrl) {
            const printWindow = window.open(receiptData.pdfUrl)
            printWindow?.print()
        }
    }

    const handleEmail = async () => {
        setLoading(true)
        try {
            const res = await fetch("/api/receipts/send-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    receiptNumber: receiptData.receiptNumber,
                }),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Receipt sent via email",
                })
            } else {
                throw new Error("Failed to send email")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to send receipt via email",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    const handleWhatsApp = async () => {
        setLoading(true)
        try {
            const res = await fetch("/api/receipts/send-whatsapp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    receiptNumber: receiptData.receiptNumber,
                }),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Receipt sent via WhatsApp",
                })
            } else {
                throw new Error("Failed to send WhatsApp")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to send receipt via WhatsApp",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle>Receipt</DialogTitle>
                        <Badge variant="outline" className="text-xs">
                            {receiptData.receiptNumber}
                        </Badge>
                    </div>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Receipt Preview */}
                    {receiptData.pdfUrl ? (
                        <div className="border rounded-lg overflow-hidden">
                            <iframe
                                src={receiptData.pdfUrl}
                                className="w-full h-[500px]"
                                title="Receipt Preview"
                            />
                        </div>
                    ) : (
                        <div className="border rounded-lg p-6 space-y-4">
                            <div className="text-center">
                                <h3 className="text-lg font-semibold">Receipt</h3>
                                <p className="text-sm text-muted-foreground">{receiptData.date}</p>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Patient:</span>
                                    <span className="font-medium">{receiptData.patientName}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Payment Method:</span>
                                    <span className="font-medium">{receiptData.paymentMethod}</span>
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="font-medium mb-2">Items</h4>
                                {receiptData.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-sm py-1">
                                        <span>{item.name}</span>
                                        <span>₹{item.amount}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t pt-4">
                                <div className="flex justify-between font-bold">
                                    <span>Total</span>
                                    <span>₹{receiptData.total}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="grid grid-cols-4 gap-2">
                        <Button
                            variant="outline"
                            onClick={handleDownload}
                            disabled={!receiptData.pdfUrl}
                            className="gap-2"
                        >
                            <Download className="h-4 w-4" />
                            Download
                        </Button>
                        <Button
                            variant="outline"
                            onClick={handlePrint}
                            disabled={!receiptData.pdfUrl}
                            className="gap-2"
                        >
                            <Printer className="h-4 w-4" />
                            Print
                        </Button>
                        <Button
                            variant="outline"
                            onClick={handleEmail}
                            disabled={loading}
                            className="gap-2"
                        >
                            <Mail className="h-4 w-4" />
                            Email
                        </Button>
                        <Button
                            variant="outline"
                            onClick={handleWhatsApp}
                            disabled={loading}
                            className="gap-2"
                        >
                            <MessageSquare className="h-4 w-4" />
                            WhatsApp
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
