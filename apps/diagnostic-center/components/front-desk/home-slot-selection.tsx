"use client";

import { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Clock, Loader2 } from "lucide-react";
import { Button, Calendar as CalendarComponent } from "@healthai/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Badge } from "@healthai/ui";

interface HomeCollectionSlot {
  id: string;
  areaCode: string;
  areaName: string;
  timeWindow: string;
  maxCollections: number;
  bookedCount: number;
  availableSlots: number;
  isAvailable: boolean;
}

interface HomeSlotSelectionProps {
  pincode: string;
  onSlotSelect: (slot: {
    date: Date;
    slotId: string;
    timeWindow: string;
  }) => void;
}

export function HomeSlotSelection({
  pincode,
  onSlotSelect,
}: HomeSlotSelectionProps) {
  const [date, setDate] = useState<Date>(new Date());
  const [slots, setSlots] = useState<HomeCollectionSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Fetch slots when date or pincode changes
  useEffect(() => {
    const fetchSlots = async () => {
      if (!pincode) return;

      setLoading(true);
      try {
        const res = await fetch("/api/home-collection/check-availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pincode,
            date: date.toISOString(),
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const fetchedSlots = data.slots || [];

          // Filter out past time windows if the selected date is today
          const isToday = new Date().toDateString() === date.toDateString();
          if (isToday) {
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            const currentTimeInMinutes = currentHour * 60 + currentMinute;

            const filteredSlots = fetchedSlots.filter(
              (slot: HomeCollectionSlot) => {
                // Parse time window end time (e.g., "09:00-11:00" -> check end time "11:00")
                const timeWindowParts = slot.timeWindow.split("-");
                if (timeWindowParts.length === 2) {
                  const endTime = timeWindowParts[1].trim();
                  const [endHour, endMinute] = endTime.split(":").map(Number);
                  const endTimeInMinutes = endHour * 60 + endMinute;

                  // Only show slots where the end time is at least 1 hour in the future
                  return endTimeInMinutes > currentTimeInMinutes + 60;
                }
                return true; // Keep slot if we can't parse the time window
              },
            );

            setSlots(filteredSlots);

            if (filteredSlots.length === 0 && fetchedSlots.length > 0) {
              toast.info(
                "No available slots remaining for today. Please select a future date.",
              );
            }
          } else {
            setSlots(fetchedSlots);
          }

          if (!data.available && fetchedSlots.length === 0) {
            toast.info("No slots available for this date/area");
          }
        } else {
          toast.error("Failed to check availability");
        }
      } catch (error) {
        console.error("Error fetching home slots:", error);
        toast.error("Failed to load available slots");
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [date, pincode]);

  const handleSelect = (slot: HomeCollectionSlot) => {
    setSelectedSlotId(slot.id);
    onSlotSelect({
      date,
      slotId: slot.id,
      timeWindow: slot.timeWindow,
    });
  };

  const handleDateSelect = (newDate: Date | undefined) => {
    if (newDate) {
      setDate(newDate);
      setCalendarOpen(false);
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

        <div className="text-sm text-muted-foreground">
          Area Code:{" "}
          <span className="font-medium text-foreground">{pincode}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {loading ? (
          Array(4)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="h-16 bg-muted rounded animate-pulse" />
            ))
        ) : slots.length === 0 ? (
          <div className="col-span-full text-center py-8 text-muted-foreground border rounded-lg border-dashed">
            <p>No home collection slots found</p>
            <p className="text-xs mt-1">
              Try changing the date or verify the pincode
            </p>
          </div>
        ) : (
          slots.map((slot) => {
            const isSelected = selectedSlotId === slot.id;

            return (
              <div
                key={slot.id}
                onClick={() => slot.isAvailable && handleSelect(slot)}
                className={cn(
                  "border rounded-lg p-3 cursor-pointer transition-all relative",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-md"
                    : slot.isAvailable
                      ? "hover:bg-muted bg-background"
                      : "bg-muted/50 text-muted-foreground opacity-60 cursor-not-allowed",
                )}
              >
                <div className="flex justify-between items-start mb-1">
                  <div className="font-semibold flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {slot.timeWindow}
                  </div>
                  {slot.isAvailable ? (
                    <Badge
                      variant="secondary"
                      className="text-[10px] h-5 px-1 bg-background/50"
                    >
                      {slot.availableSlots} left
                    </Badge>
                  ) : (
                    <Badge
                      variant="destructive"
                      className="text-[10px] h-5 px-1"
                    >
                      Full
                    </Badge>
                  )}
                </div>
                <div className="text-xs opacity-80 truncate">
                  {slot.areaName}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
