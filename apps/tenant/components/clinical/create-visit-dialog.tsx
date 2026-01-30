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
    DialogTrigger,
} from "@healthai/ui"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

const formSchema = z.object({
    patientId: z.string().min(1, "Patient is required"),
    doctorId: z.string().min(1, "Doctor is required"),
    visitType: z.string().min(1, "Visit type is required"),
    chiefComplaint: z.string().min(1, "Chief complaint is required"),
    consultationFee: z.string().min(1, "Consultation fee is required"),
})

interface CreateVisitDialogProps {
    onVisitCreated?: () => void
    trigger?: React.ReactNode
}

export function CreateVisitDialog({ onVisitCreated, trigger }: CreateVisitDialogProps) {
    const [open, setOpen] = useState(false)
    const [patients, setPatients] = useState<any[]>([])
    const [doctors, setDoctors] = useState<any[]>([])
    const router = useRouter()

    const form = useForm<z.infer<typeof formSchema>>({
        // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
        resolver: zodResolver(formSchema),
        defaultValues: {
            patientId: "",
            doctorId: "",
            visitType: "new",
            chiefComplaint: "",
            consultationFee: "0",
        },
    })

    useEffect(() => {
        if (open) {
            fetchPatients()
            fetchDoctors()
        }
    }, [open])

    const fetchPatients = async () => {
        try {
            const res = await fetch("/api/patients?limit=100")
            const json = await res.json()
            if (json.success) {
                setPatients(json.data)
            }
        } catch (error) {
            console.error("Failed to fetch patients", error)
        }
    }

    const fetchDoctors = async () => {
        try {
            const res = await fetch("/api/doctors")
            const json = await res.json()
            if (json.success) {
                setDoctors(json.data)
            }
        } catch (error) {
            console.error("Failed to fetch doctors", error)
        }
    }

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        try {
            const res = await fetch("/api/outpatient/visits", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...values,
                    visitDate: new Date().toISOString(),
                }),
            })

            if (!res.ok) {
                const errorText = await res.text()
                throw new Error(errorText || "Failed to create visit")
            }

            setOpen(false)
            form.reset()
            router.refresh()
            if (onVisitCreated) {
                onVisitCreated()
            }
        } catch (error) {
            console.error("Error creating visit:", error)
            // You might want to add a toast here if you have the hook available
            alert("Failed to create visit: " + (error as Error).message)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? (
                    trigger
                ) : (
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        New Visit
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create Outpatient Visit</DialogTitle>
                    <DialogDescription>
                        Register a new patient visit for consultation.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="patientId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Patient</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a patient" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {patients.map((patient) => (
                                                <SelectItem key={patient.id} value={patient.id}>
                                                    {patient.firstName} {patient.lastName} ({patient.mrn})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="doctorId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Doctor</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a doctor" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {doctors.map((doctor) => (
                                                <SelectItem key={doctor.id} value={doctor.id}>
                                                    Dr. {doctor.firstName} {doctor.lastName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="visitType"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Visit Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="new">New Consultation</SelectItem>
                                            <SelectItem value="follow-up">Follow-up</SelectItem>
                                            <SelectItem value="emergency">Emergency</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="chiefComplaint"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Chief Complaint</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Reason for visit..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="consultationFee"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Consultation Fee</FormLabel>
                                    <FormControl>
                                        <Input type="number" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <Button type="submit">Create Visit</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
