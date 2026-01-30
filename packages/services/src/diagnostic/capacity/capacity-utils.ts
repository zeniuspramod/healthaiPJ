/**
 * Capacity Utilities
 *
 * Type definitions and helper functions for capacity management
 */

import type { DiagnosticTypes } from "@healthai/database";

export type CapacityBlock = DiagnosticTypes.CapacityBlock;
export type CapacityBlockFromSchema = DiagnosticTypes.CapacityBlock;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Input for creating a single capacity block
 */
export interface CreateCapacityBlockInput {
  serviceType: string;
  date: Date;
  hourBlock: string;
  totalCapacity: number;
  equipmentId?: string;
  roomId?: string;
}

/**
 * Input for updating a capacity block
 */
export interface UpdateCapacityBlockInput {
  totalCapacity?: number;
  availableCapacity?: number;
  scheduledCount?: number;
  walkinCount?: number;
  status?: string;
  blockReason?: string | null;
  isActive?: boolean;
  equipmentId?: string | null;
  roomId?: string | null;
}

/**
 * Filters for querying capacity blocks
 */
export interface CapacityBlockFilters {
  page?: number;
  pageSize?: number;
  date?: string;
  serviceType?: string;
  status?: string;
  isActive?: boolean;
}

/**
 * Paginated response for capacity blocks
 */
export interface PaginatedCapacityBlocks {
  data: CapacityBlock[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
  };
}

/**
 * Input for smart bulk creating capacity blocks with date range
 */
export interface SmartBulkCapacityInput {
  startDate: Date;
  endDate: Date;
  totalCapacity: number;
  serviceType: "both" | "lab" | "imaging";
  startHour: number;
  endHour: number;
  skipHolidays?: boolean;
  adjustForStaff?: boolean;
}

/**
 * Result of smart bulk capacity block creation
 */
export interface SmartBulkCapacityResult {
  success: boolean;
  blocksCreated: number;
  daysProcessed: number;
  daysSkipped: number;
  skippedDays: Array<{ date: string; reason: string }>;
  message: string;
  error?: string;
}

/**
 * Input for creating breaks on capacity blocks
 */
export interface CreateBreaksInput {
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  serviceTypes?: string[];
  reason?: string;
}

/**
 * Result of creating breaks
 */
export interface CreateBreaksResult {
  updated: number;
  blocks: CapacityBlock[];
}

/**
 * Capacity availability information
 */
export interface CapacityAvailability {
  id: string;
  hourBlock: string;
  totalCapacity: number;
  scheduledCount: number;
  walkinCount: number;
  availableCapacity: number;
  isAvailable: boolean;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Format hour as hour block string
 *
 * @param hour - Hour (0-23)
 * @returns Hour block string (e.g., "09:00-10:00")
 */
export function formatHourBlock(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00-${(hour + 1).toString().padStart(2, "0")}:00`;
}

/**
 * Create date range for full day (handles timezone issues)
 *
 * @param date - Date to create range for
 * @returns Object with startOfDay and endOfDay
 */
export function createDateRange(date: Date): {
  startOfDay: Date;
  endOfDay: Date;
} {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  return { startOfDay, endOfDay };
}

/**
 * Get current hour block
 *
 * @returns Current hour block string (e.g., "14:00-15:00")
 */
export function getCurrentHourBlock(): string {
  const now = new Date();
  const currentHour = now.getHours();
  return formatHourBlock(currentHour);
}

/**
 * Get date at midnight (for queries)
 *
 * @param date - Date to normalize
 * @returns Date at midnight
 */
export function getDateAtMidnight(date: Date): Date {
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  return dateOnly;
}
