"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import * as z from "zod"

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
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Textarea } from "@healthai/ui"

import { createAppointmentSchema, type CreateAppointmentInput } from "@/lib/validations/appointment"
import { useAppointments, createAppointment } from "@/lib/hooks/use-appointments"
import { usePatients } from "@/lib/hooks/use-patients"
import { useDoctors } from "@/lib/hooks/use-doctors"

interface NewAppointmentDialogProps {
    open?: boolean
    onOpenChange?: (open: boolean) => void
    defaultDate?: Date
    onAppointmentCreated?: () => void
}

export function NewAppointmentDialog({ open: controlledOpen, onOpenChange, defaultDate, onAppointmentCreated }: NewAppointmentDialogProps = {}) {
    const [internalOpen, setInternalOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const { patients } = usePatients()
    const { doctors } = useDoctors()
    const { mutate } = useAppointments()

    // Use controlled or internal state
    const open = controlledOpen !== undefined ? controlledOpen : internalOpen
    const setOpen = onOpenChange || setInternalOpen

    // Format default date for datetime-local input
    const formatDateForInput = (date: Date) => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        return `${year}-${month}-${day}T${hours}:${minutes}`
    }

    const form = useForm<CreateAppointmentInput>({
        // @ts-ignore
        resolver: zodResolver(createAppointmentSchema),
        defaultValues: {
            patientId: "",
            doctorId: "",
            type: "consultation",
            appointmentDate: defaultDate ? formatDateForInput(defaultDate) : formatDateForInput(new Date()),
            duration: 30,
            reasonForVisit: "",
            notes: "",
            labTestId: undefined,
            labPackageId: undefined,
        },
    })

    // Update form when defaultDate changes
    useEffect(() => {
        if (defaultDate) {
            form.setValue("appointmentDate", formatDateForInput(defaultDate))
        }
    }, [defaultDate, form])

    const onSubmit = async (data: CreateAppointmentInput) => {
        setIsLoading(true)
        try {
            // Ensure date is Date object
            const formattedData = {
                ...data,
                appointmentDate: new Date(data.appointmentDate),
            }

            await createAppointment(formattedData)
            await mutate() // Refresh the list
            onAppointmentCreated?.()
            toast.success("Appointment scheduled successfully")
            setOpen(false)
            form.reset()
        } catch (error) {
            toast.error("Failed to schedule appointment")
            console.error(error)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!controlledOpen && (
                <DialogTrigger asChild>
                    <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                        <Plus className="mr-2 h-4 w-4" />
                        New Appointment
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Schedule Appointment</DialogTitle>
                    <DialogDescription>
                        Create a new appointment for a patient.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="patient">Patient</Label>
                            <Select
                                onValueChange={(value: string) => form.setValue("patientId", value)}
                                defaultValue={form.getValues("patientId")}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select patient" />
                                </SelectTrigger>
                                <SelectContent>
                                    {patients?.map((patient) => (
                                        <SelectItem key={patient.id} value={patient.id}>
                                            {patient.firstName} {patient.lastName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {form.formState.errors.patientId && (
                                <p className="text-sm text-destructive">{form.formState.errors.patientId.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="doctor">Doctor</Label>
                            <Select
                                onValueChange={(value: string) => form.setValue("doctorId", value)}
                                defaultValue={form.getValues("doctorId")}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select doctor" />
                                </SelectTrigger>
                                <SelectContent>
                                    {doctors?.map((doctor) => (
                                        <SelectItem key={doctor.id} value={doctor.id}>
                                            Dr. {doctor.firstName} {doctor.lastName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {form.formState.errors.doctorId && (
                                <p className="text-sm text-destructive">{form.formState.errors.doctorId.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="date">Date & Time</Label>
                            <Input
                                id="date"
                                type="datetime-local"
                                {...form.register("appointmentDate")}
                            />
                            {form.formState.errors.appointmentDate && (
                                <p className="text-sm text-destructive">{form.formState.errors.appointmentDate.message as string}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="duration">Duration (min)</Label>
                            <Select
                                onValueChange={(value) => form.setValue("duration", parseInt(value))}
                                defaultValue={form.getValues("duration")?.toString()}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select duration" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="15">15 minutes</SelectItem>
                                    <SelectItem value="30">30 minutes</SelectItem>
                                    <SelectItem value="45">45 minutes</SelectItem>
                                    <SelectItem value="60">1 hour</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="type">Type</Label>
                        <Select
                            onValueChange={(value) => form.setValue("type", value as any)}
                            defaultValue={form.getValues("type")}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="consultation">Consultation</SelectItem>
                                <SelectItem value="telehealth">Telehealth</SelectItem>
                                <SelectItem value="follow-up">Follow-up</SelectItem>
                                <SelectItem value="procedure">Procedure</SelectItem>
                                <SelectItem value="surgery">Surgery</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason</Label>
                        <Input
                            id="reason"
                            placeholder="e.g. Annual checkup, Fever, etc."
                            {...form.register("reasonForVisit")}
                        />
                        {form.formState.errors.reasonForVisit && (
                            <p className="text-sm text-destructive">{form.formState.errors.reasonForVisit.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                            id="notes"
                            placeholder="Additional notes..."
                            {...form.register("notes")}
                        />
                    </div>

                    <DialogFooter>
                        <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Scheduling...
                                </>
                            ) : (
                                "Schedule Appointment"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

