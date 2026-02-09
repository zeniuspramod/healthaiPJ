/**
 * Scheduling Calendar Sub-Components
 * Location: apps/hospital/components/opd/scheduling/scheduling-calendar-parts.tsx
 *
 * Extracted sub-components for the scheduling calendar: week grid,
 * day columns, slot chips, navigation, legend, and skeleton.
 * Keeps the main scheduling-calendar.tsx under the 300-line limit.
 *
 * @module SchedulingCalendarParts
 */

"use client";

import { useCallback } from "react";
import { Button, Skeleton } from "@healthai/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SlotResponse } from "@/services/opd/scheduling";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Number of days in a week */
export const DAYS_IN_WEEK = 7;

/** Milliseconds in one day */
export const MS_PER_DAY = 86_400_000;

/** Short day-of-week labels */
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Background color classes for slot statuses */
const STATUS_COLORS: Record<string, string> = {
  available: "bg-green-100 text-green-800 hover:bg-green-200 border-green-300",
  partially_booked:
    "bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-yellow-300",
  fully_booked: "bg-red-100 text-red-700 border-red-300 opacity-60",
};

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Returns the Monday of the week containing the given date
 *
 * @param date - Reference date
 * @returns Date object set to Monday 00:00:00
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Formats a Date to YYYY-MM-DD string
 *
 * @param date - Date to format
 * @returns ISO date string (date portion only)
 */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Formats a Date to DD/MM display string
 *
 * @param date - Date to format
 * @returns Short date string
 */
function toShortDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${d}/${m}`;
}

/**
 * Generates an array of 7 dates starting from the given Monday
 *
 * @param weekStart - Monday date
 * @returns Array of 7 Date objects (Mon–Sun)
 */
export function buildWeekDays(weekStart: Date): Date[] {
  return Array.from({ length: DAYS_IN_WEEK }, (_, i) => {
    return new Date(weekStart.getTime() + i * MS_PER_DAY);
  });
}

/**
 * Groups slots by their date string key
 *
 * @param slots - Flat array of slot responses
 * @returns Map of date string → slots for that date
 */
export function groupSlotsByDate(
  slots: SlotResponse[],
): Map<string, SlotResponse[]> {
  const map = new Map<string, SlotResponse[]>();
  for (const slot of slots) {
    const key = toDateString(new Date(slot.date));
    const existing = map.get(key) ?? [];
    existing.push(slot);
    map.set(key, existing);
  }
  return map;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Prev / Today / Next week navigation buttons
 *
 * @component
 * @param props - Navigation callbacks
 */
export function WeekNavigation({
  onPrev,
  onNext,
  onToday,
}: {
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}): React.ReactNode {
  return (
    <div className="flex items-center gap-1">
      <Button variant="outline" size="icon" onClick={onPrev}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <Button variant="outline" size="sm" onClick={onToday}>
        Today
      </Button>
      <Button variant="outline" size="icon" onClick={onNext}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * 7-column week grid with day headers and slot lists
 *
 * @component
 * @param props - Week days, grouped slots, and selection callback
 */
export function WeekGrid({
  weekDays,
  slotsByDate,
  onSlotSelect,
}: {
  weekDays: Date[];
  slotsByDate: Map<string, SlotResponse[]>;
  onSlotSelect?: (slot: SlotResponse) => void;
}): React.ReactNode {
  return (
    <div className="grid grid-cols-7 gap-1">
      {weekDays.map((day) => {
        const key = toDateString(day);
        const daySlots = slotsByDate.get(key) ?? [];
        const isToday = toDateString(new Date()) === key;

        return (
          <DayColumn
            key={key}
            date={day}
            slots={daySlots}
            isToday={isToday}
            onSlotSelect={onSlotSelect}
          />
        );
      })}
    </div>
  );
}

/**
 * Single day column with header and slot buttons
 *
 * @component
 * @param props - Date, slots for the day, today flag, and selection callback
 */
function DayColumn({
  date,
  slots,
  isToday,
  onSlotSelect,
}: {
  date: Date;
  slots: SlotResponse[];
  isToday: boolean;
  onSlotSelect?: (slot: SlotResponse) => void;
}): React.ReactNode {
  return (
    <div className="min-h-[120px]">
      <div
        className={`text-center text-xs font-medium py-1.5 rounded-t-md ${
          isToday
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        }`}
      >
        <div>{DAY_LABELS[date.getDay()]}</div>
        <div className="font-semibold">{toShortDate(date)}</div>
      </div>
      <div className="space-y-1 p-1">
        {slots.length === 0 && (
          <p className="text-[10px] text-muted-foreground text-center py-2">
            —
          </p>
        )}
        {slots.map((slot) => (
          <SlotChip
            key={`${slot.startTime}-${slot.endTime}`}
            slot={slot}
            onSelect={onSlotSelect}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Color-coded slot chip within a day column
 *
 * @component
 * @param props - Slot data and optional selection callback
 */
function SlotChip({
  slot,
  onSelect,
}: {
  slot: SlotResponse;
  onSelect?: (slot: SlotResponse) => void;
}): React.ReactNode {
  const isFull = slot.status === "fully_booked";
  const colorClass = STATUS_COLORS[slot.status] ?? "";

  const handleClick = useCallback(() => {
    if (!isFull && onSelect) onSelect(slot);
  }, [isFull, onSelect, slot]);

  return (
    <button
      type="button"
      disabled={isFull}
      onClick={handleClick}
      className={`w-full text-left text-[10px] leading-tight rounded border px-1.5 py-1 transition-colors ${colorClass} ${
        isFull ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <div className="font-medium">
        {slot.startTime}–{slot.endTime}
      </div>
      <div>
        {slot.availableSlots}/{slot.totalSlots} open
      </div>
    </button>
  );
}

/**
 * Color legend explaining slot status colors
 *
 * @component
 */
export function StatusLegend(): React.ReactNode {
  return (
    <div className="flex items-center gap-4 mt-4 pt-3 border-t">
      <LegendItem color="bg-green-200" label="Available" />
      <LegendItem color="bg-yellow-200" label="Partially Booked" />
      <LegendItem color="bg-red-200" label="Fully Booked" />
    </div>
  );
}

/**
 * Single legend item with color swatch and label
 *
 * @component
 * @param props - Color class and label text
 */
function LegendItem({
  color,
  label,
}: {
  color: string;
  label: string;
}): React.ReactNode {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={`inline-block h-3 w-3 rounded ${color}`} />
      {label}
    </div>
  );
}

/**
 * Loading skeleton for the calendar grid
 *
 * @component
 */
export function CalendarSkeleton(): React.ReactNode {
  return (
    <div className="grid grid-cols-7 gap-1">
      {Array.from({ length: DAYS_IN_WEEK }).map((_, i) => (
        <div key={i} className="space-y-1">
          <Skeleton className="h-10 w-full rounded-t-md" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
    </div>
  );
}
