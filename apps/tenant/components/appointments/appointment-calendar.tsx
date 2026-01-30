"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { ChevronLeft, ChevronRight, CalendarDays, Plus } from "lucide-react"
import { useState } from "react"
import { formatTime } from "@/lib/utils/date-utils"
import { EnhancedAppointmentDialog } from "./enhanced-appointment-dialog"

interface AppointmentCalendarProps {
  appointments: any[]
  onDateClick?: (date: Date) => void
  currentDate?: Date
  onAppointmentChange?: () => void
  onAppointmentClick?: (appointmentId: string) => void
}

export function AppointmentCalendar({
  appointments,
  onDateClick,
  currentDate: propDate,
  onAppointmentChange,
  onAppointmentClick,
}: AppointmentCalendarProps) {
  // Use prop date if available, otherwise default to today (though it should always be passed by EnhancedCalendar)
  const currentDate = propDate || new Date()
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showNewAppointment, setShowNewAppointment] = useState(false)

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay()

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]

  // Navigation is now handled by parent EnhancedCalendar, so we don't need internal state or handlers for prev/next

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    setSelectedDate(clickedDate)

    // If onDateClick is provided (for view switching), use it.
    // Otherwise, open the new appointment dialog.
    if (onDateClick) {
      onDateClick(clickedDate)
    } else {
      setShowNewAppointment(true)
    }
  }

  const getAppointmentsForDay = (day: number) => {
    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate)
      return (
        aptDate.getDate() === day &&
        aptDate.getMonth() === currentDate.getMonth() &&
        aptDate.getFullYear() === currentDate.getFullYear()
      )
    })
  }

  const days = []
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="min-h-24 p-2 border border-border bg-muted/30" />)
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dayAppointments = getAppointmentsForDay(day)
    const isToday =
      day === new Date().getDate() &&
      currentDate.getMonth() === new Date().getMonth() &&
      currentDate.getFullYear() === new Date().getFullYear()

    days.push(
      <div
        key={day}
        onClick={() => handleDateClick(day)}
        className={`min-h-24 p-2 border border-border hover:bg-muted/50 transition-colors cursor-pointer group ${
          isToday ? "bg-[#FF6B35]/5 border-[#FF6B35]" : ""
        }`}
      >
        <div className="flex items-center justify-between mb-1">
          <div className={`text-sm font-medium ${isToday ? "text-[#FF6B35]" : "text-[#1E3A5F]"}`}>{day}</div>
          <Plus className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="space-y-1">
          {dayAppointments.slice(0, 3).map((apt) => (
            <div
              key={apt.id}
              onClick={(e) => {
                e.stopPropagation()
                if (onAppointmentClick) {
                  onAppointmentClick(apt.id)
                }
              }}
              className="text-xs p-1 rounded bg-[#FF6B35]/10 border border-[#FF6B35]/20 truncate hover:bg-[#FF6B35]/20 transition-colors cursor-pointer"
            >
              <div className="font-medium">{formatTime(apt.appointmentDate)}</div>
              <div className="text-muted-foreground truncate">
                {apt.patient?.firstName} {apt.patient?.lastName}
              </div>
            </div>
          ))}
          {dayAppointments.length > 3 && (
            <div className="text-xs text-muted-foreground">+{dayAppointments.length - 3} more</div>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-[#1E3A5F]">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </CardTitle>
            {/* Navigation controls removed as they are in EnhancedCalendar */}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-0 border border-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="p-2 text-center text-sm font-semibold bg-muted text-[#1E3A5F] border-b border-border"
              >
                {day}
              </div>
            ))}
            {days}
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">Click on any date to view daily schedule</p>
        </CardContent>
      </Card>

      {showNewAppointment && selectedDate && (
        <EnhancedAppointmentDialog
          open={showNewAppointment}
          onOpenChange={setShowNewAppointment}
          onAppointmentCreated={onAppointmentChange}
        />
      )}
    </>
  )
}
