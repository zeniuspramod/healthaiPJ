"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { User, FileText, Pill, Printer } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface PrescriptionDetailsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    prescription: any
}

export function PrescriptionDetailsDialog({ open, onOpenChange, prescription }: PrescriptionDetailsDialogProps) {
    if (!prescription) return null

    // Debug logging
    console.log('Prescription Details Dialog - Full prescription data:', prescription)
    console.log('Medications array:', prescription.medications)
    console.log('Medications length:', prescription.medications?.length)

    const handlePrint = () => {
        const printWindow = window.open('', '_blank')
        if (!printWindow) return

        const patient = prescription.patient
        const doctor = prescription.doctor

        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Prescription - ${patient?.firstName} ${patient?.lastName}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 40px;
                        max-width: 800px;
                        margin: 0 auto;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        border-bottom: 2px solid #333;
                        padding-bottom: 20px;
                    }
                    .section {
                        margin: 20px 0;
                    }
                    .section-title {
                        font-weight: bold;
                        font-size: 16px;
                        margin-bottom: 10px;
                        color: #333;
                    }
                    .info-row {
                        display: flex;
                        margin: 5px 0;
                    }
                    .info-label {
                        font-weight: bold;
                        width: 150px;
                    }
                    .medication {
                        border: 1px solid #ddd;
                        padding: 15px;
                        margin: 10px 0;
                        border-radius: 5px;
                    }
                    .medication-name {
                        font-weight: bold;
                        font-size: 14px;
                        margin-bottom: 5px;
                    }
                    .sig {
                        background: #f5f5f5;
                        padding: 10px;
                        margin-top: 10px;
                        border-left: 3px solid #666;
                        font-style: italic;
                    }
                    .footer {
                        margin-top: 50px;
                        text-align: center;
                        font-size: 12px;
                        color: #666;
                    }
                    @media print {
                        body { padding: 20px; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Prescription Order</h1>
                    <p>Date: ${formatDate(prescription.prescriptionDate)}</p>
                </div>

                <div class="section">
                    <div class="section-title">Patient Information</div>
                    <div class="info-row">
                        <span class="info-label">Name:</span>
                        <span>${patient?.firstName} ${patient?.lastName}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">MRN:</span>
                        <span>${patient?.mrn}</span>
                    </div>
                </div>

                <div class="section">
                    <div class="section-title">Prescribing Doctor</div>
                    <div class="info-row">
                        <span class="info-label">Doctor:</span>
                        <span>Dr. ${doctor?.firstName} ${doctor?.lastName}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Date:</span>
                        <span>${formatDate(prescription.prescriptionDate)}</span>
                    </div>
                </div>

                <div class="section">
                    <div class="section-title">Medications</div>
                    ${prescription.medications?.map((med: any) => `
                        <div class="medication">
                            <div class="medication-name">${med.medicationName}</div>
                            <div class="info-row">
                                <span class="info-label">Dosage:</span>
                                <span>${med.dosage}</span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Frequency:</span>
                                <span>${med.frequency}</span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Duration:</span>
                                <span>${med.duration}</span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Quantity:</span>
                                <span>${med.quantity} units</span>
                            </div>
                            ${med.instructions ? `
                                <div class="sig">
                                    <strong>Sig:</strong> ${med.instructions}
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>

                ${prescription.notes ? `
                    <div class="section">
                        <div class="section-title">Additional Notes</div>
                        <p>${prescription.notes}</p>
                    </div>
                ` : ''}

                ${prescription.status === 'dispensed' && prescription.dispensedDate ? `
                    <div class="section">
                        <div class="section-title">Dispensing Information</div>
                        <div class="info-row">
                            <span class="info-label">Dispensed Date:</span>
                            <span>${formatDate(prescription.dispensedDate)}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Dispensed By:</span>
                            <span>${prescription.dispensedBy}</span>
                        </div>
                    </div>
                ` : ''}

                <div class="footer">
                    <p>This is a computer-generated prescription.</p>
                    <p>Printed on: ${new Date().toLocaleString()}</p>
                </div>
            </body>
            </html>
        `

        printWindow.document.write(printContent)
        printWindow.document.close()
        printWindow.print()
    }

    const patient = prescription.patient
    const doctor = prescription.doctor
    const getStatusColor = (status: string) => {
        switch (status) {
            case "dispensed": return "bg-green-500"
            case "pending": return "bg-yellow-500"
            case "partially-dispensed": return "bg-blue-500"
            case "cancelled": return "bg-red-500"
            default: return "bg-gray-500"
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Prescription Details
                    </DialogTitle>
                    <DialogDescription>
                        Complete prescription information
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Patient & Doctor Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                                <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                                <div>
                                    <div className="font-semibold">Patient Details</div>
                                    <div className="text-sm">{patient?.firstName} {patient?.lastName}</div>
                                    <div className="text-xs text-muted-foreground">MRN: {patient?.mrn}</div>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                                <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                                <div>
                                    <div className="font-semibold">Prescribing Doctor</div>
                                    <div className="text-sm">Dr. {doctor?.firstName} {doctor?.lastName}</div>
                                    <div className="text-xs text-muted-foreground">Date: {formatDate(prescription.prescriptionDate)}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Status:</span>
                        <Badge className={`${getStatusColor(prescription.status)} text-white`}>
                            {prescription.status}
                        </Badge>
                    </div>

                    <Separator />

                    {/* Medications */}
                    <div>
                        <div className="font-semibold flex items-center gap-2 mb-3">
                            <Pill className="h-4 w-4" />
                            Medications
                        </div>
                        <div className="space-y-3">
                            {prescription.medications && prescription.medications.length > 0 ? (
                                prescription.medications.map((med: any, idx: number) => (
                                    <div key={idx} className="border rounded-lg p-4 space-y-2">
                                        <div className="flex justify-between items-start">
                                            <div className="font-medium text-lg">{med.medicationName}</div>
                                            <Badge variant="outline">Qty: {med.quantity}</Badge>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 text-sm">
                                            <div>
                                                <span className="text-muted-foreground">Dosage:</span>
                                                <div className="font-medium">{med.dosage}</div>
                                            </div>
                                            <div>
                                                <span className="text-muted-foreground">Frequency:</span>
                                                <div className="font-medium">{med.frequency}</div>
                                            </div>
                                            <div>
                                                <span className="text-muted-foreground">Duration:</span>
                                                <div className="font-medium">{med.duration}</div>
                                            </div>
                                        </div>
                                        {med.instructions && (
                                            <div className="bg-yellow-50 dark:bg-yellow-950/30 p-3 rounded text-sm">
                                                <span className="font-semibold">Sig:</span> {med.instructions}
                                            </div>
                                        )}
                                        {med.dispensedQuantity && (
                                            <div className="text-xs text-green-600 font-medium">
                                                ✓ Dispensed: {med.dispensedQuantity} units
                                            </div>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-muted-foreground border rounded-lg bg-muted/20">
                                    <Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    <p>No medications found for this prescription</p>
                                    <p className="text-xs mt-1">This may be a data issue. Please check the prescription details.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notes */}
                    {prescription.notes && (
                        <>
                            <Separator />
                            <div>
                                <div className="font-semibold mb-2">Additional Notes</div>
                                <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-lg text-sm">
                                    {prescription.notes}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Dispensing Info */}
                    {prescription.status === "dispensed" && prescription.dispensedDate && (
                        <>
                            <Separator />
                            <div>
                                <div className="font-semibold mb-2">Dispensing Information</div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <span className="text-muted-foreground">Dispensed By:</span>
                                        <div className="font-medium">{prescription.dispensedBy}</div>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Dispensed Date:</span>
                                        <div className="font-medium">{formatDate(prescription.dispensedDate)}</div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                    <Button onClick={handlePrint} className="gap-2">
                        <Printer className="h-4 w-4" />
                        Print
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
