"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@healthai/ui"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Loader2, Save, CheckCircle, ArrowLeft, Stethoscope, Pill, FlaskConical, History } from "lucide-react"
import { toast } from "sonner"
import { PatientBanner } from "./patient-banner"
import { PrescriptionManager } from "./prescription-manager"
import { LabOrderManager } from "./lab-order-manager"
import { PatientHistory } from "./patient-history"

interface ConsultationViewProps {
    visitId: string
}

export function ConsultationView({ visitId }: ConsultationViewProps) {
    const [visit, setVisit] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const router = useRouter()

    // Form states
    const [vitals, setVitals] = useState({
        bloodPressure: "",
        heartRate: "",
        temperature: "",
        respiratoryRate: "",
        oxygenSaturation: "",
        weight: "",
    })

    const [notes, setNotes] = useState({
        chiefComplaint: "",
        diagnosis: "",
        notes: "",
    })

    useEffect(() => {
        fetchVisit()
    }, [visitId])

    const fetchVisit = async () => {
        try {
            const res = await fetch(`/api/outpatient/visits/${visitId}`)
            if (!res.ok) throw new Error("Failed to fetch visit")
            const data = await res.json()
            setVisit(data)

            // Initialize form data
            setVitals({
                bloodPressure: data.bloodPressure || "",
                heartRate: data.heartRate?.toString() || "",
                temperature: data.temperature?.toString() || "",
                respiratoryRate: data.respiratoryRate?.toString() || "",
                oxygenSaturation: data.oxygenSaturation?.toString() || "",
                weight: data.weight?.toString() || "",
            })
            setNotes({
                chiefComplaint: data.chiefComplaint || "",
                diagnosis: data.diagnosis || "",
                notes: data.notes || "",
            })
        } catch (error) {
            console.error("Error fetching visit:", error)
            toast.error("Failed to load consultation details")
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async (complete = false) => {
        setSaving(true)
        try {
            const payload = {
                ...vitals,
                ...notes,
                status: complete ? "completed" : "in-consultation",
                consultationStartTime: visit.consultationStartTime || new Date().toISOString(),
                consultationEndTime: complete ? new Date().toISOString() : undefined,
            }

            const res = await fetch(`/api/outpatient/visits/${visitId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (!res.ok) throw new Error("Failed to save")

            const updatedVisit = await res.json()
            setVisit(updatedVisit)

            if (complete) {
                toast.success("Consultation Completed", {
                    description: "The visit has been marked as completed."
                })
                router.push("/dashboard/clinical/outpatient")
            } else {
                toast.success("Saved", {
                    description: "Consultation details saved successfully."
                })
            }
        } catch (error) {
            console.error("Error saving:", error)
            toast.error("Failed to save changes")
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        )
    }

    if (!visit) {
        return <div>Visit not found</div>
    }

    if (!visit.patient) {
        return <div>Patient data not found</div>
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header Actions */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Consultation</h2>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <span>{new Date().toLocaleDateString()}</span>
                            <span>•</span>
                            <Badge variant={visit.status === "completed" ? "secondary" : "default"}>
                                {visit.status}
                            </Badge>
                        </div>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <Button variant="outline" onClick={() => handleSave(false)} disabled={saving || visit.status === "completed"}>
                        <Save className="mr-2 h-4 w-4" />
                        Save Draft
                    </Button>
                    <Button onClick={() => handleSave(true)} disabled={saving || visit.status === "completed"}>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Complete
                    </Button>
                </div>
            </div>

            {/* Patient Banner */}
            <PatientBanner patient={visit.patient} />

            {/* Main Tabs */}
            <Tabs defaultValue="consultation" className="space-y-4">
                <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
                    <TabsTrigger value="consultation" className="flex items-center gap-2">
                        <Stethoscope className="h-4 w-4" /> Consultation
                    </TabsTrigger>
                    <TabsTrigger value="prescriptions" className="flex items-center gap-2">
                        <Pill className="h-4 w-4" /> Prescriptions
                    </TabsTrigger>
                    <TabsTrigger value="labs" className="flex items-center gap-2">
                        <FlaskConical className="h-4 w-4" /> Lab Orders
                    </TabsTrigger>
                    <TabsTrigger value="history" className="flex items-center gap-2">
                        <History className="h-4 w-4" /> History
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="consultation" className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Clinical Notes</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Chief Complaint</Label>
                                        <Textarea
                                            value={notes.chiefComplaint}
                                            onChange={(e) => setNotes({ ...notes, chiefComplaint: e.target.value })}
                                            className="bg-muted/20"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Diagnosis</Label>
                                        <Textarea
                                            placeholder="Enter diagnosis..."
                                            value={notes.diagnosis}
                                            onChange={(e) => setNotes({ ...notes, diagnosis: e.target.value })}
                                            className="bg-muted/20"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Treatment Plan / Notes</Label>
                                        <Textarea
                                            className="min-h-[200px] bg-muted/20"
                                            placeholder="Detailed clinical notes, treatment plan, etc."
                                            value={notes.notes}
                                            onChange={(e) => setNotes({ ...notes, notes: e.target.value })}
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="md:col-span-1 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Vitals</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Blood Pressure</Label>
                                        <Input
                                            placeholder="120/80"
                                            value={vitals.bloodPressure}
                                            onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Heart Rate</Label>
                                            <Input
                                                type="number"
                                                value={vitals.heartRate}
                                                onChange={(e) => setVitals({ ...vitals, heartRate: e.target.value })}
                                                placeholder="bpm"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Temp (°C)</Label>
                                            <Input
                                                type="number"
                                                step="0.1"
                                                value={vitals.temperature}
                                                onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Resp. Rate</Label>
                                            <Input
                                                type="number"
                                                value={vitals.respiratoryRate}
                                                onChange={(e) => setVitals({ ...vitals, respiratoryRate: e.target.value })}
                                                placeholder="bpm"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>O2 Sat (%)</Label>
                                            <Input
                                                type="number"
                                                value={vitals.oxygenSaturation}
                                                onChange={(e) => setVitals({ ...vitals, oxygenSaturation: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Weight (kg)</Label>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            value={vitals.weight}
                                            onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="prescriptions">
                    <PrescriptionManager
                        visitId={visitId}
                        patientId={visit.patientId}
                        existingOrders={visit.prescriptionOrders || []}
                        onUpdate={fetchVisit}
                    />
                </TabsContent>

                <TabsContent value="labs">
                    <LabOrderManager
                        visitId={visitId}
                        patientId={visit.patientId}
                        existingOrders={visit.labOrders || []}
                        onUpdate={fetchVisit}
                    />
                </TabsContent>

                <TabsContent value="history">
                    <PatientHistory
                        patientId={visit.patientId}
                        currentVisitId={visitId}
                    />
                </TabsContent>
            </Tabs>
        </div>
    )
}
