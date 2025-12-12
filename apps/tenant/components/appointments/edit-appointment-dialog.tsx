"use client"

import { useState, useEffect } from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, Clock, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

import { updateAppointment, type AppointmentWithRelations } from "@/lib/hooks/use-appointments"
import { cn } from "@/lib/utils"

interface EditAppointmentDialogProps {
    appointment: AppointmentWithRelations | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onAppointmentUpdated?: () => void
}

export function EditAppointmentDialog({
    appointment,
    open,
    onOpenChange,
    onAppointmentUpdated,
}: EditAppointmentDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [date, setDate] = useState<Date>()
    const [time, setTime] = useState("")
    const [duration, setDuration] = useState("30")
    const [type, setType] = useState("")
    const [reasonForVisit, setReasonForVisit] = useState("")
    const [notes, setNotes] = useState("")
    const [roomNumber, setRoomNumber] = useState("")

    // Initialize form when appointment changes
    useEffect(() => {
        if (appointment) {
            const appointmentDate = new Date(appointment.appointmentDate)
            setDate(appointmentDate)
            setTime(format(appointmentDate, "HH:mm"))
            setDuration(appointment.duration.toString())
            setType(appointment.type)
            setReasonForVisit(appointment.reasonForVisit)
            setNotes(appointment.notes || "")
            setRoomNumber((appointment as any).roomNumber || "")
        }
    }, [appointment])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!appointment || !date) return

        setIsSubmitting(true)
        try {
            // Combine date and time
            const [hours, minutes] = time.split(":")
            const appointmentDate = new Date(date)
            appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0)

            await updateAppointment(appointment.id, {
                appointmentDate: appointmentDate.toISOString(),
                duration: parseInt(duration),
                type,
                reasonForVisit,
                notes: notes || undefined,
                roomNumber: roomNumber || undefined,
            })

            toast.success("Appointment updated successfully")
            onAppointmentUpdated?.()
            onOpenChange(false)
        } catch (error: any) {
            console.error("Failed to update appointment:", error)

            // Handle conflict errors
            if (error.message?.includes("conflict") || error.message?.includes("not available")) {
                toast.error("Doctor is not available at this time. Please choose a different time slot.")
            } else {
                toast.error("Failed to update appointment. Please try again.")
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!appointment) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Appointment</DialogTitle>
                    <DialogDescription>
                        Update appointment details for {appointment.patient.firstName} {appointment.patient.lastName}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Patient & Doctor Info (Read-only) */}
                    <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                        <div>
                            <Label className="text-xs text-muted-foreground">Patient</Label>
                            <p className="font-medium">
                                {appointment.patient.firstName} {appointment.patient.lastName}
                            </p>
                        </div>
                        <div>
                            <Label className="text-xs text-muted-foreground">Doctor</Label>
                            <p className="font-medium">
                                Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                            </p>
                        </div>
                    </div>

                    {/* Date */}
                    <div className="space-y-2">
                        <Label htmlFor="date">Appointment Date *</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !date && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={date}
                                    onSelect={setDate}
                                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    {/* Time & Duration */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="time">Time *</Label>
                            <div className="relative">
                                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="time"
                                    type="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                    className="pl-10"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="duration">Duration (minutes) *</Label>
                            <Select value={duration} onValueChange={setDuration}>
                                <SelectTrigger id="duration">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="15">15 minutes</SelectItem>
                                    <SelectItem value="30">30 minutes</SelectItem>
                                    <SelectItem value="45">45 minutes</SelectItem>
                                    <SelectItem value="60">1 hour</SelectItem>
                                    <SelectItem value="90">1.5 hours</SelectItem>
                                    <SelectItem value="120">2 hours</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Type */}
                    <div className="space-y-2">
                        <Label htmlFor="type">Appointment Type *</Label>
                        <Select value={type} onValueChange={setType}>
                            <SelectTrigger id="type">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="consultation">Consultation</SelectItem>
                                <SelectItem value="follow-up">Follow-up</SelectItem>
                                <SelectItem value="procedure">Procedure</SelectItem>
                                <SelectItem value="telehealth">Telehealth</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Reason for Visit */}
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason for Visit *</Label>
                        <Input
                            id="reason"
                            value={reasonForVisit}
                            onChange={(e) => setReasonForVisit(e.target.value)}
                            placeholder="e.g., Annual checkup, Follow-up consultation"
                            required
                        />
                    </div>

                    {/* Room Number */}
                    {type !== "telehealth" && (
                        <div className="space-y-2">
                            <Label htmlFor="room">Room Number</Label>
                            <Input
                                id="room"
                                value={roomNumber}
                                onChange={(e) => setRoomNumber(e.target.value)}
                                placeholder="e.g., 101, A-205"
                            />
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Additional Notes</Label>
                        <Textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Any additional information..."
                            rows={3}
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
