/**
 * Volume Chart Component
 * Location: apps/hospital/components/opd/analytics/volume-chart.tsx
 *
 * Renders daily patient volume as a responsive CSS bar chart.
 * Displays date labels in DD/MM format (India locale) with count bars
 * scaled relative to the maximum daily count.
 *
 * @module VolumeChart
 *
 * Requirements: 11.2
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { BarChart3 } from "lucide-react";
import type { DailyVolumeItem } from "@/services/opd/analytics";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Minimum bar height percentage to ensure visibility for small counts */
const MIN_BAR_HEIGHT_PERCENT = 4;

/** Full bar height percentage */
const FULL_BAR_HEIGHT_PERCENT = 100;

/** Maximum chart height in pixels */
const CHART_HEIGHT_PX = 240;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the VolumeChart component */
interface VolumeChartProps {
  /** Array of daily volume items with date and count */
  dailyVolume: DailyVolumeItem[];
}

/** Props for a single bar in the chart */
interface VolumeBarProps {
  /** Date for this bar */
  date: Date | string;
  /** Patient count for this day */
  count: number;
  /** Maximum count across all days (for scaling) */
  maxCount: number;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a date to DD/MM display format (India locale)
 *
 * @param date - Date to format
 * @returns Formatted date string (e.g., "15/01")
 *
 * @example
 * ```typescript
 * formatDateLabel(new Date('2026-01-15')) // "15/01"
 * ```
 */
function formatDateLabel(date: Date | string): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

/**
 * Computes the bar height percentage relative to the maximum count
 *
 * @param count - Patient count for this day
 * @param maxCount - Maximum count across all days
 * @returns Height percentage (MIN_BAR_HEIGHT_PERCENT to FULL_BAR_HEIGHT_PERCENT)
 *
 * @example
 * ```typescript
 * computeBarHeight(50, 100) // 50
 * computeBarHeight(0, 100)  // 4 (minimum)
 * ```
 */
function computeBarHeight(count: number, maxCount: number): number {
  if (maxCount === 0) return MIN_BAR_HEIGHT_PERCENT;
  return Math.max(
    (count / maxCount) * FULL_BAR_HEIGHT_PERCENT,
    MIN_BAR_HEIGHT_PERCENT,
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single bar in the volume chart with date label and count tooltip
 *
 * @component
 * @param {VolumeBarProps} props - Bar props
 * @param {Date | string} props.date - Date for this bar
 * @param {number} props.count - Patient count for this day
 * @param {number} props.maxCount - Maximum count across all days
 *
 * @example
 * ```tsx
 * <VolumeBar date={new Date('2026-01-15')} count={42} maxCount={100} />
 * ```
 */
function VolumeBar({ date, count, maxCount }: VolumeBarProps): React.ReactNode {
  const heightPercent = computeBarHeight(count, maxCount);

  return (
    <div
      className="flex flex-1 flex-col items-center gap-1"
      title={`${count} patients`}
    >
      <span className="text-xs font-medium text-foreground">{count}</span>
      <div
        className="w-full min-w-[12px] max-w-[40px] rounded-t bg-primary transition-all"
        style={{
          height: `${(heightPercent / FULL_BAR_HEIGHT_PERCENT) * CHART_HEIGHT_PX}px`,
        }}
      />
      <span className="text-[10px] text-muted-foreground">
        {formatDateLabel(date)}
      </span>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Patient volume trend chart using CSS bars
 *
 * Displays daily patient counts as a responsive bar chart with date labels
 * in DD/MM format. Bars are scaled relative to the maximum daily count.
 * Shows an empty state message when no data is available.
 *
 * @component
 * @param {VolumeChartProps} props - Component props
 * @param {DailyVolumeItem[]} props.dailyVolume - Array of daily volume data
 *
 * @example
 * ```tsx
 * <VolumeChart dailyVolume={[
 *   { date: new Date('2026-01-01'), count: 25 },
 *   { date: new Date('2026-01-02'), count: 30 },
 * ]} />
 * ```
 */
export function VolumeChart({
  dailyVolume,
}: VolumeChartProps): React.ReactNode {
  const maxCount = dailyVolume.reduce(
    (max, item) => Math.max(max, item.count),
    0,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4" />
          Patient Volume Trend
        </CardTitle>
      </CardHeader>
      <CardContent>
        {dailyVolume.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No volume data available for the selected period.
          </p>
        ) : (
          <div className="flex items-end gap-1 overflow-x-auto pb-2">
            {dailyVolume.map((item) => (
              <VolumeBar
                key={String(item.date)}
                date={item.date}
                count={item.count}
                maxCount={maxCount}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
