/**
 * Wait Time Chart Component
 * Location: apps/hospital/components/opd/analytics/wait-time-chart.tsx
 *
 * Renders wait time statistics (average, median, p95) as summary metric
 * cards with labels and values in minutes. Provides a clear visual
 * overview of patient wait time distribution.
 *
 * @module WaitTimeChart
 *
 * Requirements: 11.3
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Clock } from "lucide-react";
import type { WaitTimeStats } from "@/services/opd/analytics";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Label for the "no data" placeholder */
const NO_DATA_LABEL = "—";

/** Unit suffix for wait time values */
const MINUTES_SUFFIX = "min";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the WaitTimeChart component */
interface WaitTimeChartProps {
  /** Wait time statistics with average, median, and p95 values */
  waitTimeStats: WaitTimeStats;
}

/** Configuration for a single wait time metric card */
interface MetricConfig {
  /** Display label for the metric */
  label: string;
  /** Description of what the metric represents */
  description: string;
  /** Value to display (nullable) */
  value: number | null;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a wait time value for display with unit suffix
 *
 * @param value - Wait time in minutes, or null if no data
 * @returns Formatted string (e.g., "12.5 min") or placeholder
 *
 * @example
 * ```typescript
 * formatWaitTime(12.5) // "12.5 min"
 * formatWaitTime(null)  // "—"
 * ```
 */
function formatWaitTime(value: number | null): string {
  if (value === null) return NO_DATA_LABEL;
  return `${value} ${MINUTES_SUFFIX}`;
}

/**
 * Builds the array of metric configurations from wait time stats
 *
 * @param stats - Wait time statistics object
 * @returns Array of metric configs for rendering
 */
function buildMetricConfigs(stats: WaitTimeStats): MetricConfig[] {
  return [
    {
      label: "Average",
      description: "Mean wait time across all patients",
      value: stats.average,
    },
    {
      label: "Median",
      description: "Middle value — 50% waited less",
      value: stats.median,
    },
    {
      label: "95th Percentile",
      description: "95% of patients waited less than this",
      value: stats.p95,
    },
  ];
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single wait time metric card with label, value, and description
 *
 * @component
 * @param {MetricConfig} props - Metric configuration
 * @param {string} props.label - Display label
 * @param {string} props.description - Metric description
 * @param {number | null} props.value - Wait time value in minutes
 *
 * @example
 * ```tsx
 * <WaitTimeMetric label="Average" description="Mean wait time" value={12.5} />
 * ```
 */
function WaitTimeMetric({
  label,
  description,
  value,
}: MetricConfig): React.ReactNode {
  return (
    <div className="flex flex-col items-center rounded-lg border p-4 text-center">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground">
        {formatWaitTime(value)}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{description}</p>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Wait time analytics display with average, median, and p95 metrics
 *
 * Renders three metric cards showing key wait time statistics.
 * Values are displayed in minutes with descriptive labels.
 * Shows placeholder dashes when data is unavailable.
 *
 * @component
 * @param {WaitTimeChartProps} props - Component props
 * @param {WaitTimeStats} props.waitTimeStats - Wait time statistics
 *
 * @example
 * ```tsx
 * <WaitTimeChart waitTimeStats={{ average: 12.5, median: 10.0, p95: 28.0 }} />
 * ```
 */
export function WaitTimeChart({
  waitTimeStats,
}: WaitTimeChartProps): React.ReactNode {
  const metrics = buildMetricConfigs(waitTimeStats);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock className="h-4 w-4" />
          Wait Time Analytics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {metrics.map((metric) => (
            <WaitTimeMetric key={metric.label} {...metric} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
