/**
 * Slot Picker Component
 * Location: apps/hospital/components/opd/scheduling/slot-picker.tsx
 *
 * Displays available appointment slots for a single date as clickable
 * cards. Each card shows the time range, available count, and status
 * badge. Fully booked slots are disabled. Used by the scheduling
 * calendar and booking flows to let receptionists pick a slot.
 *
 * @module SlotPicker
 */

"use client";

import { useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Skeleton,
} from "@healthai/ui";
import { Clock, Users } from "lucide-react";
import { useAvailableSlots } from "@/lib/hooks/use-scheduling";
import type { SlotResponse } from "@/services/opd/scheduling";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Badge variant mapping for slot statuses */
const STATUS_BADGE_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive"
> = {
  available: "default",
  partially_booked: "secondary",
  fully_booked: "destructive",
};

/** Human-readable labels for slot statuses */
const STATUS_LABELS: Record<string, string> = {
  available: "Available",
  partially_booked: "Partial",
  fully_booked: "Full",
};

/** Number of skeleton cards to show while loading */
const SKELETON_COUNT = 4;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the SlotPicker component */
interface SlotPickerProps {
  /** Provider (doctor) ID to fetch slots for */
  providerId: string;
  /** Date in YYYY-MM-DD format to show slots for */
  date: string;
  /** Callback when a slot is selected */
  onSelect: (slot: SlotResponse) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Available slot selection for a single date
 *
 * Fetches slots for the given provider and date, then renders each
 * slot as a clickable card showing time, capacity, and status.
 * Fully booked slots are visually disabled and non-clickable.
 *
 * @component
 * @param {SlotPickerProps} props - Provider ID, date, and selection callback
 *
 * @example
 * ```tsx
 * <SlotPicker
 *   providerId="doc_123"
 *   date="2025-03-15"
 *   onSelect={(slot) => console.log(slot.startTime)}
 * />
 * ```
 */
export function SlotPicker({
  providerId,
  date,
  onSelect,
}: SlotPickerProps): React.ReactNode {
  const { data: slots, isLoading } = useAvailableSlots(providerId, date, date);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Available Slots — {formatDisplayDate(date)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <SlotsSkeleton />}
        {!isLoading && (!slots || slots.length === 0) && <EmptyState />}
        {!isLoading && slots && slots.length > 0 && (
          <SlotGrid slots={slots} onSelect={onSelect} />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Grid of slot cards
 *
 * @component
 * @param props - Slots array and selection callback
 */
function SlotGrid({
  slots,
  onSelect,
}: {
  slots: SlotResponse[];
  onSelect: (slot: SlotResponse) => void;
}): React.ReactNode {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {slots.map((slot) => (
        <SlotCard
          key={`${slot.startTime}-${slot.endTime}`}
          slot={slot}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

/**
 * Individual slot card with time, capacity, and status
 *
 * @component
 * @param props - Slot data and selection callback
 */
function SlotCard({
  slot,
  onSelect,
}: {
  slot: SlotResponse;
  onSelect: (slot: SlotResponse) => void;
}): React.ReactNode {
  const isFull = slot.status === "fully_booked";

  const handleClick = useCallback(() => {
    if (!isFull) onSelect(slot);
  }, [isFull, onSelect, slot]);

  return (
    <Button
      variant="outline"
      className={`h-auto flex flex-col items-start p-3 gap-1.5 ${
        isFull ? "opacity-50 cursor-not-allowed" : "hover:border-primary"
      }`}
      disabled={isFull}
      onClick={handleClick}
    >
      <span className="text-sm font-semibold">
        {slot.startTime} – {slot.endTime}
      </span>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Users className="h-3 w-3" />
        <span>
          {slot.availableSlots}/{slot.totalSlots}
        </span>
      </div>
      <Badge
        variant={STATUS_BADGE_VARIANT[slot.status] ?? "secondary"}
        className="text-[10px] px-1.5 py-0"
      >
        {STATUS_LABELS[slot.status] ?? slot.status}
      </Badge>
    </Button>
  );
}

/**
 * Loading skeleton for the slot grid
 *
 * @component
 */
function SlotsSkeleton(): React.ReactNode {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-md" />
      ))}
    </div>
  );
}

/**
 * Empty state when no slots are available
 *
 * @component
 */
function EmptyState(): React.ReactNode {
  return (
    <p className="text-sm text-muted-foreground text-center py-6">
      No slots available for this date
    </p>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a YYYY-MM-DD date string to DD/MM/YYYY for display
 *
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns Formatted date string in DD/MM/YYYY format
 */
function formatDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}
