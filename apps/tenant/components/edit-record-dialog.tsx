"use client"

import { useState, useEffect } from "react"
import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Plus, Trash2, Loader2, X as XIcon } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@healthai/ui"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { medicalRecordSchema, type MedicalRecordFormValues } from "@/lib/validations/medical-record"
import { PatientCombobox } from "@/components/patient-combobox"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@healthai/ui"

interface MedicalRecord {
    id: string
    visitDate: string
    chiefComplaint: string
    symptoms: string[]
    diagnosis: string
    treatment: string
    notes: string
    temperature?: number | null
    bloodPressure?: string | null
    heartRate?: number | null
    respiratoryRate?: number | null
    oxygenSaturation?: number | null
    weight?: number | null
    height?: number | null
    patient: {
        id: string
        firstName: string
        lastName: string
        mrn: string
    }
    prescriptions: {
        id: string
        medication: string
        dosage: string
        frequency: string
        duration: string
        instructions?: string
    }[]
}

interface EditRecordDialogProps {
    record: MedicalRecord | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

interface Patient {
    id: string
    firstName: string
    lastName: string
    mrn: string
}

export function EditRecordDialog({ record, open, onOpenChange, onSuccess }: EditRecordDialogProps) {
    const [loading, setLoading] = useState(false)
    const [patients, setPatients] = useState<Patient[]>([])
    const [symptomInput, setSymptomInput] = useState("")

    const form = useForm({
        // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
        resolver: zodResolver(medicalRecordSchema),
        defaultValues: {
            patientId: "",
            visitDate: "",
            chiefComplaint: "",
            diagnosis: "",
            treatment: "",
            notes: "",
            symptoms: [],
            vitals: {
                temperature: null,
                bloodPressure: "",
                heartRate: null,
                respiratoryRate: null,
                oxygenSaturation: null,
                weight: null,
                height: null,
            },
            prescriptions: [],
        },
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "prescriptions",
    })

    // Fetch patients when dialog opens
    useEffect(() => {
        if (open) {
            const fetchData = async () => {
                try {
                    const patientsRes = await fetch("/api/clinical/patients")
                    if (patientsRes.ok) {
                        const patientsData = await patientsRes.json()
                        setPatients(patientsData)
                    }
                } catch (error) {
                    console.error("Error fetching data:", error)
                }
            }
            fetchData()
        }
    }, [open])

    // Populate form with record data
    useEffect(() => {
        if (record && open) {
            form.reset({
                patientId: record.patient.id,
                visitDate: new Date(record.visitDate).toISOString().split('T')[0],
                chiefComplaint: record.chiefComplaint,
                diagnosis: record.diagnosis,
                treatment: record.treatment,
                notes: record.notes,
                symptoms: record.symptoms,
                vitals: {
                    temperature: record.temperature || null,
                    bloodPressure: record.bloodPressure || "",
                    heartRate: record.heartRate || null,
                    respiratoryRate: record.respiratoryRate || null,
                    oxygenSaturation: record.oxygenSaturation || null,
                    weight: record.weight || null,
                    height: record.height || null,
                },
                prescriptions: record.prescriptions.map(p => ({
                    medication: p.medication,
                    dosage: p.dosage,
                    frequency: p.frequency,
                    duration: p.duration,
                    instructions: p.instructions || "",
                })),
            })
        }
    }, [record, open, form])

    const handleAddSymptom = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && symptomInput.trim()) {
            e.preventDefault()
            const currentSymptoms = form.getValues("symptoms") || []
            if (!currentSymptoms.includes(symptomInput.trim())) {
                form.setValue("symptoms", [...currentSymptoms, symptomInput.trim()])
            }
            setSymptomInput("")
        }
    }

    const removeSymptom = (symptom: string) => {
        const currentSymptoms = form.getValues("symptoms") || []
        form.setValue("symptoms", currentSymptoms.filter((s) => s !== symptom))
    }

    const onSubmit = async (data: MedicalRecordFormValues) => {
        if (!record) return

        try {
            setLoading(true)
            const response = await fetch(`/api/clinical/records/${record.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || "Failed to update record")
            }

            toast.success("Medical record updated successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error) {
            console.error("Error updating record:", error)
            toast.error(error instanceof Error ? error.message : "Failed to update medical record")
        } finally {
            setLoading(false)
        }
    }

    if (!record) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Medical Record</DialogTitle>
                    <DialogDescription>
                        Update medical record for {record.patient.firstName} {record.patient.lastName}
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="patientId"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Patient</FormLabel>
                                        <FormControl>
                                            <PatientCombobox
                                                patients={patients}
                                                value={field.value}
                                                onChange={field.onChange}
                                                disabled={true} // Disable patient change during edit
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="visitDate"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Visit Date</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="chiefComplaint"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Chief Complaint</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Severe headache, Fever" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="space-y-2">
                            <Label>Symptoms (Press Enter to add)</Label>
                            <Input
                                value={symptomInput}
                                onChange={(e) => setSymptomInput(e.target.value)}
                                onKeyDown={handleAddSymptom}
                                placeholder="Type a symptom and press Enter"
                            />
                            <div className="flex flex-wrap gap-2 mt-2">
                                {form.watch("symptoms")?.map((symptom, index) => (
                                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                        {symptom}
                                        <XIcon
                                            className="h-3 w-3 cursor-pointer hover:text-destructive"
                                            onClick={() => removeSymptom(symptom)}
                                        />
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="diagnosis"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Diagnosis</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Medical diagnosis" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="treatment"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Treatment Plan</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Prescribed treatment" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="space-y-4">
                            <Label className="text-base font-semibold">Vital Signs</Label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <FormField
                                    control={form.control}
                                    name="vitals.temperature"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Temperature (°F)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.bloodPressure"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Blood Pressure</FormLabel>
                                            <FormControl>
                                                <Input placeholder="120/80" {...field} value={field.value || ""} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.heartRate"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Heart Rate (bpm)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.respiratoryRate"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Resp. Rate (/min)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.oxygenSaturation"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">O2 Saturation (%)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.weight"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Weight (lbs)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="vitals.height"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Height (in)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    {...field}
                                                    value={field.value || ""}
                                                    onChange={e => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold">Prescriptions</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => append({
                                        medication: "",
                                        dosage: "",
                                        frequency: "",
                                        duration: "",
                                        instructions: ""
                                    })}
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Prescription
                                </Button>
                            </div>

                            {fields.map((field, index) => (
                                <div key={field.id} className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg relative bg-muted/20">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-destructive"
                                        onClick={() => remove(index)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>

                                    <FormField
                                        control={form.control}
                                        name={`prescriptions.${index}.medication`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Medication</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g., Amoxicillin" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`prescriptions.${index}.dosage`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Dosage</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g., 500mg" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`prescriptions.${index}.frequency`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Frequency</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g., Twice daily" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`prescriptions.${index}.duration`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Duration</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g., 7 days" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <div className="col-span-1 md:col-span-2">
                                        <FormField
                                            control={form.control}
                                            name={`prescriptions.${index}.instructions`}
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-xs">Instructions</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="e.g., Take with food" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Additional notes..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-[#FF6B35] hover:bg-[#FF6B35]/90" disabled={loading}>
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    "Save Changes"
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
