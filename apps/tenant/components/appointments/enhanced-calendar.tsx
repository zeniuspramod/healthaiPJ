"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react"
import { CalendarDayView } from "./calendar-day-view"
import { CalendarWeekView } from "./calendar-week-view"
import { AppointmentCalendar } from "./appointment-calendar"

type CalendarView = "day" | "week" | "month"

interface EnhancedCalendarProps {
    appointments: any[]
    onAppointmentClick?: (appointmentId: string) => void
    onAppointmentChange?: () => void
}

export function EnhancedCalendar({ appointments, onAppointmentClick, onAppointmentChange }: EnhancedCalendarProps) {
    const [view, setView] = useState<CalendarView>("month")
    const [currentDate, setCurrentDate] = useState(new Date())

    const goToToday = () => {
        setCurrentDate(new Date())
    }

    const navigatePrevious = () => {
        const newDate = new Date(currentDate)
        if (view === "day") {
            newDate.setDate(newDate.getDate() - 1)
        } else if (view === "week") {
            newDate.setDate(newDate.getDate() - 7)
        } else {
            newDate.setMonth(newDate.getMonth() - 1)
        }
        setCurrentDate(newDate)
    }

    const navigateNext = () => {
        const newDate = new Date(currentDate)
        if (view === "day") {
            newDate.setDate(newDate.getDate() + 1)
        } else if (view === "week") {
            newDate.setDate(newDate.getDate() + 7)
        } else {
            newDate.setMonth(newDate.getMonth() + 1)
        }
        setCurrentDate(newDate)
    }

    // Get start of week (Sunday) for week view
    const getWeekStart = (date: Date) => {
        const d = new Date(date)
        const day = d.getDay()
        const diff = d.getDate() - day
        return new Date(d.setDate(diff))
    }

    const weekStart = getWeekStart(currentDate)

    return (
        <div className="space-y-4">
            {/* Calendar controls */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        {/* View selector */}
                        <div className="flex gap-2">
                            <Button
                                variant={view === "day" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setView("day")}
                                className={view === "day" ? "bg-[#FF6B35] hover:bg-[#FF6B35]/90" : ""}
                            >
                                Day
                            </Button>
                            <Button
                                variant={view === "week" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setView("week")}
                                className={view === "week" ? "bg-[#FF6B35] hover:bg-[#FF6B35]/90" : ""}
                            >
                                Week
                            </Button>
                            <Button
                                variant={view === "month" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setView("month")}
                                className={view === "month" ? "bg-[#FF6B35] hover:bg-[#FF6B35]/90" : ""}
                            >
                                Month
                            </Button>
                        </div>

                        {/* Navigation controls */}
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={goToToday}>
                                <CalendarDays className="mr-2 h-4 w-4" />
                                Today
                            </Button>
                            <Button variant="outline" size="icon" onClick={navigatePrevious}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="icon" onClick={navigateNext}>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            {/* Calendar view */}
            {view === "day" && (
                <CalendarDayView
                    date={currentDate}
                    appointments={appointments}
                    onAppointmentClick={onAppointmentClick}
                    onAppointmentChange={onAppointmentChange}
                />
            )}

            {view === "week" && (
                <CalendarWeekView
                    startDate={weekStart}
                    appointments={appointments}
                    onAppointmentClick={onAppointmentClick}
                    onAppointmentChange={onAppointmentChange}
                />
            )}

            {view === "month" && (
                <AppointmentCalendar
                    appointments={appointments}
                    currentDate={currentDate}
                    onAppointmentChange={onAppointmentChange}
                    onAppointmentClick={onAppointmentClick}
                    onDateClick={(date) => {
                        setCurrentDate(date)
                        setView("day")
                    }}
                />
            )}
        </div>
    )
}
