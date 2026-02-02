/**
 * Appointment Calendar Component
 *
 * Purpose: Monthly calendar view for displaying and managing appointments
 *
 * Features:
 * - Monthly calendar grid display
 * - Appointment preview on calendar dates
 * - Click to view daily schedule
 * - Click to create new appointment
 * - Today highlighting
 * - Appointment count display
 * - Integration with appointment dialogs
 */

"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, Button } from "@healthai/ui"
import { Plus } from "lucide-react"

import { formatTime } from "@/lib/utils/date-utils"
import { EnhancedAppointmentDialog } from "./enhanced-appointment-dialog"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface AppointmentCalendarProps {
  appointments: any[]
  onDateClick?: (date: Date) => void
  currentDate?: Date
  onAppointmentChange?: () => void
  onAppointmentClick?: (appointmentId: string) => void
}

interface CalendarDay {
  day: number
  appointments: any[]
  isToday: boolean
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * AppointmentCalendar Component
 *
 * Displays a monthly calendar view with appointments and allows
 * interaction for viewing details and creating new appointments.
 */
export function AppointmentCalendar({
  appointments,
  onDateClick,
  currentDate: propDate,
  onAppointmentChange,
  onAppointmentClick,
}: AppointmentCalendarProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // Use prop date if available, otherwise default to today
  const currentDate = propDate || new Date()
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showNewAppointment, setShowNewAppointment] = useState(false)

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle date click
   * Opens new appointment dialog or triggers view switch
   */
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

  /**
   * Handle appointment click
   * Stops propagation and triggers appointment details view
   */
  const handleAppointmentClick = (e: React.MouseEvent, appointmentId: string) => {
    e.stopPropagation()
    if (onAppointmentClick) {
      onAppointmentClick(appointmentId)
    }
  }

  /**
   * Handle new appointment dialog close
   */
  const handleDialogClose = (open: boolean) => {
    setShowNewAppointment(open)
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Get appointments for a specific day
   */
  const getAppointmentsForDay = (day: number): any[] => {
    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate)
      return (
        aptDate.getDate() === day &&
        aptDate.getMonth() === currentDate.getMonth() &&
        aptDate.getFullYear() === currentDate.getFullYear()
      )
    })
  }

  /**
   * Get status-based colors for appointments
   */
  const getStatusColors = (status: string) => {
    switch (status?.toLowerCase()) {
      case "confirmed":
        return "bg-blue-100 border-blue-300 text-blue-800"
      case "pending":
        return "bg-yellow-100 border-yellow-300 text-yellow-800"
      case "cancelled":
        return "bg-red-100 border-red-300 text-red-800"
      case "completed":
        return "bg-green-100 border-green-300 text-green-800"
      case "no-show":
        return "bg-gray-100 border-gray-300 text-gray-800"
      default:
        return "bg-[#FF6B35]/10 border-[#FF6B35]/20 text-[#1E3A5F]"
    }
  }

  /**
   * Check if a day is today
   */
  const isToday = (day: number): boolean => {
    const today = new Date()
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    )
  }

  /**
   * Build calendar days array
   */
  const buildCalendarDays = (): JSX.Element[] => {
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay()
    const days: JSX.Element[] = []

    // Empty cells for days before month starts
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="min-h-24 p-2 border border-border bg-muted/30" />)
    }

    // Calendar days
    for (let day = 1; day <= daysInMonth; day++) {
      const dayAppointments = getAppointmentsForDay(day)
      const isTodayDate = isToday(day)

      days.push(
        <div
          key={day}
          onClick={() => handleDateClick(day)}
          className={`min-h-24 p-2 border border-border hover:bg-muted/50 transition-colors cursor-pointer group ${
            isTodayDate ? "bg-[#FF6B35]/5 border-[#FF6B35]" : ""
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className={`text-sm font-medium ${isTodayDate ? "text-[#FF6B35]" : "text-[#1E3A5F]"}`}>{day}</div>
            <Plus className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="space-y-1">
            {dayAppointments.slice(0, 3).map((apt) => (
              <div
                key={apt.id}
                onClick={(e) => handleAppointmentClick(e, apt.id)}
                className={`text-xs p-1 rounded border truncate hover:opacity-80 transition-colors cursor-pointer ${getStatusColors(apt.status)}`}
              >
                <div className="font-medium">{formatTime(apt.appointmentDate)}</div>
                <div className="truncate">
                  {apt.patient?.firstName} {apt.patient?.lastName}
                </div>
                {apt.doctor && (
                  <div className="text-[10px] opacity-75 truncate">
                    Dr. {apt.doctor.firstName} {apt.doctor.lastName}
                  </div>
                )}
              </div>
            ))}
            {dayAppointments.length > 3 && (
              <div className="text-xs text-muted-foreground">+{dayAppointments.length - 3} more</div>
            )}
          </div>
        </div>
      )
    }

    return days
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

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

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const calendarDays = buildCalendarDays()

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-[#1E3A5F]">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-0 border border-border">
            {weekDays.map((day) => (
              <div
                key={day}
                className="p-2 text-center text-sm font-semibold bg-muted text-[#1E3A5F] border-b border-border"
              >
                {day}
              </div>
            ))}
            {calendarDays}
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">Click on any date to view daily schedule</p>
        </CardContent>
      </Card>

      {showNewAppointment && selectedDate && (
        <EnhancedAppointmentDialog
          open={showNewAppointment}
          onOpenChange={handleDialogClose}
          onAppointmentCreated={onAppointmentChange}
        />
      )}
    </>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default AppointmentCalendar
