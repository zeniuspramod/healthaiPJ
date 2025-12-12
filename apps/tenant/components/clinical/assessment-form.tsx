"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { triageAssessmentSchema, TriageAssessmentFormValues } from "@/lib/validations/triage"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"

interface AssessmentFormProps {
    patientId?: string
    onSuccess?: () => void
}

export function AssessmentForm({ patientId, onSuccess }: AssessmentFormProps) {
    const { toast } = useToast()
    const [loading, setLoading] = useState(false)

    const form = useForm<TriageAssessmentFormValues>({
        resolver: zodResolver(triageAssessmentSchema),
        defaultValues: {
            patientId: patientId || "",
            chiefComplaint: "",
            triageLevel: "",
            painLevel: "",
            consciousLevel: "",
            temperature: "",
            bloodPressure: "",
            heartRate: "",
            respiratoryRate: "",
            oxygenSaturation: "",
            notes: "",
        },
    })

    async function onSubmit(data: TriageAssessmentFormValues) {
        setLoading(true)
        try {
            const response = await fetch("/api/triage", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                throw new Error("Failed to create assessment")
            }

            toast({
                title: "Assessment created",
                description: "Patient has been added to the triage queue.",
            })

            form.reset()
            if (onSuccess) {
                onSuccess()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Something went wrong. Please try again.",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {!patientId && (
                    <FormField
                        control={form.control}
                        name="patientId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Patient ID</FormLabel>
                                <FormControl>
                                    <Input placeholder="Enter Patient ID" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <FormField
                    control={form.control}
                    name="chiefComplaint"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Chief Complaint</FormLabel>
                            <FormControl>
                                <Textarea placeholder="Describe the patient's main complaint" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="painLevel"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pain Level (1-10)</FormLabel>
                                <FormControl>
                                    <Input type="number" min="1" max="10" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="consciousLevel"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Conscious Level</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select level" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="Alert">Alert</SelectItem>
                                        <SelectItem value="Verbal">Verbal</SelectItem>
                                        <SelectItem value="Pain">Pain</SelectItem>
                                        <SelectItem value="Unresponsive">Unresponsive</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="triageLevel"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Triage Level</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select priority level" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="1">Level 1 - Resuscitation (Immediate)</SelectItem>
                                    <SelectItem value="2">Level 2 - Emergent (Very Urgent)</SelectItem>
                                    <SelectItem value="3">Level 3 - Urgent</SelectItem>
                                    <SelectItem value="4">Level 4 - Less Urgent</SelectItem>
                                    <SelectItem value="5">Level 5 - Non-Urgent</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="temperature"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Temperature (°C)</FormLabel>
                                <FormControl>
                                    <Input type="number" step="0.1" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="bloodPressure"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Blood Pressure</FormLabel>
                                <FormControl>
                                    <Input placeholder="120/80" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="heartRate"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Heart Rate (bpm)</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="oxygenSaturation"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>O2 Saturation (%)</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                                <Textarea placeholder="Additional observations" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <Button type="submit" disabled={loading}>
                    {loading ? "Submitting..." : "Submit Assessment"}
                </Button>
            </form>
        </Form>
    )
}
