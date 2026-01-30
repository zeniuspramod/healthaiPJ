/**
 * Utility functions for home collection operations
 *
 * Purpose: Shared helper functions used across home collection services
 *
 * Rules:
 * - All functions are pure (no side effects)
 * - No database access
 * - No external dependencies
 */

// ============================================================================
// CALCULATION UTILITIES
// ============================================================================

/**
 * Calculate booking percentage for a slot
 *
 * @param bookedCount - Number of booked slots
 * @param maxCollections - Maximum capacity
 * @returns Booking percentage (0-100)
 *
 * Example:
 * - calculateBookingPercentage(5, 10) => 50
 * - calculateBookingPercentage(0, 10) => 0
 * - calculateBookingPercentage(5, 0) => 0 (handles division by zero)
 */
export function calculateBookingPercentage(
  bookedCount: number,
  maxCollections: number,
): number {
  return maxCollections > 0 ? (bookedCount / maxCollections) * 100 : 0;
}

/**
 * Calculate estimated route time
 *
 * @param appointmentCount - Number of appointments in route
 * @param minutesPerCollection - Time per collection (default: 30)
 * @param travelTimeMinutes - Travel time between locations (default: 15)
 * @returns Total estimated time in minutes
 *
 * Formula: (appointments × collection_time) + ((appointments - 1) × travel_time)
 *
 * Example:
 * - 3 appointments: (3 × 30) + (2 × 15) = 120 minutes
 */
export function calculateRouteTime(
  appointmentCount: number,
  minutesPerCollection: number = 30,
  travelTimeMinutes: number = 15,
): number {
  if (appointmentCount <= 0) {
    return 0;
  }

  return (
    appointmentCount * minutesPerCollection +
    (appointmentCount - 1) * travelTimeMinutes
  );
}

// ============================================================================
// DATE/TIME UTILITIES
// ============================================================================

/**
 * Normalize date to start of day (00:00:00.000)
 *
 * @param date - Date to normalize
 * @returns New date set to start of day
 *
 * Example:
 * - Input: 2024-01-15 14:30:45
 * - Output: 2024-01-15 00:00:00.000
 */
export function normalizeToStartOfDay(date: Date): Date {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

/**
 * Normalize date to end of day (23:59:59.999)
 *
 * @param date - Date to normalize
 * @returns New date set to end of day
 *
 * Example:
 * - Input: 2024-01-15 14:30:45
 * - Output: 2024-01-15 23:59:59.999
 */
export function normalizeToEndOfDay(date: Date): Date {
  const normalized = new Date(date);
  normalized.setHours(23, 59, 59, 999);
  return normalized;
}

/**
 * Parse time window string to time components
 *
 * @param timeWindow - Time window string (e.g., "09:00-11:00")
 * @returns Object with start and end time components
 *
 * Example:
 * - Input: "09:00-11:00"
 * - Output: { startHours: 9, startMinutes: 0, endHours: 11, endMinutes: 0 }
 */
export function parseTimeWindow(timeWindow: string): {
  startHours: number;
  startMinutes: number;
  endHours: number;
  endMinutes: number;
} {
  const [startStr, endStr] = timeWindow.split("-");
  const [startHours, startMinutes] = startStr.trim().split(":").map(Number);
  const [endHours, endMinutes] = endStr.trim().split(":").map(Number);

  return {
    startHours,
    startMinutes,
    endHours,
    endMinutes,
  };
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

/**
 * Validate state transition for collection status
 *
 * @param currentStatus - Current appointment status
 * @param newStatus - Desired new status
 * @returns Validation result with allowed statuses
 *
 * Valid Transitions:
 * - scheduled → en_route, cancelled
 * - en_route → collected, cancelled
 * - collected → completed, cancelled
 * - completed → (none - terminal state)
 * - cancelled → (none - terminal state)
 *
 * Example:
 * - validateStateTransition("scheduled", "en_route") => { valid: true, allowedStatuses: ["en_route", "cancelled"] }
 * - validateStateTransition("completed", "en_route") => { valid: false, allowedStatuses: [] }
 */
export function validateStateTransition(
  currentStatus: string,
  newStatus: string,
): {
  valid: boolean;
  allowedStatuses: string[];
} {
  const validTransitions: Record<string, string[]> = {
    scheduled: ["en_route", "cancelled"],
    en_route: ["collected", "cancelled"],
    collected: ["completed", "cancelled"],
    completed: [], // Terminal state
    cancelled: [], // Terminal state
  };

  const allowedStatuses = validTransitions[currentStatus] || [];

  return {
    valid: allowedStatuses.includes(newStatus),
    allowedStatuses,
  };
}

/**
 * Generate unique route ID
 *
 * @returns Unique route identifier
 *
 * Format: ROUTE-{timestamp}-{random}
 * Example: ROUTE-1706198400000-A7B3C9D
 */
export function generateRouteId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9).toUpperCase();
  return `ROUTE-${timestamp}-${random}`;
}
