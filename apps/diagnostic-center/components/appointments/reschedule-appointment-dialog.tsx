"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@healthai/ui";
import { Button, Label } from "@healthai/ui";
import { Calendar as CalendarComponent } from "@healthai/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui";
import { Calendar, RotateCcw, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface RescheduleAppointmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: any;
  onSuccess: () => void;
}

export function RescheduleAppointmentDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: RescheduleAppointmentDialogProps) {
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (date) {
      fetchAvailableSlots();
    }
  }, [date]);

  const fetchAvailableSlots = async () => {
    setLoadingSlots(true);
    try {
      // Format date as YYYY-MM-DD to avoid timezone issues (same as SlotSelection)
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      const res = await fetch(
        `/api/capacity/available?date=${dateStr}&serviceType=${appointment.serviceType}`,
      );
      if (res.ok) {
        const data = await res.json();

        // Filter out past slots if the selected date is today
        const isToday = new Date().toDateString() === date.toDateString();
        if (isToday) {
          const now = new Date();
          const currentHour = now.getHours();
          const currentMinute = now.getMinutes();
          const currentTimeInMinutes = currentHour * 60 + currentMinute;

          const filteredSlots = data.filter((slot: any) => {
            // Parse slot start time (e.g., "09:00" or "14:30")
            const [slotHour, slotMinute] = slot.startTime
              .split(":")
              .map(Number);
            const slotTimeInMinutes = slotHour * 60 + slotMinute;

            // Only show slots that are at least 30 minutes in the future
            return slotTimeInMinutes > currentTimeInMinutes + 30;
          });

          setAvailableSlots(filteredSlots);
        } else {
          setAvailableSlots(data);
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
      setLoadingSlots(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedSlot) {
      toast.error("Please select a time slot");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/appointments/${appointment.id}/reschedule`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newCapacityBlockId: selectedSlot.capacityBlockId || selectedSlot.id,
            newDate: date.toISOString(),
            newTime: selectedSlot.startTime,
          }),
        },
      );

      if (res.ok) {
        toast.success("Appointment rescheduled");
        onSuccess();
        onOpenChange(false);
        setSelectedSlot(null);
      } else {
        const errorData = await res
          .json()
          .catch(() => ({ error: "Unknown error" }));
        toast.error(errorData.error || "Failed to reschedule appointment");
      }
    } catch (error) {
      console.error("Reschedule error:", error);
      toast.error("Failed to reschedule appointment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5" />
            Reschedule Appointment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-3 bg-muted rounded-lg text-sm">
            <p>
              <strong>Patient:</strong> {appointment.patient.firstName}{" "}
              {appointment.patient.lastName}
            </p>
            <p>
              <strong>Current:</strong>{" "}
              {format(new Date(appointment.appointmentDate), "MMM d, yyyy")} at{" "}
              {appointment.appointmentTime}
            </p>
          </div>

          <div className="space-y-2">
            <Label>New Date</Label>
            <Popover modal={true}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground",
                  )}
                >
                  <Calendar className="mr-2 h-4 w-4" />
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
                  onSelect={(d) => d && setDate(d)}
                  disabled={(date) =>
                    date < new Date(new Date().setHours(0, 0, 0, 0))
                  }
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>Available Time Slots</Label>
            {loadingSlots ? (
              <div className="grid grid-cols-4 gap-2">
                {Array(8)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="h-10 bg-muted rounded animate-pulse"
                    />
                  ))}
              </div>
            ) : availableSlots.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No available slots for this date
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                {availableSlots.map((slot) => (
                  <Button
                    key={slot.id}
                    variant={
                      selectedSlot?.id === slot.id ? "default" : "outline"
                    }
                    size="sm"
                    onClick={() => setSelectedSlot(slot)}
                    disabled={!slot.available}
                    className="text-xs"
                  >
                    {slot.startTime}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleReschedule}
            disabled={loading || !selectedSlot}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reschedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
