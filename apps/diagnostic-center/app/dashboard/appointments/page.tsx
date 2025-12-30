"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Calendar, Search, CheckCircle, XCircle, Clock, UserCheck, Ban, RotateCcw, Plus } from "lucide-react"
import { CancelAppointmentDialog } from "@/components/appointments/cancel-appointment-dialog"
import { RescheduleAppointmentDialog } from "@/components/appointments/reschedule-appointment-dialog"
import { AppointmentModal } from "@/components/front-desk/appointment-modal"
import { format } from "date-fns"
import { toast } from "sonner"

interface Appointment {
    id: string
    appointmentNumber: string
    appointmentDate: Date
    appointmentTime: string
    status: string
    serviceType: string
    patient: {
        firstName: string
        lastName: string
        phone: string
    }
}

const STATUS_CONFIG = {
    scheduled: { label: 'Scheduled', variant: 'secondary' as const, icon: Clock, color: 'bg-blue-100 text-blue-800' },
    confirmed: { label: 'Confirmed', variant: 'default' as const, icon: CheckCircle, color: 'bg-green-100 text-green-800' },
    in_progress: { label: 'In Progress', variant: 'default' as const, icon: UserCheck, color: 'bg-purple-100 text-purple-800' },
    completed: { label: 'Completed', variant: 'outline' as const, icon: CheckCircle, color: 'bg-gray-100 text-gray-800' },
    cancelled: { label: 'Cancelled', variant: 'destructive' as const, icon: XCircle, color: 'bg-red-100 text-red-800' },
    no_show: { label: 'No Show', variant: 'destructive' as const, icon: Ban, color: 'bg-orange-100 text-orange-800' }
}

