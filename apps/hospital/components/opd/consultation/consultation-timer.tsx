/**
 * Consultation Timer
 * Location: apps/hospital/components/opd/consultation/consultation-timer.tsx
 *
 * Displays elapsed time since the consultation started. Updates every
 * second using setInterval. Shows in MM:SS format as a non-intrusive
 * Badge display.
 *
 * @module ConsultationTimer
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { Badge } from "@healthai/ui";
import { Clock } from "lucide-react";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Timer update interval in milliseconds */
const TIMER_INTERVAL_MS = 1000;

/** Seconds per minute for time formatting */
const SECONDS_PER_MINUTE = 60;

/** Pad length for time display (e.g., "05") */
const TIME_PAD_LENGTH = 2;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the ConsultationTimer component */
interface ConsultationTimerProps {
  /** ISO date string or Date when the consultation started */
  startedAt: string | Date;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Calculates elapsed seconds from a start time to now
 *
 * @param startedAt - Start time as ISO string or Date
 * @returns Elapsed seconds (minimum 0)
 *
 * @example
 * ```typescript
 * const elapsed = getElapsedSeconds('2024-01-01T10:00:00Z')
 * ```
 */
function getElapsedSeconds(startedAt: string | Date): number {
  const start = new Date(startedAt).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / TIMER_INTERVAL_MS));
}

/**
 * Formats seconds into MM:SS display string
 *
 * @param totalSeconds - Total elapsed seconds
 * @returns Formatted time string (e.g., "05:32")
 *
 * @example
 * ```typescript
 * formatElapsedTime(332) // "05:32"
 * formatElapsedTime(60)  // "01:00"
 * ```
 */
function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  const mm = String(minutes).padStart(TIME_PAD_LENGTH, "0");
  const ss = String(seconds).padStart(TIME_PAD_LENGTH, "0");
  return `${mm}:${ss}`;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Consultation elapsed time display
 *
 * Shows a live-updating timer since the consultation started.
 * Renders as a small Badge with a clock icon and MM:SS format.
 * Helps doctors manage their consultation pace.
 *
 * @component
 * @param {ConsultationTimerProps} props - Component props
 * @param {string | Date} props.startedAt - When the consultation started
 *
 * @example
 * ```tsx
 * <ConsultationTimer startedAt={consultation.createdAt} />
 * ```
 */
export function ConsultationTimer({
  startedAt,
}: ConsultationTimerProps): React.ReactNode {
  const [elapsed, setElapsed] = useState(() => getElapsedSeconds(startedAt));

  const tick = useCallback(() => {
    setElapsed(getElapsedSeconds(startedAt));
  }, [startedAt]);

  useEffect(() => {
    const interval = setInterval(tick, TIMER_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [tick]);

  return (
    <Badge
      variant="outline"
      className="flex items-center gap-1.5 text-sm font-mono"
    >
      <Clock className="h-3.5 w-3.5" />
      {formatElapsedTime(elapsed)}
    </Badge>
  );
}
