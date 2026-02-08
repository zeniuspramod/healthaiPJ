/**
 * Follow-Up Scheduler Component
 * Location: apps/hospital/components/opd/followup/followup-scheduler.tsx
 *
 * Quick-pick follow-up date picker with preset interval buttons (3 days,
 * 1 week, 2 weeks, 1 month). Uses react-hook-form + zodResolver for
 * validation and the useScheduleFollowUp SWR mutation hook.
 *
 * @module FollowUpScheduler
 *
 * Requirements: 7.1, 7.6
 */

"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Textarea,
} from "@healthai/ui";
import { CalendarPlus } from "lucide-react";
import {
  scheduleFollowUpSchema,
  type ScheduleFollowUp,
} from "@/services/opd/followup";
import { useScheduleFollowUp } from "@/lib/hooks/use-followups";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Quick-pick interval presets for follow-up scheduling */
const QUICK_PICK_INTERVALS = [
  { label: "3 Days", days: 3 },
  { label: "1 Week", days: 7 },
  { label: "2 Weeks", days: 14 },
  { label: "1 Month", days: 30 },
] as const;

/** Milliseconds per day for date arithmetic */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the FollowUpScheduler component */
interface FollowUpSchedulerProps {
  /** ID of the originating appointment to schedule a follow-up for */
  appointmentId: string;
  /** Optional callback invoked after successful scheduling */
  onSuccess?: () => void;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Computes a future date by adding days to today
 *
 * @param days - Number of days to add
 * @returns Future date
 */
function computeFutureDate(days: number): Date {
  return new Date(Date.now() + days * MS_PER_DAY);
}

/**
 * Formats a Date to YYYY-MM-DD string for the date input
 *
 * @param date - Date to format
 * @returns ISO date string (YYYY-MM-DD)
 */
function toDateInputValue(date: Date): string {
  return date.toISOString().split("T")[0];
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Quick-pick interval buttons that auto-set the follow-up date
 *
 * @component
 * @param props - Quick-pick props
 * @param props.onSelect - Callback with the computed future date
 */
function QuickPickButtons({
  onSelect,
}: {
  onSelect: (date: Date) => void;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Quick Pick</Label>
      <div className="flex flex-wrap gap-2">
        {QUICK_PICK_INTERVALS.map((interval) => (
          <Button
            key={interval.label}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelect(computeFutureDate(interval.days))}
          >
            {interval.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Follow-up scheduler with quick-pick date presets and optional reason
 *
 * Provides quick-pick buttons for common follow-up intervals (3 days,
 * 1 week, 2 weeks, 1 month) that auto-calculate the date. Includes
 * a manual date picker and optional reason text area. Uses react-hook-form
 * with zodResolver for validation.
 *
 * @component
 * @param {FollowUpSchedulerProps} props - Component props
 * @param {string} props.appointmentId - Originating appointment ID
 * @param {Function} [props.onSuccess] - Callback after successful scheduling
 *
 * @example
 * ```tsx
 * <FollowUpScheduler
 *   appointmentId="apt_123"
 *   onSuccess={() => mutate()}
 * />
 * ```
 */
export function FollowUpScheduler({
  appointmentId,
  onSuccess,
}: FollowUpSchedulerProps): React.ReactNode {
  const { trigger, isMutating } = useScheduleFollowUp();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ScheduleFollowUp>({
    resolver: zodResolver(scheduleFollowUpSchema) as never,
    defaultValues: {
      appointmentId,
      followUpDate: undefined,
      followUpReason: "",
    },
  });

  const handleQuickPick = useCallback(
    (date: Date) => {
      setValue("followUpDate", date, { shouldValidate: true });
      // Also update the native date input display
      const input = document.querySelector<HTMLInputElement>(
        'input[name="followUpDate"]',
      );
      if (input) input.value = toDateInputValue(date);
    },
    [setValue],
  );

  const onSubmit = useCallback(
    async (data: ScheduleFollowUp) => {
      try {
        await trigger(data);
        reset({ appointmentId, followUpDate: undefined, followUpReason: "" });
        onSuccess?.();
      } catch {
        // Error is handled by SWR mutation state
      }
    },
    [trigger, reset, appointmentId, onSuccess],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarPlus className="h-4 w-4" />
          Schedule Follow-Up
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("appointmentId")} />

          <QuickPickButtons onSelect={handleQuickPick} />

          <div className="space-y-2">
            <Label htmlFor="followUpDate">Follow-Up Date</Label>
            <Input
              id="followUpDate"
              type="date"
              min={toDateInputValue(new Date())}
              {...register("followUpDate", { valueAsDate: true })}
            />
            {errors.followUpDate && (
              <p className="text-xs text-destructive">
                {errors.followUpDate.message ?? "Please select a valid date"}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="followUpReason">Reason (optional)</Label>
            <Textarea
              id="followUpReason"
              placeholder="e.g., Review blood sugar levels"
              rows={2}
              {...register("followUpReason")}
            />
            {errors.followUpReason && (
              <p className="text-xs text-destructive">
                {errors.followUpReason.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isMutating}>
            <CalendarPlus className="h-4 w-4 mr-2" />
            {isMutating ? "Scheduling…" : "Schedule Follow-Up"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
