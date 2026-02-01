/**
 * Capacity Generation Service
 *
 * Responsibility: Smart capacity block generation
 *
 * Business Rules:
 * - Generate blocks for date ranges
 * - Skip holidays (optional)
 * - Adjust for staff availability (optional)
 * - Handle multiple service types
 * - Rule: 5 capacity units per staff member
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { CapacityBlockService } from "./capacity-block.service";
import { formatHourBlock } from "./capacity-utils";
import type {
  CreateCapacityBlockInput,
  SmartBulkCapacityInput,
  SmartBulkCapacityResult,
} from "./capacity-utils";

/**
 * CapacityGenerationService
 *
 * Handles smart capacity block generation
 */
export class CapacityGenerationService {
  /**
   * Create capacity blocks with smart generation (date range, holidays, staff adjustment)
   *
   * @param tenantId - Tenant identifier
   * @param input - Smart bulk capacity input with date range and options
   * @returns Result with blocks created, days processed, and skipped days
   * @throws Error if no blocks can be created
   *
   * Business Logic:
   * - Iterates through date range
   * - Checks holidays if skipHolidays enabled
   * - Adjusts capacity based on staff if adjustForStaff enabled
   * - Generates blocks for configured hours
   * - Handles multiple service types (both, lab, imaging)
   * - Uses CapacityBlockService.createCapacityBlocks for bulk creation
   */
  static async createCapacityBlocksWithSmartGeneration(
    tenantId: string,
    input: SmartBulkCapacityInput,
  ): Promise<SmartBulkCapacityResult> {
    const {
      startDate,
      endDate,
      totalCapacity,
      serviceType,
      startHour,
      endHour,
      skipHolidays,
      adjustForStaff,
    } = input;

    // Fetch holidays if needed
    let holidays: any[] = [];
    if (skipHolidays) {
      const { HolidayService } = await import("../config/holiday-service");
      holidays = await HolidayService.getHolidays(tenantId, {
        start: startDate,
        end: endDate,
      });
    }

    // Generate capacity blocks for each day and hour
    const blocks: CreateCapacityBlockInput[] = [];
    const skippedDays: Array<{ date: Date; reason: string }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      // Check if this date is a holiday
      const isHoliday = this.checkIfHoliday(currentDate, holidays);

      if (isHoliday && skipHolidays) {
        skippedDays.push({
          date: new Date(currentDate),
          reason: "holiday",
        });
        currentDate.setDate(currentDate.getDate() + 1);
        continue;
      }

      // Calculate capacity for this date
      let capacityForDate = totalCapacity;

      if (adjustForStaff) {
        const staffCapacity = await this.calculateStaffBasedCapacity(
          tenantId,
          new Date(currentDate),
          serviceType,
          totalCapacity,
        );

        if (staffCapacity === 0) {
          skippedDays.push({
            date: new Date(currentDate),
            reason: "no_staff",
          });
          currentDate.setDate(currentDate.getDate() + 1);
          continue;
        }

        capacityForDate = staffCapacity;
      }

      // Create blocks for configured hours
      for (let hour = startHour; hour <= endHour; hour++) {
        const hourBlock = formatHourBlock(hour);

        // Create for lab if serviceType is 'both' or 'lab'
        if (serviceType === "both" || serviceType === "lab") {
          blocks.push({
            serviceType: "lab",
            date: new Date(currentDate),
            hourBlock,
            totalCapacity: capacityForDate,
          });
        }

        // Create for imaging if serviceType is 'both' or 'imaging'
        if (serviceType === "both" || serviceType === "imaging") {
          blocks.push({
            serviceType: "imaging",
            date: new Date(currentDate),
            hourBlock,
            totalCapacity: capacityForDate,
          });
        }
      }

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Validate we have blocks to create
    if (blocks.length === 0) {
      return {
        success: false,
        blocksCreated: 0,
        daysProcessed: 0,
        daysSkipped: skippedDays.length,
        skippedDays: skippedDays.map((d) => ({
          date: d.date.toISOString().split("T")[0],
          reason: d.reason,
        })),
        message:
          skippedDays.length > 0
            ? `All ${skippedDays.length} days were skipped. Reasons: ${skippedDays.map((d) => d.reason).join(", ")}`
            : "No valid date range or hours specified",
        error: "No capacity blocks to create",
      };
    }

    // Use CapacityBlockService to create blocks
    await CapacityBlockService.createCapacityBlocks(tenantId, blocks);

    // Calculate days processed
    const daysProcessed =
      Math.ceil(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
      ) + 1;

    return {
      success: true,
      blocksCreated: blocks.length,
      daysProcessed,
      daysSkipped: skippedDays.length,
      skippedDays: skippedDays.map((d) => ({
        date: d.date.toISOString().split("T")[0],
        reason: d.reason,
      })),
      message:
        `Created ${blocks.length} capacity blocks` +
        (skippedDays.length > 0 ? `, skipped ${skippedDays.length} days` : ""),
    };
  }

  /**
   * Check if a date is a holiday
   *
   * @param date - Date to check
   * @param holidays - Array of holidays
   * @returns True if date is a holiday
   *
   * Private helper method
   */
  private static checkIfHoliday(date: Date, holidays: any[]): boolean {
    return holidays.some((h) => {
      const holidayStart = new Date(h.startDate);
      const holidayEnd = new Date(h.endDate);
      holidayStart.setHours(0, 0, 0, 0);
      holidayEnd.setHours(23, 59, 59, 999);
      const checkDate = new Date(date);
      checkDate.setHours(12, 0, 0, 0);
      return checkDate >= holidayStart && checkDate <= holidayEnd;
    });
  }

  /**
   * Calculate staff-based capacity
   *
   * @param tenantId - Tenant identifier
   * @param date - Date to check staff for
   * @param serviceType - Service type filter
   * @param totalCapacity - Maximum capacity
   * @returns Calculated capacity (0 if no staff, min of staff-based and total)
   *
   * Business Rule: 5 capacity units per staff member
   *
   * Private helper method
   */
  private static async calculateStaffBasedCapacity(
    tenantId: string,
    date: Date,
    serviceType: "both" | "lab" | "imaging",
    totalCapacity: number,
  ): Promise<number> {
    const { UserScheduleService } =
      await import("../user-schedule/user-schedule-orchestrator.service");
    const schedules = await UserScheduleService.getActiveSchedulesForDate(
      tenantId,
      date,
    );

    // Filter by service type if not 'both'
    let relevantSchedules = schedules;
    if (serviceType !== "both") {
      relevantSchedules = schedules.filter(
        (s: any) =>
          s.serviceTypes.length === 0 || s.serviceTypes.includes(serviceType),
      );
    }

    const staffCount = relevantSchedules.length;

    // Return 0 if no staff available
    if (staffCount === 0) {
      return 0;
    }

    // Adjust capacity: 5 units per staff member
    const staffBasedCapacity = staffCount * 5;
    return Math.min(totalCapacity, staffBasedCapacity);
  }
}
