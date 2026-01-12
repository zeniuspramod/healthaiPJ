"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"
import { Plus, Trash2, Pill } from "lucide-react"
import { toast } from "sonner"

interface PrescriptionManagerProps {
    visitId: string
    patientId: string
    existingOrders: any[]
    onUpdate: () => void
}

export function PrescriptionManager({ visitId, patientId, existingOrders, onUpdate }: PrescriptionManagerProps) {
    const [medications, setMedications] = useState<any[]>([])
    const [currentMed, setCurrentMed] = useState({
        medicationName: "",
        dosage: "",
        frequency: "",
        duration: "",
        quantity: "",
        instructions: ""
    })
    const [saving, setSaving] = useState(false)

    const addMedication = () => {
        if (!currentMed.medicationName || !currentMed.dosage) {
            toast.error("Please enter medication name and dosage")
            return
        }
        setMedications([...medications, { ...currentMed, medicationId: "temp-" + Date.now() }])
        setCurrentMed({
            medicationName: "",
            dosage: "",
            frequency: "",
            duration: "",
            quantity: "",
            instructions: ""
        })
    }

    const removeMedication = (index: number) => {
        const newMeds = [...medications]
        newMeds.splice(index, 1)
        setMedications(newMeds)
    }

    const savePrescription = async () => {
        if (medications.length === 0) return

        setSaving(true)
        try {
            const res = await fetch("/api/outpatient/prescriptions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    visitId,
                    patientId,
                    medications,
                    notes: "Prescribed during consultation"
                })
            })

            if (!res.ok) throw new Error("Failed to create prescription")

            toast.success("Prescription created successfully")
            setMedications([])
            onUpdate()
        } catch (error) {
            console.error(error)
            toast.error("Failed to save prescription")
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>New Prescription</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Medication Name</Label>
                            <Input
                                placeholder="e.g. Amoxicillin"
                                value={currentMed.medicationName}
                                onChange={(e) => setCurrentMed({ ...currentMed, medicationName: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Dosage</Label>
                            <Input
                                placeholder="e.g. 500mg"
                                value={currentMed.dosage}
                                onChange={(e) => setCurrentMed({ ...currentMed, dosage: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Frequency</Label>
                            <Input
                                placeholder="e.g. TID (3 times a day)"
                                value={currentMed.frequency}
                                onChange={(e) => setCurrentMed({ ...currentMed, frequency: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Duration</Label>
                            <Input
                                placeholder="e.g. 7 days"
                                value={currentMed.duration}
                                onChange={(e) => setCurrentMed({ ...currentMed, duration: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Quantity</Label>
                            <Input
                                type="number"
                                placeholder="e.g. 21"
                                value={currentMed.quantity}
                                onChange={(e) => setCurrentMed({ ...currentMed, quantity: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Instructions</Label>
                            <Input
                                placeholder="e.g. Take after food"
                                value={currentMed.instructions}
                                onChange={(e) => setCurrentMed({ ...currentMed, instructions: e.target.value })}
                            />
                        </div>
                    </div>
                    <Button onClick={addMedication} className="w-full md:w-auto">
                        <Plus className="mr-2 h-4 w-4" /> Add Medication
                    </Button>

                    {medications.length > 0 && (
                        <div className="mt-4 border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Medication</TableHead>
                                        <TableHead>Dosage</TableHead>
                                        <TableHead>Freq</TableHead>
                                        <TableHead>Duration</TableHead>
                                        <TableHead>Qty</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {medications.map((med, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="font-medium">{med.medicationName}</TableCell>
                                            <TableCell>{med.dosage}</TableCell>
                                            <TableCell>{med.frequency}</TableCell>
                                            <TableCell>{med.duration}</TableCell>
                                            <TableCell>{med.quantity}</TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" onClick={() => removeMedication(i)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            <div className="p-4 flex justify-end bg-muted/20">
                                <Button onClick={savePrescription} disabled={saving}>
                                    {saving ? "Saving..." : "Create Prescription Order"}
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {existingOrders && existingOrders.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Prescription History</h3>
                    {existingOrders.map((order) => (
                        <Card key={order.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-center">
                                    <CardTitle className="text-base">
                                        Ordered on {new Date(order.prescriptionDate).toLocaleDateString()}
                                    </CardTitle>
                                    <Badge variant={order.status === 'pending' ? 'outline' : 'default'}>
                                        {order.status}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Medication</TableHead>
                                            <TableHead>Dosage</TableHead>
                                            <TableHead>Frequency</TableHead>
                                            <TableHead>Duration</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {order.medications.map((med: any) => (
                                            <TableRow key={med.id}>
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center">
                                                        <Pill className="mr-2 h-4 w-4 text-muted-foreground" />
                                                        {med.medicationName}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{med.dosage}</TableCell>
                                                <TableCell>{med.frequency}</TableCell>
                                                <TableCell>{med.duration}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