export default function AppointmentsPage() {
    const [appointments, setAppointments] = useState<Appointment[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
    const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false)
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)

    useEffect(() => {
        fetchAppointments()
    }, [statusFilter])

    const fetchAppointments = async () => {
        setLoading(true)
        try {
            let url = '/api/appointments?'
            if (statusFilter !== 'all') url += `status=${statusFilter}`

            const res = await fetch(url)
            if (res.ok) {
                const data = await res.json()
                setAppointments(data.map((a: any) => ({ ...a, appointmentDate: new Date(a.appointmentDate) })))
            }
        } catch (error) {
            console.error('Error fetching appointments:', error)
            toast.error('Failed to load appointments')
        } finally {
            setLoading(false)
        }
    }

    const handleConfirm = async (appointmentId: string) => {
        try {
            const res = await fetch(`/api/appointments/${appointmentId}/confirm`, { method: 'POST' })
            if (res.ok) {
                toast.success('Appointment confirmed')
                fetchAppointments()
            } else {
                toast.error('Failed to confirm appointment')
            }
        } catch (error) {
            toast.error('Failed to confirm appointment')
        }
    }

    const handleCheckIn = async (appointmentId: string) => {
        try {
            const res = await fetch(`/api/appointments/${appointmentId}/check-in`, { method: 'POST' })
            if (res.ok) {
                toast.success('Patient checked in')
                fetchAppointments()
            } else {
                toast.error('Failed to check in patient')
            }
        } catch (error) {
            toast.error('Failed to check in patient')
        }
    }

    const openCancelDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment)
        setCancelDialogOpen(true)
    }

    const openRescheduleDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment)
        setRescheduleDialogOpen(true)
    }

    // Socket.IO real-time updates
    useEffect(() => {
        const handleUpdate = () => fetchAppointments()

        if (typeof window !== 'undefined') {
            const socket = (window as any).socket
            if (socket) {
                socket.on('appointment:confirmed', handleUpdate)
                socket.on('appointment:rescheduled', handleUpdate)
                socket.on('appointment:cancelled', handleUpdate)
                socket.on('appointment:checked-in', handleUpdate)
                socket.on('appointment:created', handleUpdate)

                return () => {
                    socket.off('appointment:confirmed', handleUpdate)
                    socket.off('appointment:rescheduled', handleUpdate)
                    socket.off('appointment:cancelled', handleUpdate)
                    socket.off('appointment:checked-in', handleUpdate)
                    socket.off('appointment:created', handleUpdate)
                }
            }
        }
    }, [])

    const filteredAppointments = appointments.filter(apt =>
        apt.patient.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        apt.patient.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        apt.appointmentNumber.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Appointments</h1>
                    <p className="text-muted-foreground">Manage patient appointments</p>
                </div>
                <AppointmentModal>
                    <Button className="bg-primary hover:bg-primary/90">
                        <Plus className="mr-2 h-4 w-4" />
                        Book Appointment
                    </Button>
                </AppointmentModal>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by patient name or appointment number..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <select
                            className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="all">All Status</option>
                            <option value="scheduled">Scheduled</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                </CardContent>
            </Card>

            {/* Appointments List */}
            <div className="grid gap-4">
                {loading ? (
                    Array(3).fill(0).map((_, i) => (
                        <Card key={i}>
                            <CardContent className="p-6">
                                <div className="space-y-3">
                                    <div className="h-6 bg-muted rounded animate-pulse w-1/3" />
                                    <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : filteredAppointments.length === 0 ? (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">No appointments found</p>
                        </CardContent>
                    </Card>
                ) : (
                    filteredAppointments.map(appointment => {
                        const statusConfig = STATUS_CONFIG[appointment.status as keyof typeof STATUS_CONFIG]
                        const StatusIcon = statusConfig?.icon || Clock

                        return (
                            <Card key={appointment.id}>
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-3 flex-1">
                                            <div className="flex items-center gap-3 flex-wrap">
                                                <h3 className="font-semibold text-lg">
                                                    {appointment.patient.firstName} {appointment.patient.lastName}
                                                </h3>
                                                <Badge className={statusConfig?.color}>
                                                    <StatusIcon className="h-3 w-3 mr-1" />
                                                    {statusConfig?.label || appointment.status}
                                                </Badge>
                                                <Badge variant="outline" className="text-xs">
                                                    {appointment.serviceType.replace('_', ' ')}
                                                </Badge>
                                            </div>

                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                <div>
                                                    <p className="text-muted-foreground">Appointment #</p>
                                                    <p className="font-medium">{appointment.appointmentNumber}</p>
                                                </div>
                                                <div>
                                                    <p className="text-muted-foreground">Date</p>
                                                    <p className="font-medium">{format(appointment.appointmentDate, 'MMM d, yyyy')}</p>
                                                </div>
                                                <div>
                                                    <p className="text-muted-foreground">Time</p>
                                                    <p className="font-medium">{appointment.appointmentTime}</p>
                                                </div>
                                                <div>
                                                    <p className="text-muted-foreground">Phone</p>
                                                    <p className="font-medium">{appointment.patient.phone}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 ml-4 flex-wrap">
                                            {appointment.status === 'scheduled' && (
                                                <>
                                                    <Button size="sm" variant="outline" onClick={() => handleConfirm(appointment.id)}>
                                                        <CheckCircle className="h-4 w-4 mr-1" />
                                                        Confirm
                                                    </Button>
                                                    <Button size="sm" variant="outline" onClick={() => openRescheduleDialog(appointment)}>
                                                        <RotateCcw className="h-4 w-4 mr-1" />
                                                        Reschedule
                                                    </Button>
                                                    <Button size="sm" variant="outline" onClick={() => openCancelDialog(appointment)}>
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Cancel
                                                    </Button>
                                                </>
                                            )}

                                            {appointment.status === 'confirmed' && (
                                                <>
                                                    <Button size="sm" onClick={() => handleCheckIn(appointment.id)}>
                                                        <UserCheck className="h-4 w-4 mr-1" />
                                                        Check In
                                                    </Button>
                                                    <Button size="sm" variant="outline" onClick={() => openRescheduleDialog(appointment)}>
                                                        <RotateCcw className="h-4 w-4 mr-1" />
                                                        Reschedule
                                                    </Button>
                                                    <Button size="sm" variant="outline" onClick={() => openCancelDialog(appointment)}>
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Cancel
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })
                )}
            </div>

            {/* Dialogs */}
            {selectedAppointment && (
                <>
                    <CancelAppointmentDialog
                        open={cancelDialogOpen}
                        onOpenChange={setCancelDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={fetchAppointments}
                    />

                    <RescheduleAppointmentDialog
                        open={rescheduleDialogOpen}
                        onOpenChange={setRescheduleDialogOpen}
                        appointment={selectedAppointment}
                        onSuccess={fetchAppointments}
                    />
                </>
            )}
        </div>
    )
}
