/**
 * Scheduling Calendar Component
 * Location: apps/hospital/components/opd/scheduling/scheduling-calendar.tsx
 *
 * Weekly calendar view displaying doctor appointment slots color-coded
 * by booking status. Supports prev/next week navigation and slot
 * selection. Uses useAvailableSlots SWR hook for data fetching.
 *
 * Sub-components (WeekGrid, WeekNavigation, StatusLegend, etc.) are
 * extracted to scheduling-calendar-parts.tsx to stay under the
 * 300-line component file limit.
 *
 * @module SchedulingCalendar
 */

"use client";

import { useState, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Calendar } from "lucide-react";
import { useAvailableSlots } from "@/lib/hooks/use-scheduling";
import type { SlotResponse } from "@/services/opd/scheduling";
import {
  DAYS_IN_WEEK,
  MS_PER_DAY,
  getWeekStart,
  toDateString,
  buildWeekDays,
  groupSlotsByDate,
  WeekNavigation,
  WeekGrid,
  StatusLegend,
  CalendarSkeleton,
} from "./scheduling-calendar-parts";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the SchedulingCalendar component */
interface SchedulingCalendarProps {
  /** Provider (doctor) ID to display slots for */
  providerId: string;
  /** Callback when a slot is clicked */
  onSlotSelect?: (slot: SlotResponse) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Weekly scheduling calendar with color-coded appointment slots
 *
 * Displays a 7-day grid (Mon–Sun) with available slots for the given
 * provider. Slots are color-coded: green = available, yellow = partially
 * booked, red = fully booked. Supports prev/next week navigation.
 * Clicking an available or partially booked slot fires onSlotSelect.
 *
 * @component
 * @param {SchedulingCalendarProps} props - Provider ID and slot selection callback
 *
 * @example
 * ```tsx
 * <SchedulingCalendar
 *   providerId="doc_123"
 *   onSlotSelect={(slot) => openBookingDialog(slot)}
 * />
 * ```
 */
export function SchedulingCalendar({
  providerId,
  onSlotSelect,
}: SchedulingCalendarProps): React.ReactNode {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));

  const weekDays = useMemo(() => buildWeekDays(weekStart), [weekStart]);
  const fromDate = toDateString(weekDays[0]);
  const toDate = toDateString(weekDays[DAYS_IN_WEEK - 1]);

  const { data: slots, isLoading } = useAvailableSlots(
    providerId,
    fromDate,
    toDate,
  );

  const slotsByDate = useMemo(() => groupSlotsByDate(slots ?? []), [slots]);

  const providerName = slots?.[0]?.providerName ?? "Provider";
  const departmentId = slots?.[0]?.departmentId;

  const goToPrevWeek = useCallback(() => {
    setWeekStart(
      (prev) => new Date(prev.getTime() - DAYS_IN_WEEK * MS_PER_DAY),
    );
  }, []);

  const goToNextWeek = useCallback(() => {
    setWeekStart(
      (prev) => new Date(prev.getTime() + DAYS_IN_WEEK * MS_PER_DAY),
    );
  }, []);

  const goToToday = useCallback(() => {
    setWeekStart(getWeekStart(new Date()));
  }, []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule — Dr. {providerName}
            </CardTitle>
            {departmentId && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Dept: {departmentId}
              </p>
            )}
          </div>
          <WeekNavigation
            onPrev={goToPrevWeek}
            onNext={goToNextWeek}
            onToday={goToToday}
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && <CalendarSkeleton />}
        {!isLoading && (
          <WeekGrid
            weekDays={weekDays}
            slotsByDate={slotsByDate}
            onSlotSelect={onSlotSelect}
          />
        )}
        <StatusLegend />
      </CardContent>
    </Card>
  );
}
