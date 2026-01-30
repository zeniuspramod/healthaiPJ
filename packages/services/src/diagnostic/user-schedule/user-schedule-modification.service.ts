/**
 * User Schedule Modification Service
 *
 * Responsibility: Schedule update and delete operations
 *
 * Business Rules:
 * - Validates changes before updating
 * - Supports soft delete (preferred) and hard delete
 * - Bulk updates limited to safe fields
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { UserScheduleValidationService } from "./user-schedule-validation.service";
import { UserScheduleQueryService } from "./user-schedule-query.service";
import {
  UpdateUserScheduleInput,
  UserScheduleFromSchema,
} from "./user-schedule-utils";

/**
 * UserScheduleModificationService
 *
 * Handles update and delete operations for user schedules
 */
export class UserScheduleModificationService {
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
    const existing = await UserScheduleQueryService.findById(tenantId, id);
    if (!existing) {
      throw new Error("Schedule not found");
    }

    // If time block is being changed, validate no overlaps
    if (data.startTime || data.endTime || data.dayOfWeek !== undefined) {
      const startTime = data.startTime || existing.startTime;
      const endTime = data.endTime || existing.endTime;
      const dayOfWeek = data.dayOfWeek ?? existing.dayOfWeek;
      const userId = existing.userId;

      const overlapValidation =
        await UserScheduleValidationService.validateTimeBlocks(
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

      const breakValidation = UserScheduleValidationService.validateBreaks(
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
    const existing = await UserScheduleQueryService.findById(tenantId, id);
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
    const existing = await UserScheduleQueryService.findById(tenantId, id);
    if (!existing) {
      throw new Error("Schedule not found");
    }

    // Hard delete
    await db.userSchedule.delete({
      where: { id, tenantId },
    });

    return { success: true };
  }
}
