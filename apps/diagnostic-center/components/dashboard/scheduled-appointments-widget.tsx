"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { Calendar, Clock, User, DollarSign, CheckCircle, CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Calendar as CalendarComponent } from "@healthai/ui"
import { cn } from "@/lib/utils"
import { CheckInDialog } from "./check-in-dialog"
import { PaymentDialog } from "./payment-dialog"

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
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
    const [selectedAppointment, setSelectedAppointment] = useState<ScheduledAppointment | null>(null)
    const [selectedDate, setSelectedDate] = useState<Date>(new Date())

    useEffect(() => {
        fetchScheduledAppointments()
    }, [selectedDate])

    const fetchScheduledAppointments = async () => {
        setLoading(true)
        try {
            const dateParam = format(selectedDate, 'yyyy-MM-dd')
            // Fetch both scheduled and confirmed appointments
            const res = await fetch(`/api/appointments?date=${dateParam}&limit=10`)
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

    const handlePayment = (appointment: ScheduledAppointment) => {
        setSelectedAppointment(appointment)
        setPaymentDialogOpen(true)
    }

    const handleCheckInSuccess = () => {
        setCheckInDialogOpen(false)
        fetchScheduledAppointments()
        toast.success('Patient checked in successfully')
    }

    const handlePaymentSuccess = () => {
        setPaymentDialogOpen(false)
        fetchScheduledAppointments()
        toast.success('Payment collected successfully')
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
                                <div key={i} className="h-20 bg-muted rounded animate-pulse" />
                            ))}
                        </div>
                    ) : appointments.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No scheduled appointments for today
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {appointments.map((appointment) => (
                                <div
                                    key={appointment.id}
                                    className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-semibold">
                                                    {appointment.patient.firstName} {appointment.patient.lastName}
                                                </h4>
                                                <Badge variant="outline" className="text-xs">
                                                    {appointment.patient.mrn}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {appointment.appointmentTime}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <User className="h-3 w-3" />
                                                    {appointment.patient.phone}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm font-semibold">
                                                ₹{appointment.totalAmount?.toLocaleString() || '0'}
                                            </div>
                                            <Badge variant="secondary" className="mt-1">
                                                {appointment.status}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-3 border-t">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleCheckIn(appointment)}
                                            className="flex-1"
                                        >
                                            <CheckCircle className="mr-2 h-4 w-4" />
                                            Check In
                                        </Button>
                                        <Button
                                            size="sm"
                                            onClick={() => handlePayment(appointment)}
                                            className="flex-1"
                                        >
                                            <DollarSign className="mr-2 h-4 w-4" />
                                            Collect Payment
                                        </Button>
                                    </div>
                                </div>
                            ))}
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
                        onSuccess={handleCheckInSuccess}
                    />
                    <PaymentDialog
                        open={paymentDialogOpen}
                        onOpenChange={setPaymentDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={handlePaymentSuccess}
                    />
                </>
            )}
        </>
    )
}
