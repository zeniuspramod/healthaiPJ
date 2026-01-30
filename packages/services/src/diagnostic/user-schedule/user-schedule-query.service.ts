/**
 * User Schedule Query Service
 *
 * Responsibility: Schedule read operations
 *
 * Business Rules:
 * - Enforces tenant isolation on all queries
 * - Supports filtering by user, date range, and active status
 * - Provides pagination for large result sets
 * - Handles schedule priority (override > temporary > regular)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import {
  UserScheduleFromSchema,
  UserScheduleFilters,
  PaginatedUserSchedules,
  buildScheduleWhereClause,
} from "./user-schedule-utils";

/**
 * UserScheduleQueryService
 *
 * Handles read operations for user schedules
 */
export class UserScheduleQueryService {
  /**
   * Find schedule by ID
   *
   * Retrieves a single schedule by its ID with tenant isolation.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param id - Schedule ID
   * @returns Schedule or null if not found
   *
   * Business Logic:
   * - Enforces tenant isolation
   * - Includes user relation for display
   */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<UserScheduleFromSchema | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const schedule = await db.userSchedule.findUnique({
      where: { id, tenantId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
            specialty: true,
          },
        },
      },
    });

    return schedule;
  }

  /**
   * Find multiple schedules with filters and pagination
   *
   * Supports filtering by user, date range, and active status with
   * pagination for large result sets.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param filters - Filter options including pagination
   * @returns Paginated result with schedules and pagination metadata
   *
   * Business Logic:
   * - Enforces tenant isolation
   * - Filters by userId if provided
   * - Filters by date range if provided (checks effectiveFrom/effectiveTo)
   * - Filters by isActive if provided
   * - Supports pagination with page and pageSize
   * - Defaults to page 1, pageSize 20
   * - Orders by userId, dayOfWeek, startTime
   *
   * Validations:
   * - page must be >= 1
   * - pageSize must be >= 1 and <= 100
   */
  static async findMany(
    tenantId: string,
    filters: UserScheduleFilters = {},
  ): Promise<PaginatedUserSchedules> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause with tenant isolation
    const where = buildScheduleWhereClause(tenantId, filters);

    // Pagination
    const page = filters.page || 1;
    const pageSize = Math.min(filters.pageSize || 20, 100); // Max 100 per page
    const skip = (page - 1) * pageSize;

    // Get total count for pagination
    const totalRecords = await db.userSchedule.count({ where });

    // Get paginated data
    const schedules = await db.userSchedule.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
            specialty: true,
          },
        },
      },
      orderBy: [{ userId: "asc" }, { dayOfWeek: "asc" }, { startTime: "asc" }],
      skip,
      take: pageSize,
    });

    return {
      data: schedules,
      pagination: {
        currentPage: page,
        pageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize),
      },
    };
  }

  /**
   * Get active schedules for a specific date
   *
   * Returns all active schedules for the day of week matching the provided
   * date, filtered by effective date range.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param date - Date to get schedules for
   * @returns Array of active schedules for that date
   *
   * Business Logic:
   * - Extracts day of week from date
   * - Filters by effectiveFrom <= date
   * - Filters by effectiveTo >= date OR effectiveTo is null
   * - Only returns active schedules
   * - Orders by start time
   */
  static async getActiveSchedulesForDate(
    tenantId: string,
    date: Date,
  ): Promise<UserScheduleFromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const dayOfWeek = date.getDay();

    const schedules = await db.userSchedule.findMany({
      where: {
        tenantId,
        isActive: true,
        dayOfWeek,
        effectiveFrom: { lte: date },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
            specialty: true,
          },
        },
      },
      orderBy: { startTime: "asc" },
    });

    return schedules;
  }

  /**
   * Get user availability for a specific date
   *
   * Returns the highest priority schedule for a user on a specific date.
   * Priority order: override > temporary > regular
   *
   * @param tenantId - Tenant identifier for isolation
   * @param userId - User ID
   * @param date - Date to check availability
   * @returns Highest priority schedule or null if no schedule
   *
   * Business Logic:
   * - Extracts day of week from date
   * - Filters by effectiveFrom <= date
   * - Filters by effectiveTo >= date OR effectiveTo is null
   * - Orders by scheduleType descending (override > temporary > regular)
   * - Returns first result (highest priority)
   */
  static async getUserAvailability(
    tenantId: string,
    userId: string,
    date: Date,
  ): Promise<UserScheduleFromSchema | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const dayOfWeek = date.getDay();

    const schedules = await db.userSchedule.findMany({
      where: {
        tenantId,
        userId,
        isActive: true,
        dayOfWeek,
        effectiveFrom: { lte: date },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
      },
      orderBy: { scheduleType: "desc" }, // override > temporary > regular
    });

    // Return the highest priority schedule
    return schedules[0] || null;
  }
}
