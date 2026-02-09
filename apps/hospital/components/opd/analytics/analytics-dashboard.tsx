/**
 * Analytics Dashboard Component
 * Location: apps/hospital/components/opd/analytics/analytics-dashboard.tsx
 *
 * Main analytics view with date range picker, summary cards, department
 * distribution, provider utilization, and embedded volume/wait-time charts.
 * Uses the useOpdAnalytics hook for data fetching with SWR.
 *
 * @module AnalyticsDashboard
 *
 * Requirements: 11.1, 11.2, 11.3
 */

"use client";

import { useState } from "react";
import { useOpdAnalytics } from "@/lib/hooks/use-opd-analytics";
import { VolumeChart } from "./volume-chart";
import { WaitTimeChart } from "./wait-time-chart";
import { SummaryRow, DepartmentTable, ProviderTable } from "./analytics-panels";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default date range: last 30 days */
const DEFAULT_RANGE_DAYS = 30;

/** Milliseconds per day for date arithmetic */
const MS_PER_DAY = 86_400_000;

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Computes the default "from" date (30 days ago, start of day)
 *
 * @returns Date object set to 30 days ago at midnight
 */
function defaultFromDate(): Date {
  const d = new Date();
  d.setTime(d.getTime() - DEFAULT_RANGE_DAYS * MS_PER_DAY);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Computes the default "to" date (today, end of day)
 *
 * @returns Date object set to today at 23:59:59
 */
function defaultToDate(): Date {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Formats a Date to YYYY-MM-DD for HTML date input value
 *
 * @param date - Date to format
 * @returns ISO date string (e.g., "2026-01-15")
 */
function toInputDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Date range picker with from/to date inputs
 *
 * @component
 * @param props - Picker props
 * @param props.fromDate - Current from date
 * @param props.toDate - Current to date
 * @param props.onFromChange - Callback when from date changes
 * @param props.onToChange - Callback when to date changes
 *
 * @example
 * ```tsx
 * <DateRangePicker
 *   fromDate={from}
 *   toDate={to}
 *   onFromChange={setFrom}
 *   onToChange={setTo}
 * />
 * ```
 */
function DateRangePicker({
  fromDate,
  toDate,
  onFromChange,
  onToChange,
}: {
  fromDate: Date;
  toDate: Date;
  onFromChange: (d: Date) => void;
  onToChange: (d: Date) => void;
}): React.ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm">
        From
        <input
          type="date"
          className="rounded border px-2 py-1 text-sm"
          value={toInputDate(fromDate)}
          onChange={(e) => onFromChange(new Date(e.target.value))}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        To
        <input
          type="date"
          className="rounded border px-2 py-1 text-sm"
          value={toInputDate(toDate)}
          onChange={(e) => onToChange(new Date(e.target.value))}
        />
      </label>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Main OPD analytics dashboard with date range selection and metric panels
 *
 * Displays summary cards (total patients, avg wait, avg consultation, revenue),
 * department distribution, provider utilization, daily volume chart, and
 * wait time statistics. Data is fetched via the useOpdAnalytics SWR hook
 * with configurable date range filters.
 *
 * @component
 *
 * @example
 * ```tsx
 * <AnalyticsDashboard />
 * ```
 */
export function AnalyticsDashboard(): React.ReactNode {
  const [fromDate, setFromDate] = useState<Date>(defaultFromDate);
  const [toDate, setToDate] = useState<Date>(defaultToDate);

  const { data, isLoading, error } = useOpdAnalytics({ fromDate, toDate });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">OPD Analytics</h2>
        <DateRangePicker
          fromDate={fromDate}
          toDate={toDate}
          onFromChange={setFromDate}
          onToChange={setToDate}
        />
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Loading analytics…</p>
      )}

      {error && (
        <p className="text-sm text-destructive">
          Failed to load analytics. Please try again.
        </p>
      )}

      {data && (
        <>
          <SummaryRow data={data} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <VolumeChart dailyVolume={data.dailyVolume} />
            <WaitTimeChart waitTimeStats={data.waitTimeStats} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DepartmentTable items={data.departmentDistribution} />
            <ProviderTable items={data.providerUtilization} />
          </div>
        </>
      )}
    </div>
  );
}
