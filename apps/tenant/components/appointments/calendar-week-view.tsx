"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus } from "lucide-react"
import { formatTime } from "@/lib/utils/date-utils"
import { NewAppointmentDialog } from "./new-appointment-dialog"
import { AppointmentQuickView } from "./appointment-quick-view"
import { useState } from "react"

interface CalendarWeekViewProps {
    startDate: Date
    appointments: any[]
    onAppointmentClick?: (appointment: any) => void
    onAppointmentChange?: () => void
}

export function CalendarWeekView({ startDate, appointments, onAppointmentClick, onAppointmentChange }: CalendarWeekViewProps) {
    const [selectedSlot, setSelectedSlot] = useState<{ date: Date; hour: number; minute: number } | null>(null)
    const [showNewAppointment, setShowNewAppointment] = useState(false)

    // Generate 7 days starting from startDate (should be Sunday)
    const weekDays = Array.from({ length: 7 }, (_, i) => {
        const day = new Date(startDate)
        day.setDate(startDate.getDate() + i)
        return day
    })

    // Generate time slots from 7 AM to 9 PM (1-hour increments for week view)
    const timeSlots = Array.from({ length: 14 }, (_, i) => {
        const hour = i + 7
        return { hour, label: `${hour.toString().padStart(2, '0')}:00` }
    })

    const handleSlotClick = (date: Date, hour: number) => {
        const slotDate = new Date(date)
        slotDate.setHours(hour, 0, 0, 0)
        setSelectedSlot({ date, hour, minute: 0 })
        setShowNewAppointment(true)
    }

    const getAppointmentsForSlot = (date: Date, hour: number) => {
        return appointments.filter(apt => {
            const aptDate = new Date(apt.scheduledDate)
            const isSameDay = aptDate.toDateString() === date.toDateString()
            const aptHour = aptDate.getHours()

            // Check if appointment starts in this hour
            return isSameDay && aptHour === hour
        })
    }

    const isCurrentTimeSlot = (date: Date, hour: number) => {
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        if (!isToday) return false

        return now.getHours() === hour
    }

    const isToday = (date: Date) => {
        return date.toDateString() === new Date().toDateString()
    }

    const getDefaultDate = () => {
        if (selectedSlot) {
            const slotDate = new Date(selectedSlot.date)
            slotDate.setHours(selectedSlot.hour, selectedSlot.minute, 0, 0)
            return slotDate
        }
        return startDate
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="text-[#1E3A5F]">
                        Week of {startDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="border border-border rounded-lg overflow-x-auto">
                        <div className="min-w-[800px]">
                            {/* Day headers */}
                            <div className="grid grid-cols-8 border-b border-border bg-muted">
                                <div className="p-2 text-sm font-medium text-muted-foreground border-r border-border">
                                    Time
                                </div>
                                {weekDays.map((day, i) => (
                                    <div
                                        key={i}
                                        className={`p-2 text-center border-r last:border-r-0 border-border ${isToday(day) ? 'bg-[#FF6B35]/10' : ''
                                            }`}
                                    >
                                        <div className={`text-xs font-medium ${isToday(day) ? 'text-[#FF6B35]' : 'text-muted-foreground'}`}>
                                            {day.toLocaleDateString('en-US', { weekday: 'short' })}
                                        </div>
                                        <div className={`text-lg font-bold ${isToday(day) ? 'text-[#FF6B35]' : 'text-[#1E3A5F]'}`}>
                                            {day.getDate()}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Time slots grid */}
                            <div className="divide-y divide-border">
                                {timeSlots.map(({ hour, label }) => (
                                    <div key={hour} className="grid grid-cols-8 min-h-[80px]">
                                        {/* Time label */}
                                        <div className="p-2 text-xs font-medium text-muted-foreground border-r border-border flex items-start">
                                            {label}
                                        </div>

                                        {/* Day columns */}
                                        {weekDays.map((day, dayIndex) => {
                                            const slotAppointments = getAppointmentsForSlot(day, hour)
                                            const isCurrent = isCurrentTimeSlot(day, hour)

                                            return (
                                                <div
                                                    key={dayIndex}
                                                    className={`p-1 border-r last:border-r-0 border-border hover:bg-muted/50 transition-colors cursor-pointer group relative ${isCurrent ? 'bg-[#FF6B35]/5' : ''
                                                        }`}
                                                    onClick={() => handleSlotClick(day, hour)}
                                                >
                                                    {slotAppointments.length > 0 ? (
                                                        <div className="space-y-1">
                                                            {slotAppointments.slice(0, 2).map(apt => (
                                                                <div
                                                                    key={apt.id}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        onAppointmentClick?.(apt)
                                                                    }}
                                                                    className="p-1 rounded bg-[#FF6B35]/10 border border-[#FF6B35]/30 hover:bg-[#FF6B35]/20 transition-colors text-xs"
                                                                >
                                                                    <div className="font-medium text-[#1E3A5F] truncate">
                                                                        {formatTime(apt.scheduledDate)}
                                                                    </div>
                                                                    <div className="text-muted-foreground truncate">
                                                                        {apt.patient?.firstName} {apt.patient?.lastName}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            {slotAppointments.length > 2 && (
                                                                <div className="text-xs text-muted-foreground text-center">
                                                                    +{slotAppointments.length - 2} more
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-center h-full opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <Plus className="h-3 w-3 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {showNewAppointment && selectedDate && (
                <NewAppointmentDialog
                    open={showNewAppointment}
                    onOpenChange={setShowNewAppointment}
                    defaultDate={selectedDate}
                    onAppointmentCreated={onAppointmentChange}
                />
            )}
        </>
    )
}
