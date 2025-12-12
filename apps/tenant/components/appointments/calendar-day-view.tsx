"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { formatTime } from "@/lib/utils/date-utils"
import { NewAppointmentDialog } from "./new-appointment-dialog"
import { AppointmentQuickView } from "./appointment-quick-view"
import { useState } from "react"

interface CalendarDayViewProps {
    date: Date
    appointments: any[]
    onAppointmentClick?: (appointment: any) => void
    onAppointmentChange?: () => void
}

export function CalendarDayView({ date, appointments, onAppointmentClick, onAppointmentChange }: CalendarDayViewProps) {
    const [selectedSlot, setSelectedSlot] = useState<{ hour: number; minute: number } | null>(null)
    const [showNewAppointment, setShowNewAppointment] = useState(false)

    // Generate time slots from 7 AM to 9 PM (30-minute increments)
    const timeSlots = Array.from({ length: 28 }, (_, i) => {
        const hour = Math.floor(i / 2) + 7
        const minute = (i % 2) * 30
        return { hour, minute, label: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}` }
    })

    const handleSlotClick = (hour: number, minute: number) => {
        const slotDate = new Date(date)
        slotDate.setHours(hour, minute, 0, 0)
        setSelectedSlot({ hour, minute })
        setShowNewAppointment(true)
    }

    const getAppointmentsForSlot = (hour: number, minute: number) => {
        return appointments.filter(apt => {
            const aptDate = new Date(apt.appointmentDate)
            const aptHour = aptDate.getHours()
            const aptMinute = aptDate.getMinutes()

            // Check if appointment starts in this slot or overlaps it
            const slotStart = hour * 60 + minute
            const slotEnd = slotStart + 30
            const aptStart = aptHour * 60 + aptMinute
            const aptEnd = aptStart + (apt.duration || 30)

            return (aptStart >= slotStart && aptStart < slotEnd) ||
                (aptStart < slotStart && aptEnd > slotStart)
        })
    }

    const isCurrentTimeSlot = (hour: number, minute: number) => {
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        if (!isToday) return false

        const currentMinutes = now.getHours() * 60 + now.getMinutes()
        const slotMinutes = hour * 60 + minute
        return currentMinutes >= slotMinutes && currentMinutes < slotMinutes + 30
    }

    const getDefaultDate = () => {
        if (selectedSlot) {
            const slotDate = new Date(date)
            slotDate.setHours(selectedSlot.hour, selectedSlot.minute, 0, 0)
            return slotDate
        }
        return date
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-[#1E3A5F]">
                            {date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </CardTitle>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="border border-border rounded-lg overflow-hidden">
                        {/* Time slots */}
                        <div className="divide-y divide-border">
                            {timeSlots.map(({ hour, minute, label }) => {
                                const slotAppointments = getAppointmentsForSlot(hour, minute)
                                const isCurrent = isCurrentTimeSlot(hour, minute)

                                return (
                                    <div
                                        key={`${hour}-${minute}`}
                                        className={`flex min-h-[60px] hover:bg-muted/50 transition-colors ${isCurrent ? 'bg-[#FF6B35]/5 border-l-4 border-l-[#FF6B35]' : ''
                                            }`}
                                    >
                                        {/* Time label */}
                                        <div className="w-20 p-3 text-sm font-medium text-muted-foreground border-r border-border flex-shrink-0">
                                            {label}
                                        </div>

                                        {/* Appointment area */}
                                        <div
                                            className="flex-1 p-2 cursor-pointer relative group"
                                            onClick={() => handleSlotClick(hour, minute)}
                                        >
                                            {slotAppointments.length > 0 ? (
                                                <div className="space-y-1">
                                                    {slotAppointments.map(apt => (
                                                        <div
                                                            key={apt.id}
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                onAppointmentClick?.(apt)
                                                            }}
                                                            className="p-2 rounded-lg bg-[#FF6B35]/10 border border-[#FF6B35]/30 hover:bg-[#FF6B35]/20 transition-colors cursor-pointer"
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="font-medium text-sm text-[#1E3A5F] truncate">
                                                                        {apt.patient?.firstName} {apt.patient?.lastName}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground truncate">
                                                                        {apt.reason || 'No reason specified'}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground mt-1">
                                                                        {formatTime(apt.appointmentDate)} • {apt.duration}min
                                                                    </div>
                                                                </div>
                                                                <div className="flex-shrink-0">
                                                                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${apt.type === 'telehealth' ? 'bg-blue-100 text-blue-700' :
                                                                        apt.type === 'emergency' ? 'bg-red-100 text-red-700' :
                                                                            'bg-green-100 text-green-700'
                                                                        }`}>
                                                                        {apt.type}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center h-full opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Plus className="h-4 w-4 text-muted-foreground" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {showNewAppointment && (
                <NewAppointmentDialog
                    open={showNewAppointment}
                    onOpenChange={setShowNewAppointment}
                    defaultDate={getDefaultDate()}
                    onAppointmentCreated={onAppointmentChange}
                />
            )}
        </>
    )
}
