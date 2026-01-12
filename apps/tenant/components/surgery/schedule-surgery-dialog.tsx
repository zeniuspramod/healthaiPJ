"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { Calendar as CalendarIcon, Loader2 } from "lucide-react"
import { toast } from "sonner"
import useSWR from "swr"

import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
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
import { Calendar } from "@healthai/ui"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@healthai/ui"
import { cn } from "@/lib/utils"
import { createSurgerySchema } from "@/lib/validations/surgery"
import { usePatients } from "@/lib/hooks/use-patients"
import { useOperationTheaters } from "@/lib/hooks/use-operation-theaters"
import { createSurgery, updateSurgery } from "@/lib/hooks/use-surgeries"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface ScheduleSurgeryDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess?: () => void
    initialData?: any
    surgeryId?: string
}

export function ScheduleSurgeryDialog({
    open,
    onOpenChange,
    onSuccess,
    initialData,
    surgeryId,
}: ScheduleSurgeryDialogProps) {
    const [isLoading, setIsLoading] = useState(false)

    // Fetch real data
    const { patients } = usePatients({ limit: 100 })

    // Fetch doctors directly from users API
    const { data: doctorsData } = useSWR('/api/users?role=doctor&limit=100', fetcher)
    const doctors = doctorsData?.data || []

    const { theaters } = useOperationTheaters()

    const form = useForm({
        resolver: zodResolver(createSurgerySchema),
        defaultValues: {
            surgeryType: initialData?.surgeryType || "elective",
            priority: initialData?.priority || "routine",
            estimatedDuration: initialData?.estimatedDuration || 60,
            patientId: initialData?.patientId || "",
            surgeonId: initialData?.surgeonId || "",
            procedure: initialData?.procedure || "",
            scheduledDate: initialData?.scheduledDate ? new Date(initialData.scheduledDate) : undefined,
            operationTheaterId: initialData?.operationTheaterId || "",
            preOpNotes: initialData?.preOpNotes || "",
        },
    })

    // Reset form when initialData changes
    useEffect(() => {
        if (open && initialData) {
            form.reset({
                surgeryType: initialData.surgeryType,
                priority: initialData.priority,
                estimatedDuration: initialData.estimatedDuration,
                patientId: initialData.patientId,
                surgeonId: initialData.surgeonId,
                procedure: initialData.procedure,
                scheduledDate: new Date(initialData.scheduledDate),
                operationTheaterId: initialData.operationTheaterId,
                preOpNotes: initialData.preOpNotes || "",
            })
        } else if (open && !initialData) {
            form.reset({
                surgeryType: "elective",
                priority: "routine",
                estimatedDuration: 60,
            })
        }
    }, [open, initialData, form])

    async function onSubmit(values: z.infer<typeof createSurgerySchema>) {
        setIsLoading(true)
        try {
            if (surgeryId) {
                await updateSurgery(surgeryId, values)
                toast.success("Surgery updated successfully")
            } else {
                await createSurgery(values)
                toast.success("Surgery scheduled successfully")
            }
            onSuccess?.()
            onOpenChange(false)
            if (!surgeryId) form.reset()
        } catch (error) {
            console.error(error)
            toast.error(error instanceof Error ? error.message : "Failed to save surgery")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>{surgeryId ? "Edit Surgery" : "Schedule Surgery"}</DialogTitle>
                    <DialogDescription>
                        {surgeryId ? "Update surgery details." : "Create a new surgery schedule."} Click save when you're done.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="patientId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Patient</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select patient" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {patients?.map((patient) => (
                                                    <SelectItem key={patient.id} value={patient.id}>
                                                        {patient.firstName} {patient.lastName} (MRN: {patient.mrn})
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
                                name="surgeonId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Surgeon</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select surgeon" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {doctors?.map((doctor: any) => (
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
                        </div>

                        <FormField
                            control={form.control}
                            name="procedure"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Procedure Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. Appendectomy" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="scheduledDate"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Date</FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                        variant={"outline"}
                                                        className={cn(
                                                            "w-full pl-3 text-left font-normal",
                                                            !field.value && "text-muted-foreground"
                                                        )}
                                                    >
                                                        {field.value ? (
                                                            format(field.value, "PPP")
                                                        ) : (
                                                            <span>Pick a date</span>
                                                        )}
                                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value ? (field.value instanceof Date ? field.value : new Date(field.value)) : undefined}
                                                    onSelect={field.onChange}
                                                    disabled={(date) =>
                                                        date < new Date(new Date().setHours(0, 0, 0, 0))
                                                    }
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="operationTheaterId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Operation Theater</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select OT" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {theaters?.map((ot: any) => (
                                                    <SelectItem key={ot.id} value={ot.id}>
                                                        {ot.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="surgeryType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Type</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="elective">Elective</SelectItem>
                                                <SelectItem value="emergency">Emergency</SelectItem>
                                                <SelectItem value="urgent">Urgent</SelectItem>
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
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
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
                            <FormField
                                control={form.control}
                                name="estimatedDuration"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Duration (min)</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                {...field}
                                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="preOpNotes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Pre-op Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Any special instructions or notes..."
                                            className="resize-none"
                                            {...field}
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
                                onClick={() => onOpenChange(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Schedule Surgery
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
