/**
 * User Schedule Validation Service
 *
 * Responsibility: Schedule and break validation
 *
 * Business Rules:
 * - Time blocks cannot overlap for the same user on the same day
 * - Breaks must fall within their parent time block
 * - Breaks cannot overlap with each other
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import {
  TimeBlock,
  Break,
  ValidationResult,
  doTimeBlocksOverlap,
} from "./user-schedule-utils";

/**
 * UserScheduleValidationService
 *
 * Handles validation for user schedules
 */
export class UserScheduleValidationService {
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

        if (doTimeBlocksOverlap(block1, block2)) {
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

        if (doTimeBlocksOverlap(newBlock, existingBlock)) {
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

        if (doTimeBlocksOverlap(break1, break2)) {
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
}
