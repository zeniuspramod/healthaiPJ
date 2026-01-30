"use client"

import { useState } from "react"
import { Calendar, Clock, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import { useSlots } from "@/lib/hooks/use-slots"
import { format, addDays, subDays } from "date-fns"

interface SlotSelectionStepProps {
  doctorId: string
  selectedDate: Date
  selectedSlot: string | null
  onSlotSelect: (slotId: string, slotData: any) => void
  onDateChange: (date: Date) => void
  onBack: () => void
  onNext: () => void
}

export function SlotSelectionStep({
  doctorId,
  selectedDate,
  selectedSlot,
  onSlotSelect,
  onDateChange,
  onBack,
  onNext,
}: SlotSelectionStepProps) {
  const [timeFilter, setTimeFilter] = useState<"all" | "morning" | "afternoon" | "evening">("all")
  
  const { slots, isLoading, isError } = useSlots(
    doctorId,
    format(selectedDate, "yyyy-MM-dd")
  )

  const filterSlotsByTime = (slots: any[]) => {
    if (timeFilter === "all") return slots

    return slots.filter((slot) => {
      const hour = parseInt(slot.startTime.split(":")[0])
      
      if (timeFilter === "morning") return hour >= 6 && hour < 12
      if (timeFilter === "afternoon") return hour >= 12 && hour < 17
      if (timeFilter === "evening") return hour >= 17 && hour < 22
      
      return true
    })
  }

  const isSlotInPast = (slot: any) => {
    const now = new Date()
    const slotDate = new Date(slot.date)
    const [hours, minutes] = slot.startTime.split(":").map(Number)
    slotDate.setHours(hours, minutes, 0, 0)
    
    return slotDate < now
  }

  const isPastDate = (date: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const checkDate = new Date(date)
    checkDate.setHours(0, 0, 0, 0)
    
    return checkDate < today
  }

  const filteredSlots = filterSlotsByTime(slots)
  const availableSlots = filteredSlots.filter((s) => s.status === "available" && !isSlotInPast(s))

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Select Time Slot</h3>
        <p className="text-sm text-muted-foreground">
          Choose an available time slot
        </p>
      </div>

      {/* Date Selector */}
      <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDateChange(subDays(selectedDate, 1))}
          disabled={isPastDate(subDays(selectedDate, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <div className="text-sm text-muted-foreground">Selected Date</div>
          <div className="text-lg font-semibold">{format(selectedDate, "MMMM d, yyyy")}</div>
          <div className="text-xs text-muted-foreground">{format(selectedDate, "EEEE")}</div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDateChange(addDays(selectedDate, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Time Filter */}
      <div className="flex gap-2">
        <Button
          variant={timeFilter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFilter("all")}
        >
          All Times
        </Button>
        <Button
          variant={timeFilter === "morning" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFilter("morning")}
        >
          Morning
        </Button>
        <Button
          variant={timeFilter === "afternoon" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFilter("afternoon")}
        >
          Afternoon
        </Button>
        <Button
          variant={timeFilter === "evening" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFilter("evening")}
        >
          Evening
        </Button>
      </div>

      {/* Slots Grid */}
      {isLoading && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Loading available slots...</p>
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load available slots. Please try again.
          </AlertDescription>
        </Alert>
      )}

      {!isLoading && !isError && availableSlots.length === 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No available slots for the selected date and time filter. Try selecting a different date or time range.
          </AlertDescription>
        </Alert>
      )}

      {!isLoading && !isError && availableSlots.length > 0 && (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
          {availableSlots.map((slot) => {
            const isPast = isSlotInPast(slot)
            return (
              <Card
                key={slot.id}
                className={`transition-all ${
                  isPast
                    ? "opacity-50 cursor-not-allowed bg-gray-100"
                    : `cursor-pointer hover:shadow-md ${
                        selectedSlot === slot.id
                          ? "border-[#FF6B35] bg-[#FF6B35]/5"
                          : "border-gray-200"
                      }`
                }`}
                onClick={() => !isPast && onSlotSelect(slot.id, slot)}
              >
                <CardContent className="p-4 text-center">
                  <Clock className={`h-5 w-5 mx-auto mb-2 ${isPast ? "text-gray-400" : "text-[#FF6B35]"}`} />
                  <div className={`font-semibold ${isPast ? "text-gray-400" : ""}`}>{slot.startTime}</div>
                  <div className="text-xs text-muted-foreground">
                    {slot.duration} min
                  </div>
                  {isPast && (
                    <div className="text-xs text-red-500 mt-1">Past</div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Summary */}
      {selectedSlot && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            <div>
              <div className="font-semibold">Selected Slot</div>
              <div className="text-sm text-muted-foreground">
                {format(selectedDate, "MMMM d, yyyy")} at{" "}
                {slots.find((s) => s.id === selectedSlot)?.startTime}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button
          onClick={onNext}
          disabled={!selectedSlot}
          className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
        >
          Continue to Payment
        </Button>
      </div>
    </div>
  )
}
