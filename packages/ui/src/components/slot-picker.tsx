
import * as React from "react"
import { cn } from "../lib/utils"
import { Button } from "./button"
import { ScrollArea } from "./scroll-area"

interface Slot {
    startTime: string
    endTime: string
    isAvailable: boolean
    recommended?: boolean
}

interface SlotPickerProps {
    slots: Slot[]
    selectedSlot?: string
    onSelect: (startTime: string) => void
    className?: string
}

export function SlotPicker({ slots, selectedSlot, onSelect, className }: SlotPickerProps) {
    // Group slots by hour for better display
    const morningSlots = slots.filter(s => parseInt(s.startTime.split(':')[0]) < 12)
    const afternoonSlots = slots.filter(s => parseInt(s.startTime.split(':')[0]) >= 12 && parseInt(s.startTime.split(':')[0]) < 17)
    const eveningSlots = slots.filter(s => parseInt(s.startTime.split(':')[0]) >= 17)

    const SlotGrid = ({ items, label }: { items: Slot[], label: string }) => {
        if (items.length === 0) return null
        return (
            <div className="mb-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">{label}</h4>
                <div className="grid grid-cols-4 gap-2">
                    {items.map((slot) => (
                        <Button
                            key={slot.startTime}
                            variant={selectedSlot === slot.startTime ? "default" : "outline"}
                            size="sm"
                            disabled={!slot.isAvailable}
                            onClick={() => onSelect(slot.startTime)}
                            className={cn(
                                "w-full text-xs relative",
                                slot.recommended && "border-green-500",
                                !slot.isAvailable && "opacity-50"
                            )}
                        >
                            {slot.startTime}
                            {slot.recommended && (
                                <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full" />
                            )}
                        </Button>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className={cn("border rounded-md p-4", className)}>
            <ScrollArea className="h-[300px] pr-4">
                <SlotGrid items={morningSlots} label="Morning" />
                <SlotGrid items={afternoonSlots} label="Afternoon" />
                <SlotGrid items={eveningSlots} label="Evening" />
            </ScrollArea>
        </div>
    )
}
