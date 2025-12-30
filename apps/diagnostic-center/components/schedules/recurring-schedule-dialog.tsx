"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Calendar as CalendarComponent } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Calendar, CalendarClock, Loader2, Plus, X } from "lucide-react"
import { format, addDays } from "date-fns"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface RecurringScheduleDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

const DAYS_OF_WEEK = [
    { value: 0, label: 'Sun' },
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' }
]

export function RecurringScheduleDialog({ open, onOpenChange, onSuccess }: RecurringScheduleDialogProps) {
    const [loading, setLoading] = useState(false)
    const [startDate, setStartDate] = useState<Date>(new Date())
    const [endDate, setEndDate] = useState<Date>(addDays(new Date(), 30))
    const [serviceType, setServiceType] = useState('lab_test')
    const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]) // Mon-Fri
    const [timeSlots, setTimeSlots] = useState([
        { startTime: '09:00', endTime: '09:30', duration: 30, maxBookings: 1 }
    ])

    const toggleDay = (day: number) => {
        setSelectedDays(prev =>
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
        )
    }

    const addTimeSlot = () => {
        setTimeSlots([...timeSlots, { startTime: '10:00', endTime: '10:30', duration: 30, maxBookings: 1 }])
    }

    const removeTimeSlot = (index: number) => {
        setTimeSlots(timeSlots.filter((_, i) => i !== index))
    }

    const updateTimeSlot = (index: number, field: string, value: any) => {
        const updated = [...timeSlots]
        updated[index] = { ...updated[index], [field]: value }
        setTimeSlots(updated)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (selectedDays.length === 0) {
            toast.error('Please select at least one day')
            return
        }

        if (timeSlots.length === 0) {
            toast.error('Please add at least one time slot')
            return
        }

        setLoading(true)

        try {
            const res = await fetch('/api/schedules/recurring', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    serviceType,
                    startDate: startDate.toISOString(),
                    endDate: endDate.toISOString(),
                    daysOfWeek: selectedDays,
                    timeSlots
                })
            })

            if (res.ok) {
                const data = await res.json()
                toast.success(`Created ${data.count} slots successfully`)
                onSuccess()
            } else {
                const error = await res.text()
                toast.error(error)
            }
        } catch (error) {
            toast.error('Failed to create recurring schedule')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CalendarClock className="h-5 w-5" />
                        Create Recurring Schedule
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label>Service Type</Label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={serviceType}
                            onChange={(e) => setServiceType(e.target.value)}
                        >
                            <option value="lab_test">Lab Test</option>
                            <option value="sonography">Sonography</option>
                            <option value="xray">X-Ray</option>
                            <option value="consultation">Consultation</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !startDate && "text-muted-foreground"
                                        )}
                                    >
                                        <Calendar className="mr-2 h-4 w-4" />
                                        {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <CalendarComponent
                                        mode="single"
                                        selected={startDate}
                                        onSelect={(d) => d && setStartDate(d)}
                                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label>End Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !endDate && "text-muted-foreground"
                                        )}
                                    >
                                        <Calendar className="mr-2 h-4 w-4" />
                                        {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <CalendarComponent
                                        mode="single"
                                        selected={endDate}
                                        onSelect={(d) => d && setEndDate(d)}
                                        disabled={(date) => date < startDate}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Days of Week</Label>
                        <div className="flex gap-2">
                            {DAYS_OF_WEEK.map(day => (
                                <Button
                                    key={day.value}
                                    type="button"
                                    variant={selectedDays.includes(day.value) ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => toggleDay(day.value)}
                                    className="flex-1"
                                >
                                    {day.label}
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label>Time Slots</Label>
                            <Button type="button" size="sm" variant="outline" onClick={addTimeSlot}>
                                <Plus className="h-4 w-4 mr-1" />
                                Add Slot
                            </Button>
                        </div>

                        <div className="space-y-2">
                            {timeSlots.map((slot, index) => (
                                <div key={index} className="flex gap-2 items-end p-3 border rounded-lg">
                                    <div className="flex-1 grid grid-cols-4 gap-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Start</Label>
                                            <Input
                                                type="time"
                                                value={slot.startTime}
                                                onChange={(e) => updateTimeSlot(index, 'startTime', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">End</Label>
                                            <Input
                                                type="time"
                                                value={slot.endTime}
                                                onChange={(e) => updateTimeSlot(index, 'endTime', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Duration</Label>
                                            <Input
                                                type="number"
                                                min="5"
                                                step="5"
                                                value={slot.duration}
                                                onChange={(e) => updateTimeSlot(index, 'duration', parseInt(e.target.value))}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Capacity</Label>
                                            <Input
                                                type="number"
                                                min="1"
                                                value={slot.maxBookings}
                                                onChange={(e) => updateTimeSlot(index, 'maxBookings', parseInt(e.target.value))}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeTimeSlot(index)}
                                        disabled={timeSlots.length === 1}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-muted p-3 rounded-lg text-sm">
                        <p className="font-medium">Summary:</p>
                        <p className="text-muted-foreground">
                            This will create <strong>{timeSlots.length} time slot(s)</strong> for{' '}
                            <strong>{selectedDays.length} day(s)</strong> per week from{' '}
                            <strong>{format(startDate, 'MMM d')}</strong> to{' '}
                            <strong>{format(endDate, 'MMM d, yyyy')}</strong>
                        </p>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Schedule
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
