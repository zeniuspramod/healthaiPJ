"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Button, Label } from "@healthai/ui"
import { Calendar as CalendarComponent } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Calendar, RotateCcw, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface RescheduleAppointmentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    appointment: any
    onSuccess: () => void
}

export function RescheduleAppointmentDialog({ open, onOpenChange, appointment, onSuccess }: RescheduleAppointmentDialogProps) {
    const [loading, setLoading] = useState(false)
    const [date, setDate] = useState<Date>(new Date())
    const [availableSlots, setAvailableSlots] = useState<any[]>([])
    const [selectedSlot, setSelectedSlot] = useState<any>(null)
    const [loadingSlots, setLoadingSlots] = useState(false)

    useEffect(() => {
        if (date) {
            fetchAvailableSlots()
        }
    }, [date])

    const fetchAvailableSlots = async () => {
        setLoadingSlots(true)
        try {
            const res = await fetch(`/api/schedules/available?date=${date.toISOString()}&serviceType=${appointment.serviceType}`)
            if (res.ok) {
                const data = await res.json()
                setAvailableSlots(data)
            }
        } catch (error) {
            console.error('Error fetching slots:', error)
        } finally {
            setLoadingSlots(false)
        }
    }

    const handleReschedule = async () => {
        if (!selectedSlot) {
            toast.error('Please select a time slot')
            return
        }

        setLoading(true)
        try {
            const res = await fetch(`/api/appointments/${appointment.id}/reschedule`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    newSlotId: selectedSlot.id,
                    newDate: date.toISOString(),
                    newTime: selectedSlot.startTime
                })
            })

            if (res.ok) {
                toast.success('Appointment rescheduled')
                onSuccess()
                onOpenChange(false)
                setSelectedSlot(null)
            } else {
                const error = await res.text()
                toast.error(error)
            }
        } catch (error) {
            toast.error('Failed to reschedule appointment')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <RotateCcw className="h-5 w-5" />
                        Reschedule Appointment
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="p-3 bg-muted rounded-lg text-sm">
                        <p><strong>Patient:</strong> {appointment.patient.firstName} {appointment.patient.lastName}</p>
                        <p><strong>Current:</strong> {format(new Date(appointment.appointmentDate), 'MMM d, yyyy')} at {appointment.appointmentTime}</p>
                    </div>

                    <div className="space-y-2">
                        <Label>New Date</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !date && "text-muted-foreground"
                                    )}
                                >
                                    <Calendar className="mr-2 h-4 w-4" />
                                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <CalendarComponent
                                    mode="single"
                                    selected={date}
                                    onSelect={(d) => d && setDate(d)}
                                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="space-y-2">
                        <Label>Available Time Slots</Label>
                        {loadingSlots ? (
                            <div className="grid grid-cols-4 gap-2">
                                {Array(8).fill(0).map((_, i) => (
                                    <div key={i} className="h-10 bg-muted rounded animate-pulse" />
                                ))}
                            </div>
                        ) : availableSlots.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">No available slots for this date</p>
                        ) : (
                            <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                                {availableSlots.map(slot => (
                                    <Button
                                        key={slot.id}
                                        variant={selectedSlot?.id === slot.id ? "default" : "outline"}
                                        size="sm"
                                        onClick={() => setSelectedSlot(slot)}
                                        disabled={!slot.available}
                                        className="text-xs"
                                    >
                                        {slot.startTime}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleReschedule} disabled={loading || !selectedSlot}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Reschedule
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
