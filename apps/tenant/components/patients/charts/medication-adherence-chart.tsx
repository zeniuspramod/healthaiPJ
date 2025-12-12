"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { addDays, eachDayOfInterval, endOfMonth, format, getDay, isSameDay, isToday, startOfMonth, startOfWeek, subMonths } from "date-fns"
import { ChevronLeft, ChevronRight, Check, X, Minus, AlertCircle } from "lucide-react"
import { useState } from "react"

interface AdherenceRecord {
    date: Date | string
    status: 'taken' | 'missed' | 'skipped' | 'late'
    medicationName: string
}

interface MedicationAdherenceChartProps {
    data: AdherenceRecord[]
    medications: string[]
}

export function MedicationAdherenceChart({ data, medications }: MedicationAdherenceChartProps) {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [selectedMedication, setSelectedMedication] = useState<string>("all")

    const firstDayOfMonth = startOfMonth(currentDate)
    const lastDayOfMonth = endOfMonth(currentDate)
    const startDate = startOfWeek(firstDayOfMonth)
    const endDate = addDays(lastDayOfMonth, 6 - getDay(lastDayOfMonth))

    const calendarDays = eachDayOfInterval({
        start: startDate,
        end: endDate,
    })

    const previousMonth = () => {
        setCurrentDate(subMonths(currentDate, 1))
    }

    const nextMonth = () => {
        setCurrentDate(addDays(lastDayOfMonth, 1))
    }

    const getStatusForDay = (day: Date) => {
        const dayRecords = data.filter(record => isSameDay(new Date(record.date), day))

        if (dayRecords.length === 0) return null

        // Filter by selected medication if not "all"
        const relevantRecords = selectedMedication === "all"
            ? dayRecords
            : dayRecords.filter(r => r.medicationName === selectedMedication)

        if (relevantRecords.length === 0) return null

        // Logic to determine overall status for the day
        const hasMissed = relevantRecords.some(r => r.status === 'missed')
        const hasSkipped = relevantRecords.some(r => r.status === 'skipped')
        const hasLate = relevantRecords.some(r => r.status === 'late')
        const allTaken = relevantRecords.every(r => r.status === 'taken')

        if (hasMissed) return 'missed'
        if (hasSkipped) return 'skipped'
        if (hasLate) return 'late'
        if (allTaken) return 'taken'
        return 'mixed'
    }

    const getStatusColor = (status: string | null) => {
        switch (status) {
            case 'taken': return 'bg-green-500 hover:bg-green-600'
            case 'missed': return 'bg-red-500 hover:bg-red-600'
            case 'skipped': return 'bg-gray-400 hover:bg-gray-500'
            case 'late': return 'bg-yellow-500 hover:bg-yellow-600'
            case 'mixed': return 'bg-orange-500 hover:bg-orange-600'
            default: return 'bg-slate-100 hover:bg-slate-200'
        }
    }

    const getStatusIcon = (status: string | null) => {
        switch (status) {
            case 'taken': return <Check className="h-3 w-3 text-white" />
            case 'missed': return <X className="h-3 w-3 text-white" />
            case 'skipped': return <Minus className="h-3 w-3 text-white" />
            case 'late': return <AlertCircle className="h-3 w-3 text-white" />
            case 'mixed': return <AlertCircle className="h-3 w-3 text-white" />
            default: return null
        }
    }

    const getStatusLabel = (status: string | null) => {
        switch (status) {
            case 'taken': return 'All Taken'
            case 'missed': return 'Missed Dose'
            case 'skipped': return 'Skipped'
            case 'late': return 'Taken Late'
            case 'mixed': return 'Mixed Status'
            default: return 'No Records'
        }
    }

    // Calculate stats for the current month
    const currentMonthRecords = data.filter(r => {
        const d = new Date(r.date)
        return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear()
    })

    const filteredMonthRecords = selectedMedication === "all"
        ? currentMonthRecords
        : currentMonthRecords.filter(r => r.medicationName === selectedMedication)

    const totalDoses = filteredMonthRecords.length
    const takenDoses = filteredMonthRecords.filter(r => r.status === 'taken' || r.status === 'late').length
    const adherenceRate = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0

    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium">Medication Adherence</CardTitle>
                    <Select value={selectedMedication} onValueChange={setSelectedMedication}>
                        <SelectTrigger className="w-[180px] h-8">
                            <SelectValue placeholder="All Medications" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Medications</SelectItem>
                            {medications.map(med => (
                                <SelectItem key={med} value={med}>{med}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <button onClick={previousMonth} className="p-1 hover:bg-slate-100 rounded-full">
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="font-medium">{format(currentDate, 'MMMM yyyy')}</span>
                        <button onClick={nextMonth} className="p-1 hover:bg-slate-100 rounded-full">
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Adherence:</span>
                        <span className={cn(
                            "text-sm font-bold px-2 py-0.5 rounded",
                            adherenceRate >= 90 ? "bg-green-100 text-green-700" :
                                adherenceRate >= 75 ? "bg-yellow-100 text-yellow-700" :
                                    "bg-red-100 text-red-700"
                        )}>
                            {adherenceRate}%
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-1 text-center">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-xs text-muted-foreground font-medium py-1">
                            {day}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((day, dayIdx) => {
                        const status = getStatusForDay(day)
                        const isCurrentMonth = day.getMonth() === currentDate.getMonth()

                        return (
                            <TooltipProvider key={day.toString()}>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div
                                            className={cn(
                                                "aspect-square flex items-center justify-center rounded-md text-xs relative cursor-default transition-colors",
                                                getStatusColor(status),
                                                !isCurrentMonth && "opacity-30",
                                                isToday(day) && "ring-2 ring-primary ring-offset-1"
                                            )}
                                        >
                                            <span className={cn(
                                                "font-medium",
                                                status ? "text-white" : "text-slate-700"
                                            )}>
                                                {format(day, 'd')}
                                            </span>
                                            {status && (
                                                <div className="absolute bottom-1 right-1">
                                                    {getStatusIcon(status)}
                                                </div>
                                            )}
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="font-medium">{format(day, 'MMM d, yyyy')}</p>
                                        <p className="text-xs">{getStatusLabel(status)}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )
                    })}
                </div>

                <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <span>Taken</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        <span>Missed</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                        <span>Late</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
