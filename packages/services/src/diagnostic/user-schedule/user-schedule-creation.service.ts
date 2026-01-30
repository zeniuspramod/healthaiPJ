/**
 * User Schedule Creation Service
 *
 * Responsibility: Schedule creation operations
 *
 * Business Rules:
 * - Validates time blocks before creation
 * - Validates breaks before creation
 * - Supports single, split, and recurring schedules
 * - Uses transactions for split schedules
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { UserScheduleValidationService } from "./user-schedule-validation.service";
import {
  CreateUserScheduleInput,
  TimeBlock,
  CommonScheduleData,
  UserScheduleFromSchema,
} from "./user-schedule-utils";

/**
 * UserScheduleCreationService
 *
 * Handles creation of user schedules
 */
export class UserScheduleCreationService {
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
    const overlapValidation =
      await UserScheduleValidationService.validateTimeBlocks(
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
      const breakValidation = UserScheduleValidationService.validateBreaks(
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
    const overlapValidation =
      await UserScheduleValidationService.validateTimeBlocks(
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
        const breakValidation = UserScheduleValidationService.validateBreaks(
          block,
          block.breaks,
        );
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
      const breakValidation = UserScheduleValidationService.validateBreaks(
        timeBlock,
        timeBlock.breaks,
      );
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
}
