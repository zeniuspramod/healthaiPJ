/**
 * Scheduling Helpers
 * Location: apps/hospital/services/opd/scheduling/scheduling.helpers.ts
 *
 * Pure utility functions for OPD scheduling: time parsing, slot generation,
 * date enumeration, and slot status computation. Extracted from the service
 * to keep file sizes under the 300-line limit.
 *
 * @module SchedulingHelpers
 */

import type { OpdShiftRecord } from "./scheduling.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Minutes in one hour */
const MINUTES_PER_HOUR = 60;

/** Day-of-week names matching JS Date.getUTCDay() index (0=Sunday) */
const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Parsed time representation in minutes since midnight */
export interface ParsedTime {
  hours: number;
  minutes: number;
  totalMinutes: number;
}

/** Generated time slot before availability enrichment */
export interface RawSlot {
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
}

// =============================================================================
// TIME PARSING
// =============================================================================

/**
 * Parses an HH:MM string into hours, minutes, and total minutes
 *
 * @param time - Time string in HH:MM format
 * @returns Parsed time with hours, minutes, and totalMinutes
 *
 * @example
 * ```typescript
 * parseTime("09:30") // { hours: 9, minutes: 30, totalMinutes: 570 }
 * ```
 */
export function parseTime(time: string): ParsedTime {
  const [hours, minutes] = time.split(":").map(Number);
  return {
    hours: hours ?? 0,
    minutes: minutes ?? 0,
    totalMinutes: (hours ?? 0) * MINUTES_PER_HOUR + (minutes ?? 0),
  };
}

/**
 * Formats total minutes since midnight back to HH:MM string
 *
 * @param totalMinutes - Minutes since midnight
 * @returns Formatted HH:MM string
 *
 * @example
 * ```typescript
 * formatTime(570) // "09:30"
 * ```
 */
export function formatTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const m = totalMinutes % MINUTES_PER_HOUR;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Builds a UTC Date from a calendar date and HH:MM time string
 *
 * @param date - Calendar date
 * @param time - Time in HH:MM format
 * @returns Date with UTC hours/minutes set
 *
 * @example
 * ```typescript
 * buildDateTime(new Date('2026-03-15'), '10:30')
 * ```
 */
export function buildDateTime(date: Date, time: string): Date {
  const { hours, minutes } = parseTime(time);
  const result = new Date(date);
  result.setUTCHours(hours, minutes, 0, 0);
  return result;
}

// =============================================================================
// SLOT GENERATION
// =============================================================================

/**
 * Checks whether a time slot overlaps with a break window
 *
 * @param slotStart - Slot start in total minutes
 * @param slotEnd - Slot end in total minutes
 * @param breakStart - Break start in total minutes
 * @param breakEnd - Break end in total minutes
 * @returns True if the slot overlaps the break window
 */
function overlapsBreak(
  slotStart: number,
  slotEnd: number,
  breakStart: number,
  breakEnd: number,
): boolean {
  return slotStart < breakEnd && slotEnd > breakStart;
}

/**
 * Generates raw time slots from a shift's time range and consultation params
 *
 * Divides the shift window into consecutive slots of (duration + buffer)
 * minutes, excluding any slots that overlap the break window.
 *
 * @param shift - OPD shift record with scheduling parameters
 * @returns Array of raw time slots with start/end times
 *
 * @example
 * ```typescript
 * const slots = generateTimeSlots(shift)
 * // [{ startTime: "09:00", endTime: "09:20", ... }, ...]
 * ```
 */
export function generateTimeSlots(shift: OpdShiftRecord): RawSlot[] {
  const shiftStart = parseTime(shift.startTime).totalMinutes;
  const shiftEnd = parseTime(shift.endTime).totalMinutes;
  const slotLength = shift.consultationDuration + shift.bufferTime;

  const breakStart = shift.breakStartTime
    ? parseTime(shift.breakStartTime).totalMinutes
    : null;
  const breakEnd = shift.breakEndTime
    ? parseTime(shift.breakEndTime).totalMinutes
    : null;

  const slots: RawSlot[] = [];
  let cursor = shiftStart;

  while (cursor + shift.consultationDuration <= shiftEnd) {
    const slotEnd = cursor + shift.consultationDuration;

    const isInBreak =
      breakStart !== null &&
      breakEnd !== null &&
      overlapsBreak(cursor, slotEnd, breakStart, breakEnd);

    if (!isInBreak) {
      slots.push({
        startTime: formatTime(cursor),
        endTime: formatTime(slotEnd),
        startMinutes: cursor,
        endMinutes: slotEnd,
      });
    }

    cursor += slotLength;
  }

  return slots;
}

// =============================================================================
// DATE UTILITIES
// =============================================================================

/**
 * Checks whether a date is in the past (before today UTC)
 *
 * @param date - Date to check
 * @returns True if the date is before today
 *
 * @example
 * ```typescript
 * isDateInPast(new Date('2020-01-01')) // true
 * ```
 */
export function isDateInPast(date: Date): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setUTCHours(0, 0, 0, 0);
  return target < today;
}

/**
 * Gets the lowercase day-of-week name for a date (UTC)
 *
 * @param date - Date to get day name for
 * @returns Lowercase day name (e.g., "monday")
 *
 * @example
 * ```typescript
 * getDayName(new Date('2026-03-16')) // "monday"
 * ```
 */
export function getDayName(date: Date): string {
  return DAY_NAMES[date.getUTCDay()] ?? "sunday";
}

/**
 * Enumerates all dates in a range (inclusive, UTC midnight)
 *
 * @param from - Start date
 * @param to - End date
 * @returns Array of dates from start to end
 *
 * @example
 * ```typescript
 * enumerateDates(new Date('2026-03-15'), new Date('2026-03-17'))
 * // [Date(15), Date(16), Date(17)]
 * ```
 */
export function enumerateDates(from: Date, to: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(from);
  current.setUTCHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setUTCHours(0, 0, 0, 0);

  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

// =============================================================================
// SLOT STATUS
// =============================================================================

/**
 * Determines slot status from booked and total counts
 *
 * @param bookedSlots - Number of booked appointments
 * @param totalSlots - Maximum patient capacity
 * @returns Slot availability status string
 *
 * @example
 * ```typescript
 * computeSlotStatus(0, 5)  // "available"
 * computeSlotStatus(3, 5)  // "partially_booked"
 * computeSlotStatus(5, 5)  // "fully_booked"
 * ```
 */
export function computeSlotStatus(
  bookedSlots: number,
  totalSlots: number,
): "available" | "partially_booked" | "fully_booked" {
  if (bookedSlots >= totalSlots) return "fully_booked";
  if (bookedSlots > 0) return "partially_booked";
  return "available";
}
