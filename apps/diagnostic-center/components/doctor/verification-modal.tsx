"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@healthai/ui"
import { Button, Input, Label, Badge, ScrollArea } from "@healthai/ui"
import { FileCheck, AlertTriangle, PenTool, Check, X } from "lucide-react"

export function VerificationModal({
    trigger,
    reportId,
    patientName,
    hasCritical
}: {
    trigger: React.ReactNode,
    reportId: string,
    patientName: string,
    hasCritical: boolean
}) {
    const [open, setOpen] = useState(false)
    const [status, setStatus] = useState<'review' | 'signing' | 'approved'>('review')

    const handleSign = () => {
        setStatus('signing')
        setTimeout(() => {
            setStatus('approved')
        }, 1500)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-2xl h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex justify-between items-center">
                        <span>Review Report: {reportId}</span>
                        {hasCritical && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" /> Critical Values
                            </Badge>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 overflow-hidden bg-muted/20 rounded-md border p-4 flex flex-col">
                    {/* Mock Report Preview */}
                    <ScrollArea className="flex-1 bg-white p-6 shadow-sm">
                        <div className="text-center border-b pb-4 mb-4">
                            <h2 className="text-xl font-bold text-primary">Zenius Diagnostic Center</h2>
                            <p className="text-xs text-muted-foreground">123 Health Avenue, Medical District</p>
                        </div>

                        <div className="flex justify-between mb-6 text-sm">
                            <div>
                                <p className="font-semibold">{patientName}</p>
                                <p>Male, 34 Years</p>
                                <p>Ref By: Dr. Somnath</p>
                            </div>
                            <div className="text-right">
                                <p>Report No: {reportId}</p>
                                <p>Date: 29 Dec 2024</p>
                            </div>
                        </div>

                        <table className="w-full text-sm mb-6">
                            <thead>
                                <tr className="border-b bg-muted/50">
                                    <th className="text-left p-2">Test Name</th>
                                    <th className="text-left p-2">Result</th>
                                    <th className="text-left p-2">Units</th>
                                    <th className="text-left p-2">Reference Range</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b">
                                    <td className="p-2 font-medium">Hemoglobin</td>
                                    <td className="p-2 font-bold">14.2</td>
                                    <td className="p-2">g/dL</td>
                                    <td className="p-2">13.0 - 17.0</td>
                                </tr>
                                <tr className="border-b bg-red-50">
                                    <td className="p-2 font-medium">Total WBC Count</td>
                                    <td className="p-2 font-bold text-red-600 flex items-center gap-1">
                                        12,500 <AlertTriangle className="h-3 w-3" />
                                    </td>
                                    <td className="p-2">/cmm</td>
                                    <td className="p-2">4,000 - 11,000</td>
                                </tr>
                                <tr className="border-b">
                                    <td className="p-2 font-medium">Platelet Count</td>
                                    <td className="p-2 font-bold">2.5</td>
                                    <td className="p-2">lakh/cmm</td>
                                    <td className="p-2">1.5 - 4.5</td>
                                </tr>
                            </tbody>
                        </table>

                        <div className="text-xs text-muted-foreground mt-8 border-t pt-4">
                            <p>End of Report</p>
                        </div>
                    </ScrollArea>
                </div>

                {status === 'approved' ? (
                    <div className="flex flex-col items-center justify-center p-6 bg-green-50 rounded-lg text-green-800 border border-green-200">
                        <Check className="h-12 w-12 mb-2" />
                        <h3 className="font-bold">Report Signed & Released</h3>
                        <p className="text-sm">Patient will be notified via SMS shortly.</p>
                        <Button className="mt-4" onClick={() => setOpen(false)}>Close</Button>
                    </div>
                ) : (
                    <DialogFooter className="gap-2 sm:gap-0 mt-4">
                        <Button variant="destructive" className="mr-auto">
                            <X className="mr-2 h-4 w-4" /> Reject & Remark
                        </Button>
                        <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button onClick={handleSign} disabled={status === 'signing'}>
                            {status === 'signing' ? (
                                "Signing..."
                            ) : (
                                <>
                                    <PenTool className="mr-2 h-4 w-4" />
                                    Verify & Sign
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}
