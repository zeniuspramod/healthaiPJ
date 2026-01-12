"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Calendar, Clock, User, FileText, CheckCircle2, XCircle, AlertCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@healthai/ui"

import { useAppointment, updateAppointment } from "@/lib/hooks/use-appointments"
import { cn } from "@/lib/utils"

interface AppointmentDetailsDialogProps {
    appointmentId: string | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onAppointmentUpdated?: () => void
}

export function AppointmentDetailsDialog({
    appointmentId,
    open,
    onOpenChange,
    onAppointmentUpdated,
}: AppointmentDetailsDialogProps) {
    const { appointment, isLoading, isError, mutate } = useAppointment(appointmentId)
    const [isUpdating, setIsUpdating] = useState(false)

    const handleStatusChange = async (newStatus: string) => {
        if (!appointmentId) return

        setIsUpdating(true)
        try {
            await updateAppointment(appointmentId, { status: newStatus })
            await mutate() // Refresh local data
            onAppointmentUpdated?.() // Notify parent
            toast.success(`Appointment marked as ${newStatus}`)
        } catch (error) {
            toast.error("Failed to update appointment status")
            console.error(error)
        } finally {
            setIsUpdating(false)
        }
    }

    if (!open) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Appointment Details</DialogTitle>
                    <DialogDescription>
                        View and manage appointment information.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex h-40 items-center justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    </div>
                ) : isError || !appointment ? (
                    <div className="flex h-40 flex-col items-center justify-center text-destructive">
                        <AlertCircle className="mb-2 h-8 w-8" />
                        <p>Failed to load appointment details</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Header Status & Type */}
                        <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                                <Badge
                                    variant={
                                        appointment.status === "scheduled"
                                            ? "default"
                                            : appointment.status === "completed"
                                                ? "secondary" // "success" if available
                                                : appointment.status === "cancelled"
                                                    ? "destructive"
                                                    : "outline"
                                    }
                                    className="capitalize"
                                >
                                    {appointment.status}
                                </Badge>
                                <Badge variant="outline" className="capitalize">
                                    {appointment.type}
                                </Badge>
                            </div>
                            <span className="text-sm text-muted-foreground">
                                ID: {appointment.id.slice(0, 8)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            {/* Patient Info */}
                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-muted-foreground">Patient</h4>
                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-primary" />
                                    <span className="font-medium">
                                        {appointment.patient.firstName} {appointment.patient.lastName}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground pl-6">
                                    {appointment.patient.email}
                                </p>
                                <p className="text-xs text-muted-foreground pl-6">
                                    {appointment.patient.phone}
                                </p>
                            </div>

                            {/* Doctor Info */}
                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-muted-foreground">Doctor</h4>
                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-primary" />
                                    <span className="font-medium">
                                        Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground pl-6">
                                    {appointment.doctor.email}
                                </p>
                            </div>

                            {/* Date & Time */}
                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-muted-foreground">Date & Time</h4>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-primary" />
                                    <span>{format(new Date(appointment.scheduledDate), "MMMM d, yyyy")}</span>
                                </div>
                                <div className="flex items-center gap-2 pl-6">
                                    <Clock className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">
                                        {format(new Date(appointment.scheduledDate), "h:mm a")} ({appointment.duration} min)
                                    </span>
                                </div>
                            </div>

                            {/* Reason */}
                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-muted-foreground">Reason</h4>
                                <div className="flex items-start gap-2">
                                    <FileText className="mt-0.5 h-4 w-4 text-primary" />
                                    <span>{appointment.reason}</span>
                                </div>
                            </div>
                        </div>

                        {appointment.notes && (
                            <div className="space-y-1 rounded-md bg-muted p-3">
                                <h4 className="text-sm font-medium">Notes</h4>
                                <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                            </div>
                        )}

                        <Separator />

                        <DialogFooter className="gap-2 sm:justify-between">
                            <div className="flex gap-2">
                                {appointment.status === "scheduled" && (
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="border-green-600 text-green-600 hover:bg-green-50"
                                            onClick={() => handleStatusChange("completed")}
                                            disabled={isUpdating}
                                        >
                                            <CheckCircle2 className="mr-2 h-4 w-4" />
                                            Mark Complete
                                        </Button>

                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="border-destructive text-destructive hover:bg-destructive/10"
                                                    disabled={isUpdating}
                                                >
                                                    <XCircle className="mr-2 h-4 w-4" />
                                                    Cancel
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Cancel Appointment?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will cancel the appointment for {appointment.patient.firstName} {appointment.patient.lastName}. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Keep Appointment</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                        onClick={() => handleStatusChange("cancelled")}
                                                    >
                                                        Yes, Cancel
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </>
                                )}
                            </div>

                            <Button variant="secondary" onClick={() => onOpenChange(false)}>
                                Close
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
