"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Pill, Plus, Calendar as CalendarIcon, List } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MedicationAdherenceChart } from "@/components/patients/charts/medication-adherence-chart"
import { subDays } from "date-fns"
import { NewPrescriptionDialog } from "@/components/patients/dialogs/new-prescription-dialog"

interface Prescription {
    id: string
    medicationName: string
    dosage: string
    frequency: string
    instructions: string
    duration?: string
    quantity?: number
}

interface PrescriptionOrder {
    id: string
    prescriptionDate: Date | string
    status: string
    medications: Prescription[]
}

interface PrescriptionsListProps {
    prescriptions: PrescriptionOrder[]
    patientId?: string
    onRefresh?: () => void
}

export function PrescriptionsList({ prescriptions, patientId, onRefresh }: PrescriptionsListProps) {
    const [showNewDialog, setShowNewDialog] = useState(false)

    const handleSuccess = () => {
        if (onRefresh) {
            onRefresh()
        }
    }

    // Convert prescription orders to medication format
    const allMedications = prescriptions.map(order => ({
        id: order.id,
        medicationName: (order as any).medicationName || 'Unknown Medication',
        dosage: (order as any).dosage || 'N/A',
        frequency: (order as any).frequency || 'N/A',
        instructions: (order as any).instructions || '',
        duration: (order as any).duration,
        quantity: (order as any).quantity,
        prescriptionDate: (order as any).prescribedDate || order.prescriptionDate,
        orderStatus: order.status,
        orderId: order.id
    }))

    // Mock adherence data for demonstration
    const generateMockAdherenceData = () => {
        const data: { date: Date, status: 'taken' | 'missed' | 'skipped' | 'late', medicationName: string }[] = []
        const today = new Date()
        const medications = allMedications.map(p => p.medicationName).filter(Boolean)

        for (let i = 0; i < 30; i++) {
            const date = subDays(today, i)
            // Random status
            const statusOptions: ('taken' | 'missed' | 'skipped' | 'late')[] = ['taken', 'taken', 'taken', 'taken', 'missed', 'late']

            medications.forEach(med => {
                data.push({
                    date: date,
                    status: statusOptions[Math.floor(Math.random() * statusOptions.length)],
                    medicationName: med
                })
            })
        }
        return data
    }

    const adherenceData = generateMockAdherenceData()
    const medicationNames = allMedications.map(p => p.medicationName).filter(Boolean)

    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-base font-medium">Medications</CardTitle>
                    {patientId && (
                        <Button variant="outline" size="sm" onClick={() => setShowNewDialog(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            New Prescription
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="list" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="list">
                                <List className="h-4 w-4 mr-2" />
                                Active Prescriptions
                            </TabsTrigger>
                            <TabsTrigger value="adherence">
                                <CalendarIcon className="h-4 w-4 mr-2" />
                                Adherence
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="list" className="space-y-4">
                            {allMedications.length > 0 ? (
                                <div className="space-y-4">
                                    {allMedications.map((medication) => (
                                        <div key={medication.id} className="flex items-start justify-between p-4 border rounded-lg bg-slate-50">
                                            <div className="flex items-start gap-4">
                                                <div className="p-2 bg-white rounded-full border">
                                                    <Pill className="h-5 w-5 text-purple-500" />
                                                </div>
                                                <div>
                                                    <div className="font-medium">
                                                        {medication.medicationName}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {medication.dosage} - {medication.frequency}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground mt-1">
                                                        {medication.instructions}
                                                    </div>
                                                    {medication.duration && (
                                                        <div className="text-xs text-muted-foreground mt-1">
                                                            Duration: {medication.duration}
                                                        </div>
                                                    )}
                                                    <div className="mt-2">
                                                        <Badge variant={medication.orderStatus === 'active' ? 'default' : 'secondary'}>
                                                            {medication.orderStatus}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-sm text-muted-foreground text-right">
                                                <div>Prescribed on</div>
                                                <div>{formatDateTime(new Date(medication.prescriptionDate))}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Pill className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                    <p>No active prescriptions</p>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="adherence">
                            {allMedications.length > 0 ? (
                                <div className="h-[400px]">
                                    <MedicationAdherenceChart
                                        data={adherenceData}
                                        medications={medicationNames}
                                    />
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <p>No prescriptions to track adherence for</p>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            {patientId && (
                <NewPrescriptionDialog
                    open={showNewDialog}
                    onOpenChange={setShowNewDialog}
                    patientId={patientId}
                    onSuccess={handleSuccess}
                />
            )}
        </>
    )
}
