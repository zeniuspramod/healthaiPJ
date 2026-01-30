/**
 * User Schedule Orchestrator Service
 *
 * Facade that maintains the original UserScheduleService API while delegating
 * to specialized services. Ensures zero breaking changes for existing code.
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { UserScheduleValidationService } from "./user-schedule-validation.service";
import { UserScheduleCreationService } from "./user-schedule-creation.service";
import { UserScheduleQueryService } from "./user-schedule-query.service";
import { UserScheduleModificationService } from "./user-schedule-modification.service";
import type {
  CreateUserScheduleInput,
  UpdateUserScheduleInput,
  UserScheduleFilters,
  PaginatedUserSchedules,
  UserScheduleFromSchema,
  TimeBlock,
  CommonScheduleData,
  ValidationResult,
  Break,
} from "./user-schedule-utils";

/**
 * UserScheduleService
 *
 * Orchestrator that delegates to specialized services
 */
export class UserScheduleService {
  // ==========================================================================
  // VALIDATION OPERATIONS
  // ==========================================================================

  static async validateTimeBlocks(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    excludeScheduleId?: string,
  ): Promise<ValidationResult> {
    return UserScheduleValidationService.validateTimeBlocks(
      tenantId,
      userId,
      dayOfWeek,
      timeBlocks,
      excludeScheduleId,
    );
  }

  static validateBreaks(
    timeBlock: TimeBlock,
    breaks: Break[],
  ): ValidationResult {
    return UserScheduleValidationService.validateBreaks(timeBlock, breaks);
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  static async create(
    tenantId: string,
    data: CreateUserScheduleInput,
  ): Promise<UserScheduleFromSchema> {
    return UserScheduleCreationService.create(tenantId, data);
  }

  static async createSplitSchedule(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    commonData: CommonScheduleData,
  ): Promise<UserScheduleFromSchema[]> {
    return UserScheduleCreationService.createSplitSchedule(
      tenantId,
      userId,
      dayOfWeek,
      timeBlocks,
      commonData,
    );
  }

  static async createRecurring(
    tenantId: string,
    userId: string,
    daysOfWeek: number[],
    timeBlock: TimeBlock,
    commonData: CommonScheduleData,
  ): Promise<UserScheduleFromSchema[]> {
    return UserScheduleCreationService.createRecurring(
      tenantId,
      userId,
      daysOfWeek,
      timeBlock,
      commonData,
    );
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  static async findById(
    tenantId: string,
    id: string,
  ): Promise<UserScheduleFromSchema | null> {
    return UserScheduleQueryService.findById(tenantId, id);
  }

  static async findMany(
    tenantId: string,
    filters?: UserScheduleFilters,
  ): Promise<PaginatedUserSchedules> {
    return UserScheduleQueryService.findMany(tenantId, filters);
  }

  static async getActiveSchedulesForDate(
    tenantId: string,
    date: Date,
  ): Promise<UserScheduleFromSchema[]> {
    return UserScheduleQueryService.getActiveSchedulesForDate(tenantId, date);
  }

  static async getUserAvailability(
    tenantId: string,
    userId: string,
    date: Date,
  ): Promise<UserScheduleFromSchema | null> {
    return UserScheduleQueryService.getUserAvailability(tenantId, userId, date);
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  static async update(
    tenantId: string,
    id: string,
    data: UpdateUserScheduleInput,
  ): Promise<UserScheduleFromSchema> {
    return UserScheduleModificationService.update(tenantId, id, data);
  }

  static async bulkUpdate(
    tenantId: string,
    scheduleIds: string[],
    updates: { isActive?: boolean; effectiveTo?: Date },
  ): Promise<{ count: number }> {
    return UserScheduleModificationService.bulkUpdate(
      tenantId,
      scheduleIds,
      updates,
    );
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  static async delete(
    tenantId: string,
    id: string,
  ): Promise<UserScheduleFromSchema> {
    return UserScheduleModificationService.delete(tenantId, id);
  }

  static async hardDelete(
    tenantId: string,
    id: string,
  ): Promise<{ success: boolean }> {
    return UserScheduleModificationService.hardDelete(tenantId, id);
  }
}
