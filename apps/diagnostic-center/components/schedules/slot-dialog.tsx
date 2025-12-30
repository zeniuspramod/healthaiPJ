"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Button, Input, Label } from "@healthai/ui"
import { Calendar as CalendarComponent } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Calendar, Clock, Users, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface SlotDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    slot?: any | null
    onSuccess: () => void
}

export function SlotDialog({ open, onOpenChange, slot, onSuccess }: SlotDialogProps) {
    const [loading, setLoading] = useState(false)
    const [date, setDate] = useState<Date>(new Date())
    const [formData, setFormData] = useState({
        serviceType: 'lab_test',
        startTime: '09:00',
        endTime: '09:30',
        duration: 30,
        maxBookings: 1
    })

    useEffect(() => {
        if (slot) {
            setDate(new Date(slot.date))
            setFormData({
                serviceType: slot.serviceType,
                startTime: slot.startTime,
                endTime: slot.endTime,
                duration: slot.duration,
                maxBookings: slot.maxBookings
            })
        } else {
            // Reset for new slot
            setDate(new Date())
            setFormData({
                serviceType: 'lab_test',
                startTime: '09:00',
                endTime: '09:30',
                duration: 30,
                maxBookings: 1
            })
        }
    }, [slot, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const url = slot ? `/api/schedules/${slot.id}` : '/api/schedules'
            const method = slot ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    date: date.toISOString()
                })
            })

            if (res.ok) {
                toast.success(slot ? 'Slot updated successfully' : 'Slot created successfully')
                onSuccess()
            } else {
                const error = await res.text()
                toast.error(error)
            }
        } catch (error) {
            toast.error('Failed to save slot')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        {slot ? 'Edit Slot' : 'Create Slot'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Service Type</Label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={formData.serviceType}
                            onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                        >
                            <option value="lab_test">Lab Test</option>
                            <option value="sonography">Sonography</option>
                            <option value="xray">X-Ray</option>
                            <option value="consultation">Consultation</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <Label>Date</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !date && "text-muted-foreground"
                                    )}
                                >
                                    <Calendar className="mr-2 h-4 w-4" />
                                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <CalendarComponent
                                    mode="single"
                                    selected={date}
                                    onSelect={(d) => d && setDate(d)}
                                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Time</Label>
                            <Input
                                type="time"
                                value={formData.startTime}
                                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>End Time</Label>
                            <Input
                                type="time"
                                value={formData.endTime}
                                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Duration (minutes)</Label>
                            <Input
                                type="number"
                                min="5"
                                step="5"
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                Max Bookings
                            </Label>
                            <Input
                                type="number"
                                min="1"
                                value={formData.maxBookings}
                                onChange={(e) => setFormData({ ...formData, maxBookings: parseInt(e.target.value) })}
                                required
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {slot ? 'Update' : 'Create'} Slot
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
