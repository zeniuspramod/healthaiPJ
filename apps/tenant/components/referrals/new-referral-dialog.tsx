"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createReferralSchema, type CreateReferralInput } from "@/lib/validations/referral"
import { Loader2 } from "lucide-react"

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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { toast } from "sonner"

interface Patient {
    id: string
    firstName: string
    lastName: string
    mrn: string
}

interface NewReferralDialogProps {
    onSuccess?: () => void
}

export function NewReferralDialog({ onSuccess }: NewReferralDialogProps) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [patients, setPatients] = useState<Patient[]>([])
    const [loadingPatients, setLoadingPatients] = useState(false)

    const form = useForm<CreateReferralInput>({
        // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
        resolver: zodResolver(createReferralSchema),
        defaultValues: {
            priority: "routine",
            referralType: "specialist",
        },
    })

    useEffect(() => {
        if (open) {
            fetchPatients()
        }
    }, [open])

    async function fetchPatients() {
        try {
            setLoadingPatients(true)
            const response = await fetch("/api/patients")
            if (!response.ok) throw new Error("Failed to fetch patients")
            const result = await response.json()
            // The API returns { data: [...], meta: {...} }
            setPatients(result.data || [])
        } catch (error) {
            console.error("Error fetching patients:", error)
            toast.error("Failed to load patients")
        } finally {
            setLoadingPatients(false)
        }
    }

    async function onSubmit(values: CreateReferralInput) {
        setIsLoading(true)
        try {
            const response = await fetch("/api/referrals", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(values),
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || "Failed to create referral")
            }

            toast.success("Referral created successfully")
            setOpen(false)
            form.reset()
            onSuccess?.()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to create referral")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>New Referral</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create New Referral</DialogTitle>
                    <DialogDescription>
                        Refer a patient to a specialist or another facility.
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
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={loadingPatients ? "Loading patients..." : "Select patient"} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {patients.map((patient) => (
                                                <SelectItem key={patient.id} value={patient.id}>
                                                    {patient.firstName} {patient.lastName} (MRN: {patient.mrn})
                                                </SelectItem>
                                            ))}
                                            {patients.length === 0 && !loadingPatients && (
                                                <div className="p-2 text-sm text-muted-foreground">No patients found</div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="referralType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Referral Type</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="internal">Internal</SelectItem>
                                                <SelectItem value="external">External</SelectItem>
                                                <SelectItem value="specialist">Specialist</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="priority"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Priority</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select priority" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="routine">Routine</SelectItem>
                                                <SelectItem value="urgent">Urgent</SelectItem>
                                                <SelectItem value="emergency">Emergency</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="reason"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Reason for Referral</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Brief reason for the referral..."
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="clinicalNotes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Clinical Notes (Optional)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Detailed clinical notes including relevant history, symptoms, and findings..."
                                            className="resize-none min-h-[100px]"
                                            value={field.value || ""}
                                            onChange={field.onChange}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading || loadingPatients}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Referral
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
