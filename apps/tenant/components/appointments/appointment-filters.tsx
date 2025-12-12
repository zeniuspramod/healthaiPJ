"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useDoctors } from "@/lib/hooks/use-doctors"

export interface AppointmentFiltersState {
    status?: string
    type?: string
    date?: Date
    doctorId?: string
}

interface AppointmentFiltersProps {
    filters: AppointmentFiltersState
    onFiltersChange: (filters: AppointmentFiltersState) => void
    className?: string
}

export function AppointmentFilters({
    filters,
    onFiltersChange,
    className,
}: AppointmentFiltersProps) {
    const { doctors } = useDoctors()

    const handleFilterChange = (key: keyof AppointmentFiltersState, value: any) => {
        onFiltersChange({
            ...filters,
            [key]: value === "all" ? undefined : value,
        })
    }

    const clearFilters = () => {
        onFiltersChange({})
    }

    const hasActiveFilters = Object.values(filters).some((v) => v !== undefined)

    return (
        <div className={cn("flex flex-col gap-4 p-4", className)}>
            <div className="flex items-center justify-between">
                <h4 className="font-medium leading-none">Filters</h4>
                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 text-muted-foreground hover:text-primary"
                        onClick={clearFilters}
                    >
                        Clear all
                    </Button>
                )}
            </div>
            <div className="grid gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                        value={filters.status || "all"}
                        onValueChange={(value) => handleFilterChange("status", value)}
                    >
                        <SelectTrigger id="status">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="no-show">No Show</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="type">Type</Label>
                    <Select
                        value={filters.type || "all"}
                        onValueChange={(value) => handleFilterChange("type", value)}
                    >
                        <SelectTrigger id="type">
                            <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="in-person">In-Person</SelectItem>
                            <SelectItem value="telehealth">Telehealth</SelectItem>
                            <SelectItem value="follow-up">Follow-up</SelectItem>
                            <SelectItem value="emergency">Emergency</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="doctor">Doctor</Label>
                    <Select
                        value={filters.doctorId || "all"}
                        onValueChange={(value) => handleFilterChange("doctorId", value)}
                    >
                        <SelectTrigger id="doctor">
                            <SelectValue placeholder="All Doctors" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Doctors</SelectItem>
                            {doctors?.map((doctor) => (
                                <SelectItem key={doctor.id} value={doctor.id}>
                                    Dr. {doctor.firstName} {doctor.lastName}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label>Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "justify-start text-left font-normal",
                                    !filters.date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {filters.date ? format(filters.date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={filters.date}
                                onSelect={(date) => handleFilterChange("date", date)}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
        </div>
    )
}
