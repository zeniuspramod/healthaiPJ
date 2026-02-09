/**
 * Analytics Helpers — Pure computation utilities for OPD analytics.
 *
 * Provides statistical functions (median, percentile, average),
 * revenue summation, roster time calculations, and time conversion
 * helpers used by the Analytics Service.
 *
 * @module AnalyticsHelpers
 */

import type { QueryAnalytics } from "./analytics.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Milliseconds per minute for time conversions */
export const MS_PER_MINUTE = 60_000;

/** Minutes per hour for roster time calculations */
const MINUTES_PER_HOUR = 60;

/** Percentage multiplier for utilization ratio */
export const PERCENT_MULTIPLIER = 100;

/** Decimal precision multiplier for rounding to 1 decimal place */
const DECIMAL_PRECISION = 10;

/** Index divisor for median calculation (split array in half) */
const MEDIAN_DIVISOR = 2;

/** Percentile value for p95 calculation */
export const P95_PERCENTILE = 0.95;

/** Milliseconds per day for date range calculations */
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;

// =============================================================================
// TYPES
// =============================================================================

/** StaffShift assignment linking a provider to a shift */
export interface StaffShiftRecord {
  staffMemberId: string;
  shift: {
    startTime: string;
    endTime: string;
    duration: number;
    breakStartTime: string | null;
    breakEndTime: string | null;
  };
  effectiveFrom: Date;
  effectiveTo: Date | null;
}

// =============================================================================
// STATISTICAL FUNCTIONS
// =============================================================================

/**
 * Rounds a number to one decimal place.
 *
 * @param value - Number to round
 * @returns Rounded number with one decimal precision
 *
 * @example
 * ```typescript
 * roundToOneDecimal(12.456) // 12.5
 * ```
 */
export function roundToOneDecimal(value: number): number {
  return Math.round(value * DECIMAL_PRECISION) / DECIMAL_PRECISION;
}

/**
 * Computes the median of a sorted numeric array.
 *
 * @param sorted - Pre-sorted array of numbers (ascending)
 * @returns Median value, or null if array is empty
 *
 * @example
 * ```typescript
 * computeMedian([1, 2, 3, 4, 5]) // 3
 * computeMedian([1, 2, 3, 4])    // 2.5
 * ```
 */
export function computeMedian(sorted: number[]): number | null {
  if (sorted.length === 0) return null;

  const mid = Math.floor(sorted.length / MEDIAN_DIVISOR);

  if (sorted.length % MEDIAN_DIVISOR === 0) {
    return roundToOneDecimal(
      (sorted[mid - 1]! + sorted[mid]!) / MEDIAN_DIVISOR,
    );
  }

  return roundToOneDecimal(sorted[mid]!);
}

/**
 * Computes the value at a given percentile from a sorted numeric array.
 *
 * @param sorted - Pre-sorted array of numbers (ascending)
 * @param percentile - Percentile as a decimal (e.g., 0.95 for p95)
 * @returns Value at the given percentile, or null if array is empty
 *
 * @example
 * ```typescript
 * computePercentile([1, 2, 3, ..., 100], 0.95) // 95
 * ```
 */
export function computePercentile(
  sorted: number[],
  percentile: number,
): number | null {
  if (sorted.length === 0) return null;

  const index = Math.ceil(percentile * sorted.length) - 1;
  const clampedIndex = Math.max(0, Math.min(index, sorted.length - 1));

  return roundToOneDecimal(sorted[clampedIndex]!);
}

/**
 * Computes the average of a numeric array.
 *
 * @param values - Array of numbers
 * @returns Average value rounded to one decimal, or null if array is empty
 *
 * @example
 * ```typescript
 * computeAverage([10, 20, 30]) // 20.0
 * ```
 */
export function computeAverage(values: number[]): number | null {
  if (values.length === 0) return null;

  const sum = values.reduce((acc, v) => acc + v, 0);
  return roundToOneDecimal(sum / values.length);
}

// =============================================================================
// REVENUE HELPERS
// =============================================================================

/**
 * Sums the amount field from an array of revenue items.
 *
 * @param items - Array of objects with an amount property
 * @returns Total sum rounded to 2 decimal places
 *
 * @example
 * ```typescript
 * sumRevenue([{ amount: 100.5 }, { amount: 200.3 }]) // 300.8
 * ```
 */
export function sumRevenue(items: { amount: number }[]): number {
  const total = items.reduce((acc, item) => acc + item.amount, 0);
  return Math.round(total * PERCENT_MULTIPLIER) / PERCENT_MULTIPLIER;
}

// =============================================================================
// ROSTER TIME HELPERS
// =============================================================================

/**
 * Computes break duration in minutes from break start/end time strings.
 *
 * @param breakStart - Break start time in "HH:MM" format, or null
 * @param breakEnd - Break end time in "HH:MM" format, or null
 * @returns Break duration in minutes, or 0 if no break defined
 *
 * @example
 * ```typescript
 * computeBreakMinutes("12:00", "12:30") // 30
 * computeBreakMinutes(null, null)       // 0
 * ```
 */
export function computeBreakMinutes(
  breakStart: string | null,
  breakEnd: string | null,
): number {
  if (!breakStart || !breakEnd) return 0;

  const [startH, startM] = breakStart.split(":").map(Number) as [
    number,
    number,
  ];
  const [endH, endM] = breakEnd.split(":").map(Number) as [number, number];

  return endH * MINUTES_PER_HOUR + endM - (startH * MINUTES_PER_HOUR + startM);
}

/**
 * Counts the number of overlapping days between a shift assignment
 * and the analytics query date range.
 *
 * @param assignment - StaffShift record with effective dates
 * @param query - Analytics query with fromDate and toDate
 * @returns Number of overlapping days (inclusive)
 *
 * @example
 * ```typescript
 * countOverlappingDays(assignment, { fromDate: jan1, toDate: jan31 }) // 31
 * ```
 */
export function countOverlappingDays(
  assignment: StaffShiftRecord,
  query: QueryAnalytics,
): number {
  const start =
    assignment.effectiveFrom > query.fromDate
      ? assignment.effectiveFrom
      : query.fromDate;
  const end =
    assignment.effectiveTo && assignment.effectiveTo < query.toDate
      ? assignment.effectiveTo
      : query.toDate;

  if (start > end) return 0;

  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / MS_PER_DAY) + 1;
}

/**
 * Computes available roster minutes for a single shift assignment
 * over the overlapping days within the query range.
 *
 * @param assignment - StaffShift record with shift details
 * @param query - Analytics query with date range
 * @returns Total available minutes for this assignment
 *
 * @example
 * ```typescript
 * computeAssignmentRosterMinutes(assignment, query) // 2400
 * ```
 */
export function computeAssignmentRosterMinutes(
  assignment: StaffShiftRecord,
  query: QueryAnalytics,
): number {
  const days = countOverlappingDays(assignment, query);
  if (days === 0) return 0;

  const shiftMinutes = assignment.shift.duration * MINUTES_PER_HOUR;
  const breakMins = computeBreakMinutes(
    assignment.shift.breakStartTime,
    assignment.shift.breakEndTime,
  );

  return days * (shiftMinutes - breakMins);
}
