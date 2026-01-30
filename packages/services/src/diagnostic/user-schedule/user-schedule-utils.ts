/**
 * User Schedule Utilities
 *
 * Type definitions and helper functions for user schedule management
 */

import type { DiagnosticTypes } from "@healthai/database";

export type UserSchedule = DiagnosticTypes.UserSchedule;
export type UserScheduleFromSchema = DiagnosticTypes.UserSchedule;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Break structure within a schedule
 */
export interface Break {
  startTime: string; // "10:00"
  endTime: string; // "10:15"
  type: string; // "coffee", "lunch", "personal"
}

/**
 * Time block for split schedules
 */
export interface TimeBlock {
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  breaks?: Break[];
}

/**
 * Input for creating a user schedule
 * Uses ONLY fields from Prisma schema
 */
export interface CreateUserScheduleInput {
  userId: string;
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo?: Date;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  breaks?: Break[];
  serviceTypes: string[];
  isActive?: boolean;
}

/**
 * Input for updating a user schedule
 * Uses ONLY fields from Prisma schema
 */
export interface UpdateUserScheduleInput {
  scheduleType?: "regular" | "temporary" | "override";
  effectiveFrom?: Date;
  effectiveTo?: Date;
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  breaks?: Break[];
  serviceTypes?: string[];
  isActive?: boolean;
}

/**
 * Filters for querying user schedules
 */
export interface UserScheduleFilters {
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

/**
 * Paginated result for user schedules
 */
export interface PaginatedUserSchedules {
  data: UserScheduleFromSchema[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
  };
}

/**
 * Validation result for time blocks and breaks
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Common data for split schedules
 */
export interface CommonScheduleData {
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo?: Date;
  serviceTypes: string[];
}

/**
 * Date range for queries
 */
export interface DateRange {
  start: Date;
  end: Date;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if two time blocks overlap
 *
 * @param block1 - First time block
 * @param block2 - Second time block
 * @returns True if blocks overlap, false otherwise
 *
 * Logic: Two blocks overlap if block1 starts before block2 ends AND
 *        block1 ends after block2 starts
 */
export function doTimeBlocksOverlap(
  block1: { startTime: string; endTime: string },
  block2: { startTime: string; endTime: string },
): boolean {
  return block1.startTime < block2.endTime && block1.endTime > block2.startTime;
}

/**
 * Build where clause for schedule queries with filters
 *
 * @param tenantId - Tenant identifier
 * @param filters - Filter options
 * @returns Prisma where clause object
 */
export function buildScheduleWhereClause(
  tenantId: string,
  filters: UserScheduleFilters,
): any {
  const where: any = { tenantId };

  // Apply filters
  if (filters.userId) {
    where.userId = filters.userId;
  }

  if (filters.isActive !== undefined) {
    where.isActive = filters.isActive;
  }

  // Date range filter
  if (filters.startDate || filters.endDate) {
    where.AND = [];

    if (filters.startDate) {
      where.AND.push({
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: filters.startDate } },
        ],
      });
    }

    if (filters.endDate) {
      where.AND.push({
        effectiveFrom: { lte: filters.endDate },
      });
    }
  }

  return where;
}
