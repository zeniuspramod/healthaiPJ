/**
 * Appointments Page Content (Client Component)
 * Location: apps/hospital/components/opd/scheduling/appointments-page-content.tsx
 *
 * Interactive client component that assembles the scheduling calendar,
 * slot picker, and appointment check-in form into a unified OPD
 * appointments page. Manages state for provider selection, date
 * selection, and slot selection.
 *
 * @module AppointmentsPageContent
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@healthai/ui";
import { CalendarDays, UserCheck, Stethoscope } from "lucide-react";
import { SchedulingCalendar } from "@/components/opd/scheduling/scheduling-calendar";
import { SlotPicker } from "@/components/opd/scheduling/slot-picker";
import { AppointmentCheckInForm } from "@/components/appointments/check-in-form";
import type { SlotResponse } from "@/services/opd/scheduling";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default tab shown on page load */
const DEFAULT_TAB = "calendar";

/** Tab identifiers */
const TAB_CALENDAR = "calendar";
const TAB_CHECKIN = "checkin";

// =============================================================================
// TYPES
// =============================================================================

/** State for the selected slot from the calendar */
interface SelectedSlotState {
  /** Date in YYYY-MM-DD format */
  date: string;
  /** The full slot response object */
  slot: SlotResponse;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * OPD Appointments page interactive content
 *
 * Provides a tabbed interface with:
 * - **Calendar tab**: Provider ID input, weekly scheduling calendar,
 *   and a slot picker that appears when a date/slot is selected.
 * - **Check-In tab**: The existing AppointmentCheckInForm for
 *   walk-in and scheduled patient check-ins.
 *
 * @component
 *
 * @example
 * ```tsx
 * <Suspense fallback={<LoadingSkeleton />}>
 *   <AppointmentsPageContent />
 * </Suspense>
 * ```
 */
export function AppointmentsPageContent(): React.ReactNode {
  const [providerId, setProviderId] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotState | null>(
    null,
  );

  const handleSlotSelect = useCallback((slot: SlotResponse) => {
    const dateStr = formatSlotDate(slot.date);
    setSelectedSlot({ date: dateStr, slot });
  }, []);

  const handleSlotPickerSelect = useCallback((_slot: SlotResponse) => {
    // Future: open a booking dialog with the selected slot pre-filled
  }, []);

  const handleClearSlot = useCallback(() => {
    setSelectedSlot(null);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader />
      <Tabs defaultValue={DEFAULT_TAB}>
        <TabsList>
          <TabsTrigger value={TAB_CALENDAR}>
            <CalendarDays className="h-4 w-4 mr-1.5" />
            Scheduling
          </TabsTrigger>
          <TabsTrigger value={TAB_CHECKIN}>
            <UserCheck className="h-4 w-4 mr-1.5" />
            Check-In
          </TabsTrigger>
        </TabsList>

        <TabsContent value={TAB_CALENDAR} className="mt-4 space-y-4">
          <ProviderInput providerId={providerId} onChange={setProviderId} />
          {providerId.trim() && (
            <SchedulingCalendar
              providerId={providerId.trim()}
              onSlotSelect={handleSlotSelect}
            />
          )}
          {providerId.trim() && selectedSlot && (
            <SlotPickerSection
              providerId={providerId.trim()}
              selectedSlot={selectedSlot}
              onSelect={handleSlotPickerSelect}
              onClear={handleClearSlot}
            />
          )}
        </TabsContent>

        <TabsContent value={TAB_CHECKIN} className="mt-4">
          <AppointmentCheckInForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Page header with title and description
 *
 * @component
 */
function PageHeader(): React.ReactNode {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
        <Stethoscope className="h-6 w-6" />
        OPD Appointments
      </h1>
      <p className="text-sm text-muted-foreground mt-1">
        View doctor schedules, book appointments, and check in patients
      </p>
    </div>
  );
}

/**
 * Provider ID input card for selecting which doctor's schedule to view
 *
 * @component
 * @param props - Current provider ID and change handler
 */
function ProviderInput({
  providerId,
  onChange,
}: {
  providerId: string;
  onChange: (value: string) => void;
}): React.ReactNode {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Select Provider</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="provider-id">Provider ID</Label>
          <Input
            id="provider-id"
            placeholder="Enter doctor/provider ID..."
            value={providerId}
            onChange={(e) => onChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Enter the provider ID to view their appointment schedule
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Slot picker section shown when a slot is selected from the calendar
 *
 * @component
 * @param props - Provider ID, selected slot state, selection and clear handlers
 */
function SlotPickerSection({
  providerId,
  selectedSlot,
  onSelect,
  onClear,
}: {
  providerId: string;
  selectedSlot: SelectedSlotState;
  onSelect: (slot: SlotResponse) => void;
  onClear: () => void;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          Slots for {formatDisplayDate(selectedSlot.date)}
        </p>
        <button
          type="button"
          onClick={onClear}
          className="text-xs text-muted-foreground hover:text-foreground underline"
        >
          Clear selection
        </button>
      </div>
      <SlotPicker
        providerId={providerId}
        date={selectedSlot.date}
        onSelect={onSelect}
      />
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a Date object to YYYY-MM-DD string
 *
 * @param date - Date object or date-like value from slot response
 * @returns Date string in YYYY-MM-DD format
 */
function formatSlotDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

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
