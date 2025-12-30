"use client"

import { useState, useEffect } from "react"
import { Calendar as CalendarIcon, Clock, Sun, Moon, Coffee, Loader2 } from "lucide-react"
import { Button, Calendar as CalendarComponent } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { format, addDays } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface Slot {
    id: string
    startTime: string
    endTime: string
    available: boolean
    fastingSupported: boolean
    capacity?: {
        max: number
        current: number
        remaining: number
    }
}

interface SlotSelectionProps {
    testIds: string[]
    onSlotSelect: (slot: { date: Date, slotId: string, startTime: string }) => void
}

export function SlotSelection({ testIds, onSlotSelect }: SlotSelectionProps) {
    const [date, setDate] = useState<Date>(new Date())
    const [slots, setSlots] = useState<Slot[]>([])
    const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    // Fetch real slots from API
    useEffect(() => {
        const fetchSlots = async () => {
            setLoading(true)
            try {
                const res = await fetch(`/api/schedules/available?date=${date.toISOString()}&serviceType=lab_test`)
                if (res.ok) {
                    const data = await res.json()
                    setSlots(data)
                } else {
                    toast.error('Failed to load available slots')
                }
            } catch (error) {
                console.error('Error fetching slots:', error)
                toast.error('Failed to load available slots')
            } finally {
                setLoading(false)
            }
        }

        fetchSlots()
    }, [date, testIds])

    const handleSelect = (slot: Slot) => {
        setSelectedSlotId(slot.id)
        onSlotSelect({
            date,
            slotId: slot.id,
            startTime: slot.startTime
        })
    }

    // Check if any selected test requires fasting (Mock logic)
    const requiresFasting = testIds.length > 0 && Math.random() > 0.7

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4">
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                                "w-[240px] justify-start text-left font-normal",
                                !date && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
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

                {requiresFasting && (
                    <div className="text-xs bg-orange-100 text-orange-800 px-3 py-2 rounded-full flex items-center gap-1.5 border border-orange-200">
                        <Coffee className="h-3 w-3" />
                        <span>Fasting Required (8-10 hours)</span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {loading ? (
                    Array(8).fill(0).map((_, i) => (
                        <div key={i} className="h-12 bg-muted rounded animate-pulse" />
                    ))
                ) : (
                    slots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id
                        const isMorning = parseInt(slot.startTime) < 12

                        return (
                            <div
                                key={slot.id}
                                onClick={() => slot.available && handleSelect(slot)}
                                className={cn(
                                    "border rounded-lg p-2 text-center cursor-pointer transition-all relative overflow-hidden",
                                    isSelected
                                        ? "bg-primary text-primary-foreground border-primary shadow-md transform scale-105"
                                        : slot.available
                                            ? "hover:bg-muted bg-background"
                                            : "bg-muted/50 text-muted-foreground opacity-60 cursor-not-allowed"
                                )}
                            >
                                <div className="text-sm font-semibold flex items-center justify-center gap-1">
                                    {isMorning ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                                    {slot.startTime}
                                </div>
                                {slot.available && (
                                    <div className="text-[10px] sm:text-xs opacity-80 mt-1">
                                        Available
                                    </div>
                                )}
                                {!slot.available && (
                                    <div className="text-[10px] sm:text-xs opacity-80 mt-1 font-medium text-destructive">
                                        Booked
                                    </div>
                                )}

                                {requiresFasting && slot.fastingSupported && (
                                    <div className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full m-1" title="Fasting Supported" />
                                )}
                            </div>
                        )
                    })
                )}
            </div>

            <div className="flex gap-4 text-xs text-muted-foreground mt-2">
                <div className="flex items-center gap-1">
                    <div className="w-3 h-3 border rounded bg-background" /> Available
                </div>
                <div className="flex items-center gap-1">
                    <div className="w-3 h-3 border rounded bg-primary" /> Selected
                </div>
                <div className="flex items-center gap-1">
                    <div className="w-3 h-3 border rounded bg-muted/50" /> Booked
                </div>
                {requiresFasting && (
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-500" /> Fasting Slot
                    </div>
                )}
            </div>
        </div>
    )
}
