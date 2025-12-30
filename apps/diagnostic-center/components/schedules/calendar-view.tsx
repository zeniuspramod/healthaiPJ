"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { format, startOfWeek, addDays, addWeeks, subWeeks } from "date-fns"
import { toast } from "sonner"

export function CalendarView() {
    const [currentWeek, setCurrentWeek] = useState(new Date())
    const [slots, setSlots] = useState<any[]>([])
    const [loading, setLoading] = useState(false)

    const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }) // Monday
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

    useEffect(() => {
        fetchSlots()
    }, [currentWeek])

    const fetchSlots = async () => {
        setLoading(true)
        try {
            const startDate = weekStart.toISOString()
            const endDate = addDays(weekStart, 6).toISOString()

            const res = await fetch(`/api/schedules?startDate=${startDate}&endDate=${endDate}`)
            if (res.ok) {
                const data = await res.json()
                setSlots(data)
            }
        } catch (error) {
            console.error('Error fetching slots:', error)
            toast.error('Failed to load calendar')
        } finally {
            setLoading(false)
        }
    }

    const getSlotsForDay = (date: Date) => {
        return slots.filter(slot => {
            const slotDate = new Date(slot.date)
            return slotDate.toDateString() === date.toDateString()
        })
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>Weekly Calendar</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentWeek(new Date())}
                        >
                            Today
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : (
                    <div className="grid grid-cols-7 gap-2">
                        {weekDays.map((day, index) => {
                            const daySlots = getSlotsForDay(day)
                            const isToday = day.toDateString() === new Date().toDateString()

                            return (
                                <div
                                    key={index}
                                    className={`border rounded-lg p-3 min-h-[200px] ${isToday ? 'border-primary bg-primary/5' : ''
                                        }`}
                                >
                                    <div className="font-semibold text-sm mb-2">
                                        {format(day, 'EEE')}
                                    </div>
                                    <div className="text-2xl font-bold mb-3">
                                        {format(day, 'd')}
                                    </div>
                                    <div className="space-y-1">
                                        {daySlots.length === 0 ? (
                                            <div className="text-xs text-muted-foreground">
                                                No slots
                                            </div>
                                        ) : (
                                            <>
                                                <div className="text-xs font-medium">
                                                    {daySlots.length} slots
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {daySlots.filter(s => s.currentBookings > 0).length} booked
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
