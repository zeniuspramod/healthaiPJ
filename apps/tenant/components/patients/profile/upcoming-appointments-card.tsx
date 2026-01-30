"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Calendar, Clock, MapPin, Video } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Appointment } from "@/lib/types"

interface UpcomingAppointmentsCardProps {
    patientId: string
}

export function UpcomingAppointmentsCard({ patientId }: UpcomingAppointmentsCardProps) {
    const [appointments, setAppointments] = useState<Appointment[]>([])
    const [loading, setLoading] = useState(true)

    const fetchAppointments = async () => {
        try {
            const response = await fetch(`/api/appointments?patientId=${patientId}&status=scheduled`)
            if (response.ok) {
                const result = await response.json()
                // Extract the appointments array from the response
                const appointmentsData = result.data || []
                // Filter for future dates and sort by date
                const upcoming = appointmentsData
                    .filter((app: Appointment) => new Date(app.appointmentDate) > new Date())
                    .sort((a: Appointment, b: Appointment) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
                    .slice(0, 3) // Show only top 3
                setAppointments(upcoming)
            }
        } catch (error) {
            console.error("Failed to fetch appointments", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAppointments()

        // Poll for updates every 30 seconds
        const interval = setInterval(fetchAppointments, 30000)

        return () => clearInterval(interval)
    }, [patientId])

    const handleRefresh = () => {
        setLoading(true)
        fetchAppointments()
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-blue-500" />
                        Upcoming Appointments
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={loading}
                        className="h-7 text-xs"
                    >
                        {loading ? "Refreshing..." : "Refresh"}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center py-4 text-muted-foreground text-sm">Loading...</div>
                ) : appointments.length > 0 ? (
                    <div className="space-y-3">
                        {appointments.map((appointment) => (
                            <div key={appointment.id} className="flex items-start gap-3 p-3 rounded-lg border bg-slate-50">
                                <div className="bg-white p-2 rounded border text-center min-w-[50px]">
                                    <div className="text-xs font-bold text-red-500 uppercase">
                                        {new Date(appointment.appointmentDate).toLocaleString('default', { month: 'short' })}
                                    </div>
                                    <div className="text-lg font-bold text-slate-700">
                                        {new Date(appointment.appointmentDate).getDate()}
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-medium text-sm">{appointment.type}</h4>
                                        <Badge variant="outline" className="text-[10px] capitalize">
                                            {appointment.status}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                        <Clock className="h-3 w-3" />
                                        {new Date(appointment.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        <span className="text-slate-300">|</span>
                                        {appointment.duration} min
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                        {appointment.type === 'telehealth' ? (
                                            <>
                                                <Video className="h-3 w-3" />
                                                Telehealth
                                            </>
                                        ) : (
                                            <>
                                                <MapPin className="h-3 w-3" />
                                                Room {appointment.roomNumber || 'TBD'}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        <Button variant="ghost" className="w-full text-xs h-8 mt-2">
                            View All Appointments
                        </Button>
                    </div>
                ) : (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                        <Calendar className="h-8 w-8 mx-auto mb-2 opacity-20" />
                        No upcoming appointments
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
