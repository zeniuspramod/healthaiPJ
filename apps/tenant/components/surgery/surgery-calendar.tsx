"use client"

import { useState } from "react"
import { Calendar } from "@healthai/ui"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ScrollArea } from "@healthai/ui"
import { format } from "date-fns"
import { Clock, User, Stethoscope, Pencil } from "lucide-react"
import { Button } from "@healthai/ui"

interface Surgery {
    id: string
    patientName: string
    procedure: string
    surgeonName: string
    scheduledDate: Date
    status: "scheduled" | "in-progress" | "completed" | "cancelled"
    startTime?: string
    endTime?: string
}

interface SurgeryCalendarProps {
    surgeries: Surgery[]
    onSelectDate: (date: Date | undefined) => void
    selectedDate: Date | undefined
    onEditSurgery?: (surgery: Surgery) => void
}

export function SurgeryCalendar({
    surgeries,
    onSelectDate,
    selectedDate,
    onEditSurgery,
}: SurgeryCalendarProps) {
    const getDayContent = (day: Date) => {
        const daySurgeries = surgeries.filter(
            (s) => new Date(s.scheduledDate).toDateString() === day.toDateString()
        )

        if (daySurgeries.length === 0) return null

        return (
            <div className="flex justify-center mt-1">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
            </div>
        )
    }

    const selectedDaySurgeries = surgeries.filter(
        (s) =>
            selectedDate &&
            new Date(s.scheduledDate).toDateString() === selectedDate.toDateString()
    )

    const getStatusColor = (status: string) => {
        switch (status) {
            case "scheduled":
                return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
            case "in-progress":
                return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300"
            case "completed":
                return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
            case "cancelled":
                return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
            default:
                return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
        }
    }

    return (
        <div className="grid gap-4 md:grid-cols-[300px_1fr]">
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-[#1E3A5F]">Calendar</CardTitle>
                    <CardDescription>Select a date to view surgeries</CardDescription>
                </CardHeader>
                <CardContent className="p-3">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={onSelectDate}
                        className="rounded-md border-0"
                        classNames={{
                            months: "flex flex-col sm:flex-row space-y-2 sm:space-x-4 sm:space-y-0",
                            month: "space-y-2",
                            caption: "flex justify-center pt-1 relative items-center",
                            caption_label: "text-sm font-medium",
                            table: "w-full border-collapse",
                            head_row: "flex",
                            head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
                            row: "flex w-full mt-1",
                            cell: "h-9 w-9 text-center text-sm p-0 relative",
                            day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100",
                        }}
                    />
                </CardContent>
            </Card>


            <Card className="flex flex-col">
                <CardHeader className="pb-3">
                    <CardTitle className="text-[#1E3A5F]">
                        {selectedDate ? (
                            <>Surgeries for {format(selectedDate, "MMMM d, yyyy")}</>
                        ) : (
                            "Select a date"
                        )}
                    </CardTitle>
                    <CardDescription>
                        {selectedDaySurgeries.length} {selectedDaySurgeries.length === 1 ? 'surgery' : 'surgeries'} scheduled
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                    <ScrollArea className="h-[350px] pr-4">
                        {selectedDaySurgeries.length > 0 ? (
                            <div className="space-y-3">
                                {selectedDaySurgeries.map((surgery) => (
                                    <div
                                        key={surgery.id}
                                        className="flex items-start justify-between rounded-lg border border-[#E2E8F0] p-3 hover:border-[#FF6B35] transition-colors"
                                    >
                                        <div className="space-y-1.5 flex-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-semibold text-[#1E3A5F]">{surgery.procedure}</h4>
                                                <Badge
                                                    variant="secondary"
                                                    className={getStatusColor(surgery.status)}
                                                >
                                                    {surgery.status}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <User className="h-3.5 w-3.5" />
                                                    {surgery.patientName}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Stethoscope className="h-3.5 w-3.5" />
                                                    Dr. {surgery.surgeonName}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    {surgery.startTime || "TBD"}
                                                </div>
                                            </div>
                                        </div>
                                        {onEditSurgery && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEditSurgery(surgery)}
                                                className="ml-2"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                                No surgeries scheduled for this date
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    )
}
