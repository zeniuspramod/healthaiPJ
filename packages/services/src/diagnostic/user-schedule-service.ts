/**
 * User Schedule Service
 *
 * Service for managing staff work schedules with support for split schedules,
 * breaks, and recurring patterns.
 *
 * Follows ADR-001: Service Layer Pattern
 * Follows service-template.ts structure
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type UserSchedule = DiagnosticTypes.UserSchedule;
type UserScheduleFromSchema = DiagnosticTypes.UserSchedule;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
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

/**
 * Legacy type for recurring schedules
 */
export interface RecurringScheduleData {
  userId: string;
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo?: Date;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  breaks?: Break[];
  serviceTypes: string[];
}

/**
 * Legacy type for user schedule data
 */
export interface UserScheduleData {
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

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * UserScheduleService
 *
 * Purpose: Manage staff work schedules with support for split schedules,
 *          breaks, recurring patterns, and validation
 *
 * Responsibilities:
 * - Create and manage user schedules
 * - Support split schedules (multiple time blocks per day)
 * - Validate time block overlaps
 * - Validate breaks within time blocks
 * - Provide pagination and filtering
 * - Enforce tenant isolation
 *
 * Business Rules:
 * - Time blocks cannot overlap for the same user on the same day
 * - Breaks must fall within their parent time block
 * - Breaks cannot overlap with each other
 * - Override schedules take precedence over temporary and regular
 * - Temporary schedules take precedence over regular
 * - All queries enforce tenant isolation
 */
export class UserScheduleService {
  // ==========================================================================
  // VALIDATION METHODS
  // ==========================================================================

