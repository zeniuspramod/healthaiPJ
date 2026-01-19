"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Calendar, CalendarIcon, CheckCircle, RotateCcw, XCircle, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Calendar as CalendarComponent } from "@healthai/ui"
import { cn } from "@/lib/utils"
import { CheckInDialog } from "./check-in-dialog"
import { RescheduleAppointmentDialog } from "../appointments/reschedule-appointment-dialog"
import { CancelAppointmentDialog } from "../appointments/cancel-appointment-dialog"

interface ScheduledAppointment {
    id: string
    appointmentNumber: string
    appointmentDate: Date
    appointmentTime: string
    patient: {
        id: string
        firstName: string
        lastName: string
        phone: string
        mrn: string
    }
    totalAmount?: number
    status: string
    createdAt: Date
}

export function ScheduledAppointmentsWidget() {
    const [appointments, setAppointments] = useState<ScheduledAppointment[]>([])
    const [loading, setLoading] = useState(true)
    const [checkInDialogOpen, setCheckInDialogOpen] = useState(false)
    const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false)
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
    const [selectedAppointment, setSelectedAppointment] = useState<ScheduledAppointment | null>(null)
    const [selectedDate, setSelectedDate] = useState<Date>(new Date())

    useEffect(() => {
        fetchScheduledAppointments()
    }, [selectedDate])

    const fetchScheduledAppointments = async () => {
        setLoading(true)
        try {
            const dateParam = format(selectedDate, 'yyyy-MM-dd')
            const res = await fetch(`/api/appointments?date=${dateParam}&limit=20`)
            if (res.ok) {
                const data = await res.json()
                setAppointments(data)
            }
        } catch (error) {
            console.error('Error fetching scheduled appointments:', error)
            toast.error('Failed to load scheduled appointments')
        } finally {
            setLoading(false)
        }
    }

    const handleCheckIn = (appointment: ScheduledAppointment) => {
        setSelectedAppointment(appointment)
        setCheckInDialogOpen(true)
    }

    const handleReschedule = (appointment: ScheduledAppointment) => {
        setSelectedAppointment(appointment)
        setRescheduleDialogOpen(true)
    }

    const handleCancel = (appointment: ScheduledAppointment) => {
        setSelectedAppointment(appointment)
        setCancelDialogOpen(true)
    }

    const handleSuccess = () => {
        setCheckInDialogOpen(false)
        setRescheduleDialogOpen(false)
        setCancelDialogOpen(false)
        fetchScheduledAppointments()
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Calendar className="h-5 w-5" />
                            Scheduled Appointments
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className={cn(
                                            "justify-start text-left font-normal",
                                            !selectedDate && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <CalendarComponent
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={(date) => date && setSelectedDate(date)}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            <Badge variant="secondary">{appointments.length}</Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                            ))}
                        </div>
                    ) : appointments.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No scheduled appointments for {format(selectedDate, "PPP")}
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[100px]">Time</TableHead>
                                        <TableHead>Patient Name</TableHead>
                                        <TableHead>MRN</TableHead>
                                        <TableHead>Phone</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead className="w-[140px] text-center">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {appointments.map((appointment) => (
                                        <TableRow key={appointment.id}>
                                            <TableCell className="font-medium">
                                                {appointment.appointmentTime}
                                            </TableCell>
                                            <TableCell>
                                                {appointment.patient.firstName} {appointment.patient.lastName}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-xs">
                                                    {appointment.patient.mrn}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {appointment.patient.phone}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold">
                                                ₹{appointment.totalAmount?.toLocaleString() || '0'}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-center gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleCheckIn(appointment)}
                                                        className="h-8 w-8 p-0"
                                                        title="Check In"
                                                    >
                                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleReschedule(appointment)}
                                                        className="h-8 w-8 p-0"
                                                        title="Reschedule"
                                                    >
                                                        <RotateCcw className="h-4 w-4 text-blue-600" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleCancel(appointment)}
                                                        className="h-8 w-8 p-0"
                                                        title="Cancel"
                                                    >
                                                        <XCircle className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {selectedAppointment && (
                <>
                    <CheckInDialog
                        open={checkInDialogOpen}
                        onOpenChange={setCheckInDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={handleSuccess}
                    />
                    <RescheduleAppointmentDialog
                        open={rescheduleDialogOpen}
                        onOpenChange={setRescheduleDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={handleSuccess}
                    />
                    <CancelAppointmentDialog
                        open={cancelDialogOpen}
                        onOpenChange={setCancelDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={handleSuccess}
                    />
                </>
            )}
        </>
    )
}
