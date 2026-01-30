/**
 * Capacity Break Service
 *
 * Responsibility: Break management on capacity blocks
 *
 * Business Rules:
 * - Breaks mark capacity blocks as unavailable
 * - Breaks can be created for date ranges
 * - Breaks can be filtered by service types
 * - Breaks match by time range
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { CreateBreaksInput, CreateBreaksResult } from "./capacity-utils";

/**
 * CapacityBreakService
 *
 * Handles break management on capacity blocks
 */
export class CapacityBreakService {
  /**
   * Create breaks on capacity blocks for a date range
   *
   * @param tenantId - Tenant identifier
   * @param input - Break creation input with date range and time
   * @returns Result with number of blocks updated
   *
   * Business Logic:
   * - Finds all matching blocks in date range
   * - Filters by service types if specified
   * - Matches blocks by time range (hour from startTime)
   * - Updates blocks to break status
   * - Sets isActive to false
   * - Uses Promise.all for bulk updates
   */
  static async createBreaks(
    tenantId: string,
    input: CreateBreaksInput,
  ): Promise<CreateBreaksResult> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const { startDate, endDate, startTime, endTime, serviceTypes, reason } =
      input;

    // Find all matching blocks
    const whereClause: any = {
      tenantId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    };

    // Filter by service types if specified
    if (serviceTypes && serviceTypes.length > 0) {
      whereClause.serviceType = { in: serviceTypes };
    }

    // Match blocks that fall within the break time range
    // Extract hour from startTime (format: "HH:MM")
    const startHour = startTime.substring(0, 2);
    whereClause.hourBlock = {
      contains: startHour,
    };

    const blocks = await db.capacityBlock.findMany({
      where: whereClause,
    });

    // Update blocks to break status
    const updatePromises = blocks.map((block) =>
      db.capacityBlock.update({
        where: { id: block.id },
        data: {
          status: "break",
          blockReason: reason || "Break time",
          isActive: false,
        },
      }),
    );

    const updatedBlocks = await Promise.all(updatePromises);

    return {
      updated: updatedBlocks.length,
      blocks: updatedBlocks,
    };
  }
}