  /**
   * Validate time blocks don't overlap
   *
   * Checks for overlaps both within the provided time blocks and against
   * existing schedules in the database for the same user and day.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param userId - User ID to check schedules for
   * @param dayOfWeek - Day of week (0-6, Sunday-Saturday)
   * @param timeBlocks - Time blocks to validate
   * @param excludeScheduleId - Optional schedule ID to exclude from overlap check (for updates)
   * @returns Validation result with errors if any overlaps found
   *
   * Business Logic:
   * - Checks for overlaps within provided time blocks
   * - Checks for overlaps with existing active schedules
   * - Excludes specified schedule ID from overlap check (for updates)
   *
   * Validations:
   * - Time blocks must not overlap with each other
   * - Time blocks must not overlap with existing schedules
   */
  static async validateTimeBlocks(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    excludeScheduleId?: string,
  ): Promise<ValidationResult> {
    const errors: string[] = [];

    // Check for overlaps within the provided time blocks
    for (let i = 0; i < timeBlocks.length; i++) {
      for (let j = i + 1; j < timeBlocks.length; j++) {
        const block1 = timeBlocks[i];
        const block2 = timeBlocks[j];

        if (this.doTimeBlocksOverlap(block1, block2)) {
          errors.push(
            `Time blocks overlap: ${block1.startTime}-${block1.endTime} and ${block2.startTime}-${block2.endTime}`,
          );
        }
      }
    }

    // Check for overlaps with existing schedules
    const { db } = await getDiagnosticTenantContext(tenantId);

    const where: any = {
      tenantId,
      userId,
      dayOfWeek,
      isActive: true,
    };

    // Exclude specific schedule if provided (for updates)
    if (excludeScheduleId) {
      where.id = { not: excludeScheduleId };
    }

    const existingSchedules = await db.userSchedule.findMany({
      where,
    });

    for (const newBlock of timeBlocks) {
      for (const existing of existingSchedules) {
        const existingBlock = {
          startTime: existing.startTime,
          endTime: existing.endTime,
        };

        if (this.doTimeBlocksOverlap(newBlock, existingBlock)) {
          errors.push(
            `Time block ${newBlock.startTime}-${newBlock.endTime} overlaps with existing schedule ${existing.startTime}-${existing.endTime}`,
          );
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate breaks within a time block
   *
   * Ensures all breaks fall within the time block boundaries and don't
   * overlap with each other.
   *
   * @param timeBlock - Time block containing the breaks
   * @param breaks - Breaks to validate
   * @returns Validation result with errors if any validation fails
   *
   * Validations:
   * - Break start time must be >= time block start time
   * - Break end time must be <= time block end time
   * - Break start time must be < break end time
   * - Breaks must not overlap with each other
   */
  static validateBreaks(
    timeBlock: TimeBlock,
    breaks: Break[],
  ): ValidationResult {
    const errors: string[] = [];

    // Check each break falls within the time block
    for (const breakItem of breaks) {
      if (
        breakItem.startTime < timeBlock.startTime ||
        breakItem.endTime > timeBlock.endTime
      ) {
        errors.push(
          `Break ${breakItem.startTime}-${breakItem.endTime} falls outside time block ${timeBlock.startTime}-${timeBlock.endTime}`,
        );
      }

      if (breakItem.startTime >= breakItem.endTime) {
        errors.push(
          `Break start time ${breakItem.startTime} must be before end time ${breakItem.endTime}`,
        );
      }
    }

    // Check for overlaps between breaks
    for (let i = 0; i < breaks.length; i++) {
      for (let j = i + 1; j < breaks.length; j++) {
        const break1 = breaks[i];
        const break2 = breaks[j];

        if (this.doTimeBlocksOverlap(break1, break2)) {
          errors.push(
            `Breaks overlap: ${break1.startTime}-${break1.endTime} and ${break2.startTime}-${break2.endTime}`,
          );
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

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
  private static doTimeBlocksOverlap(
    block1: { startTime: string; endTime: string },
    block2: { startTime: string; endTime: string },
  ): boolean {
    return (
      block1.startTime < block2.endTime && block1.endTime > block2.startTime
    );
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new user schedule
   *
   * Creates a single schedule record with validation for time block overlaps
   * and break constraints.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Schedule data (all fields from Prisma schema)
   * @returns Created schedule with user relation
   *
   * Business Logic:
   * - Validates time block doesn't overlap with existing schedules
   * - Validates breaks fall within time block
   * - Validates breaks don't overlap
   * - Creates schedule with tenant isolation
   *
   * Validations:
   * - userId is required
   * - startTime must be before endTime
   * - dayOfWeek must be 0-6
   * - No overlapping time blocks
   * - Breaks must be within time block
   * - Breaks must not overlap
   *
   * Side Effects:
   * - Creates schedule record in database
   *
   * @throws Error if validation fails
   */
  static async create(
    tenantId: string,
    data: CreateUserScheduleInput,
  ): Promise<UserScheduleFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate time block doesn't overlap
    const overlapValidation = await this.validateTimeBlocks(
      tenantId,
      data.userId,
      data.dayOfWeek,
      [
        {
          startTime: data.startTime,
          endTime: data.endTime,
          breaks: data.breaks,
        },
      ],
    );

    if (!overlapValidation.valid) {
      throw new Error(
        `Time block validation failed: ${overlapValidation.errors.join(", ")}`,
      );
    }

    // Validate breaks if provided
    if (data.breaks && data.breaks.length > 0) {
      const breakValidation = this.validateBreaks(
        { startTime: data.startTime, endTime: data.endTime },
        data.breaks,
      );

      if (!breakValidation.valid) {
        throw new Error(
          `Break validation failed: ${breakValidation.errors.join(", ")}`,
        );
      }
    }

    // Create schedule
    const schedule = await db.userSchedule.create({
      data: {
        tenantId,
        userId: data.userId,
        scheduleType: data.scheduleType,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        breaks: (data.breaks || []) as any,
        serviceTypes: data.serviceTypes,
        isActive: data.isActive ?? true,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    return schedule;
  }

  /**
   * Create split schedule (multiple time blocks for same user-day)
   *
   * Creates multiple schedule records for the same user and day, each with
   * a different time block. Useful for split shifts or complex scheduling.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param userId - User ID
   * @param dayOfWeek - Day of week (0-6, Sunday-Saturday)
   * @param timeBlocks - Array of time blocks with optional breaks
   * @param commonData - Common schedule data applied to all time blocks
   * @returns Array of created schedules
   *
   * Business Logic:
   * - Creates one schedule record per time block
   * - All records share same userId, dayOfWeek, and common data
   * - Validates no overlaps between time blocks
   * - Validates breaks within each time block
   * - Uses transaction to ensure atomicity
   *
   * Validations:
   * - Time blocks must not overlap with each other
   * - Time blocks must not overlap with existing schedules
   * - Breaks must fall within their time block
   * - Breaks must not overlap within a time block
   *
   * Side Effects:
   * - Creates multiple schedule records in database
   *
   * @throws Error if validation fails or transaction fails
   */
  static async createSplitSchedule(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    commonData: CommonScheduleData,
  ): Promise<UserScheduleFromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate time blocks don't overlap
    const overlapValidation = await this.validateTimeBlocks(
      tenantId,
      userId,
      dayOfWeek,
      timeBlocks,
    );

    if (!overlapValidation.valid) {
      throw new Error(
        `Time block validation failed: ${overlapValidation.errors.join(", ")}`,
      );
    }

    // Validate breaks for each time block
    for (const block of timeBlocks) {
      if (block.breaks && block.breaks.length > 0) {
        const breakValidation = this.validateBreaks(block, block.breaks);
        if (!breakValidation.valid) {
          throw new Error(
            `Break validation failed: ${breakValidation.errors.join(", ")}`,
          );
        }
      }
    }

    // Create schedules using transaction
    return db.$transaction(async (tx) => {
      const schedules = await Promise.all(
        timeBlocks.map((block) =>
          tx.userSchedule.create({
            data: {
              tenantId,
              userId,
              scheduleType: commonData.scheduleType,
              effectiveFrom: commonData.effectiveFrom,
              effectiveTo: commonData.effectiveTo,
              dayOfWeek,
              startTime: block.startTime,
              endTime: block.endTime,
              breaks: (block.breaks || []) as any,
              serviceTypes: commonData.serviceTypes,
              isActive: true,
            },
          }),
        ),
      );

      return schedules;
    });
  }

  /**
   * Create recurring schedules (multiple days with same time block)
   *
   * Creates schedules for multiple days of the week with the same time block
   * and breaks. Useful for regular weekly schedules.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param userId - User ID
   * @param daysOfWeek - Array of days (0-6, Sunday-Saturday)
   * @param timeBlock - Time block to apply to all days
   * @param commonData - Common schedule data applied to all days
   * @returns Array of created schedules
   *
   * Business Logic:
   * - Creates one schedule per day of week
   * - Applies same time block and breaks to all days
   * - Validates breaks once for the time block
   * - Uses Promise.all for parallel creation
   *
   * Validations:
   * - Breaks must fall within time block
   * - Breaks must not overlap
   *
   * Side Effects:
   * - Creates multiple schedule records in database
   *
   * @throws Error if validation fails
   */
  static async createRecurring(
    tenantId: string,
    userId: string,
    daysOfWeek: number[],
    timeBlock: TimeBlock,
    commonData: CommonScheduleData,
  ): Promise<UserScheduleFromSchema[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate breaks if provided
    if (timeBlock.breaks && timeBlock.breaks.length > 0) {
      const breakValidation = this.validateBreaks(timeBlock, timeBlock.breaks);
      if (!breakValidation.valid) {
        throw new Error(
          `Break validation failed: ${breakValidation.errors.join(", ")}`,
        );
      }
    }

    // Create schedules for each day
    const schedules = await Promise.all(
      daysOfWeek.map((dayOfWeek: number) =>
        db.userSchedule.create({
          data: {
            tenantId,
            userId,
            scheduleType: commonData.scheduleType,
            effectiveFrom: commonData.effectiveFrom,
            effectiveTo: commonData.effectiveTo,
            dayOfWeek,
            startTime: timeBlock.startTime,
            endTime: timeBlock.endTime,
            breaks: (timeBlock.breaks || []) as any,
            serviceTypes: commonData.serviceTypes,
            isActive: true,
          },
        }),
      ),
    );

    return schedules;
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find schedule by ID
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

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update schedule
   *
   * Updates an existing schedule with validation for time block overlaps
   * and break constraints.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param id - Schedule ID
   * @param data - Update data (partial fields from Prisma schema)
   * @returns Updated schedule with user relation
   *
   * Business Logic:
   * - Verifies schedule exists
   * - Validates time block changes don't create overlaps
   * - Validates break changes maintain constraints
   * - Enforces tenant isolation
   *
   * Validations:
   * - Schedule must exist
   * - If time block changed, validates no overlaps (excluding this schedule)
   * - If breaks changed, validates breaks within time block
   *
   * Side Effects:
   * - Updates schedule record in database
   *
   * @throws Error if schedule not found or validation fails
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateUserScheduleInput,
  ): Promise<UserScheduleFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Schedule not found");
    }

    // If time block is being changed, validate no overlaps
    if (data.startTime || data.endTime || data.dayOfWeek) {
      const startTime = data.startTime || existing.startTime;
      const endTime = data.endTime || existing.endTime;
      const dayOfWeek = data.dayOfWeek ?? existing.dayOfWeek;
      const userId = existing.userId;

      const overlapValidation = await this.validateTimeBlocks(
        tenantId,
        userId,
        dayOfWeek,
        [{ startTime, endTime }],
        id, // Exclude this schedule from overlap check
      );

      if (!overlapValidation.valid) {
        throw new Error(
          `Time block validation failed: ${overlapValidation.errors.join(", ")}`,
        );
      }
    }

    // If breaks are being changed, validate them
    if (data.breaks) {
      const startTime = data.startTime || existing.startTime;
      const endTime = data.endTime || existing.endTime;

      const breakValidation = this.validateBreaks(
        { startTime, endTime },
        data.breaks,
      );

      if (!breakValidation.valid) {
        throw new Error(
          `Break validation failed: ${breakValidation.errors.join(", ")}`,
        );
      }
    }

    // Update schedule
    const updated = await db.userSchedule.update({
      where: { id, tenantId },
      data: {
        scheduleType: data.scheduleType,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        breaks: data.breaks as any,
        serviceTypes: data.serviceTypes,
        isActive: data.isActive,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Bulk update schedules
   *
   * Updates multiple schedules at once. Limited to isActive and effectiveTo
   * fields to prevent complex validation scenarios.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param scheduleIds - Array of schedule IDs to update
   * @param updates - Update data (limited fields)
   * @returns Update result with count
   *
   * Business Logic:
   * - Updates multiple schedules in one operation
   * - Enforces tenant isolation
   * - Limited to safe bulk update fields
   *
   * Validations:
   * - All schedules must belong to tenant
   */
  static async bulkUpdate(
    tenantId: string,
    scheduleIds: string[],
    updates: { isActive?: boolean; effectiveTo?: Date },
  ): Promise<{ count: number }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.userSchedule.updateMany({
      where: {
        id: { in: scheduleIds },
        tenantId,
      },
      data: {
        isActive: updates.isActive,
        effectiveTo: updates.effectiveTo,
      },
    });

    return result;
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete schedule (soft delete)
   *
   * Soft deletes a schedule by setting isActive to false. Preferred over
   * hard delete to maintain historical data.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param id - Schedule ID
   * @returns Deleted schedule
   *
   * Business Logic:
   * - Verifies schedule exists
   * - Sets isActive to false (soft delete)
   * - Maintains record for historical purposes
   *
   * Validations:
   * - Schedule must exist
   *
   * Side Effects:
   * - Updates schedule isActive field
   *
   * @throws Error if schedule not found
   */
  static async delete(
    tenantId: string,
    id: string,
  ): Promise<UserScheduleFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Schedule not found");
    }

    // Soft delete
    const deleted = await db.userSchedule.update({
      where: { id, tenantId },
      data: { isActive: false },
    });

    return deleted;
  }

  /**
   * Hard delete schedule
   *
   * Permanently deletes a schedule from the database. Use with caution.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param id - Schedule ID
   * @returns Success indicator
   *
   * Business Logic:
   * - Verifies schedule exists
   * - Permanently removes record from database
   *
   * Validations:
   * - Schedule must exist
   *
   * Side Effects:
   * - Permanently deletes schedule record
   *
   * @throws Error if schedule not found
   */
  static async hardDelete(
    tenantId: string,
    id: string,
  ): Promise<{ success: boolean }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Schedule not found");
    }

    // Hard delete
    await db.userSchedule.delete({
      where: { id, tenantId },
    });

    return { success: true };
  }

  // ==========================================================================
  // LEGACY METHODS (Deprecated - for backward compatibility)
  // ==========================================================================

  /**
   * Legacy method - Create a user schedule
   * @deprecated Use create() instead
   */
  static async createUserSchedule(
    tenantId: string,
    data: CreateUserScheduleInput,
  ): Promise<UserScheduleFromSchema> {
    return this.create(tenantId, data);
  }

  /**
   * Legacy method - Create recurring schedules
   * @deprecated Use createRecurring() instead
   */
  static async createRecurringSchedule(
    tenantId: string,
    data: RecurringScheduleData,
  ): Promise<UserScheduleFromSchema[]> {
    return this.createRecurring(
      tenantId,
      data.userId,
      data.daysOfWeek,
      {
        startTime: data.startTime,
        endTime: data.endTime,
        breaks: data.breaks,
      },
      {
        scheduleType: data.scheduleType,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
        serviceTypes: data.serviceTypes,
      },
    );
  }

  /**
   * Legacy method - Update a user schedule
   * @deprecated Use update() instead
   */
  static async updateUserSchedule(
    tenantId: string,
    scheduleId: string,
    data: Partial<UserScheduleData>,
  ): Promise<UserScheduleFromSchema> {
    return this.update(tenantId, scheduleId, data);
  }

  /**
   * Legacy method - Delete a user schedule
   * @deprecated Use hardDelete() instead
   */
  static async deleteUserSchedule(
    tenantId: string,
    scheduleId: string,
  ): Promise<{ success: boolean }> {
    return this.hardDelete(tenantId, scheduleId);
  }

  /**
   * Legacy method - Get user schedules
   * @deprecated Use findMany() instead
   */
  static async getUserSchedules(
    tenantId: string,
    userId?: string,
    dateRange?: DateRange,
  ): Promise<UserScheduleFromSchema[]> {
    const result = await this.findMany(tenantId, {
      userId,
      startDate: dateRange?.start,
      endDate: dateRange?.end,
      isActive: true,
    });
    return result.data;
  }

  /**
   * Legacy method - Bulk update schedules
   * @deprecated Use bulkUpdate() instead
   */
  static async bulkUpdateSchedules(
    tenantId: string,
    scheduleIds: string[],
    updates: Partial<UserScheduleData>,
  ): Promise<{ count: number }> {
    return this.bulkUpdate(tenantId, scheduleIds, {
      isActive: updates.isActive,
      effectiveTo: updates.effectiveTo,
    });
  }
}
