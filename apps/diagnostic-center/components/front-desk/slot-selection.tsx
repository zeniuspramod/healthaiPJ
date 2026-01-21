"use client";

import { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  Clock,
  Sun,
  Moon,
  Coffee,
  Loader2,
} from "lucide-react";
import { Button, Calendar as CalendarComponent } from "@healthai/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Slot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
  fastingSupported: boolean;
  capacity?: {
    max: number;
    current: number;
    remaining: number;
  };
  capacityBlockId?: string;
  hourBlock?: string;
}

interface TestItem {
  id: string;
  type: "TEST" | "PACKAGE" | "IMAGING";
  requiresFasting?: boolean;
  morningOnly?: boolean;
}

interface SlotSelectionProps {
  tests: TestItem[]; // Full test objects instead of just IDs
  selectedDate?: Date; // Optional: for controlled date from parent
  onDateChange?: (date: Date) => void; // Optional: notify parent of date changes
  onSlotSelect: (slot: {
    date: Date;
    slotId: string;
    startTime: string;
    capacityBlockId?: string;
  }) => void;
}

export function SlotSelection({
  tests,
  selectedDate,
  onDateChange,
  onSlotSelect,
}: SlotSelectionProps) {
  // Use controlled date if provided, otherwise use internal state
  const [internalDate, setInternalDate] = useState<Date>(new Date());
  const date = selectedDate ?? internalDate;

  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Determine service type from tests
  const determineServiceType = (): "lab" | "imaging" => {
    const hasLab = tests.some((t) => t.type === "TEST" || t.type === "PACKAGE");
    const hasImaging = tests.some((t) => t.type === "IMAGING");

    // If only imaging, return 'imaging'; otherwise default to 'lab'
    if (hasImaging && !hasLab) {
      return "imaging";
    }
    return "lab";
  };

  // Check if any test requires fasting (actual data, not mock)
  const requiresFasting = tests.some((t) => t.requiresFasting === true);

  // Fetch real slots from API
  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        // Format date as YYYY-MM-DD to avoid timezone issues
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        // Determine service type dynamically
        const serviceType = determineServiceType();

        console.info(
          "Fetching slots for date:",
          dateStr,
          "serviceType:",
          serviceType,
        );
        const res = await fetch(
          `/api/capacity/available?date=${dateStr}&serviceType=${serviceType}`,
        );

        if (res.ok) {
          const data = await res.json();
          console.info("Fetched slots:", data);

          // Filter out past slots if the selected date is today
          const isToday = new Date().toDateString() === date.toDateString();
          if (isToday) {
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            const currentTimeInMinutes = currentHour * 60 + currentMinute;

            const filteredSlots = data.filter((slot: Slot) => {
              // Parse slot start time (e.g., "09:00" or "14:30")
              const [slotHour, slotMinute] = slot.startTime
                .split(":")
                .map(Number);
              const slotTimeInMinutes = slotHour * 60 + slotMinute;

              // Only show slots that are at least 30 minutes in the future
              return slotTimeInMinutes > currentTimeInMinutes + 30;
            });

            setSlots(filteredSlots);
          } else {
            setSlots(data);
          }
        } else {
          const errorText = await res.text();
          console.error("Failed to fetch slots:", errorText);
          toast.error("Failed to load available slots");
        }
      } catch (error) {
        console.error("Error fetching slots:", error);
        toast.error("Failed to load available slots");
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [date, tests]);

  const handleSelect = (slot: Slot) => {
    setSelectedSlotId(slot.id);
    onSlotSelect({
      date,
      slotId: slot.id,
      startTime: slot.startTime,
      capacityBlockId: slot.capacityBlockId,
    });
  };

  const handleDateSelect = (newDate: Date | undefined) => {
    if (newDate) {
      // Update internal state if uncontrolled
      if (selectedDate === undefined) {
        setInternalDate(newDate);
      }
      // Notify parent of date change
      onDateChange?.(newDate);
      setCalendarOpen(false); // Close calendar after selection
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Popover
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
          modal={true}
        >
          <PopoverTrigger asChild>
            <Button
              variant={"outline"}
              className={cn(
                "w-[240px] justify-start text-left font-normal",
                !date && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0"
            align="start"
            onOpenAutoFocus={(e: Event) => {
              // Prevent default auto-focus behavior
              e.preventDefault();
              // Manually focus the calendar after a short delay
              setTimeout(() => {
                const target = e.currentTarget as HTMLElement | null;
                if (target) {
                  const calendar = target.querySelector('[role="grid"]');
                  if (calendar) {
                    (calendar as HTMLElement).focus();
                  }
                }
              }, 0);
            }}
          >
            <CalendarComponent
              mode="single"
              selected={date}
              onSelect={handleDateSelect}
              disabled={(date) =>
                date < new Date(new Date().setHours(0, 0, 0, 0))
              }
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
          Array(8)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded animate-pulse" />
            ))
        ) : slots.length === 0 ? (
          <div className="col-span-full text-center py-8 text-muted-foreground">
            <p>No slots available for this date</p>
            <p className="text-xs mt-2">
              Please select a different date or create capacity blocks
            </p>
          </div>
        ) : (
          slots.map((slot) => {
            const isSelected = selectedSlotId === slot.id;
            const isMorning = parseInt(slot.startTime) < 12;
            const isLowCapacity =
              slot.capacity &&
              slot.capacity.remaining <= 3 &&
              slot.capacity.remaining > 0;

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
                      : "bg-muted/50 text-muted-foreground opacity-60 cursor-not-allowed",
                )}
              >
                <div className="text-sm font-semibold flex items-center justify-center gap-1">
                  {isMorning ? (
                    <Sun className="h-3 w-3" />
                  ) : (
                    <Moon className="h-3 w-3" />
                  )}
                  {slot.startTime}
                </div>
                {slot.available && slot.capacity && (
                  <div className="text-[10px] sm:text-xs opacity-80 mt-1">
                    {slot.capacity.remaining}/{slot.capacity.max}
                  </div>
                )}
                {isLowCapacity && (
                  <div className="text-[10px] text-orange-600 font-medium">
                    Only {slot.capacity!.remaining} left
                  </div>
                )}
                {!slot.available && (
                  <div className="text-[10px] sm:text-xs opacity-80 mt-1 font-medium text-destructive">
                    Full
                  </div>
                )}

                {requiresFasting && slot.fastingSupported && (
                  <div
                    className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full m-1"
                    title="Fasting Supported"
                  />
                )}
              </div>
            );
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
          <div className="w-3 h-3 border rounded bg-muted/50" /> Full
        </div>
        {requiresFasting && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-500" /> Fasting Slot
          </div>
        )}
      </div>
    </div>
  );
}
