import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type CapacityBlock = DiagnosticTypes.CapacityBlock;

/**
 * Input for creating capacity blocks
 */
export interface CapacityBlockCreateInput {
  serviceType: string;
  date: Date;
  hourBlock: string;
  totalCapacity: number;
  equipmentId?: string;
  roomId?: string;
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

/**
 * Filters for querying capacity blocks
 */
export interface CapacityBlockFilters {
  page?: number;
  pageSize?: number;
  date?: string;
  serviceType?: string;
  status?: string;
}

/**
 * Paginated response for capacity blocks
 */
export interface CapacityBlocksResponse {
  blocks: CapacityBlock[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Service for managing capacity-based scheduling
 * Follows ADR-001: Service Layer Pattern
 */
export class CapacityService {
  /**
   * Get capacity blocks with pagination and filters
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters (page, pageSize, date, serviceType, status)
   * @returns Paginated capacity blocks
   */
  static async getCapacityBlocks(
    tenantId: string,
    filters: CapacityBlockFilters = {},
  ): Promise<CapacityBlocksResponse> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Extract and set defaults for pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;

    // Build where clause
    const where: any = {
      tenantId,
    };

    // Date filter - create date range for full day
    if (filters.date) {
      const targetDate = new Date(filters.date);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      where.date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    // Service type filter
    if (filters.serviceType && filters.serviceType !== "both") {
      where.serviceType = filters.serviceType;
    }

    // Status filter
    if (filters.status) {
      where.status = filters.status;
    }

    // Get total count for pagination
    const total = await db.capacityBlock.count({ where });

    // Get paginated blocks
    const blocks = await db.capacityBlock.findMany({
      where,
      orderBy: [{ date: "asc" }, { hourBlock: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      blocks,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  /**
   * Create capacity blocks for a date range
   * @param tenantId - Tenant identifier
   * @param input - Array of capacity block configurations
   * @returns Created capacity blocks
   * @throws Error if duplicate blocks exist
   */
  static async createCapacityBlocks(
    tenantId: string,
    input: CapacityBlockCreateInput[],
  ): Promise<CapacityBlock[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate input is not empty
    if (!input || input.length === 0) {
      throw new Error("Cannot create capacity blocks: input array is empty");
    }

    // Validate no duplicates and collect all duplicates
    const duplicates: string[] = [];
    for (const block of input) {
      const existing = await db.capacityBlock.findUnique({
        where: {
          tenantId_serviceType_date_hourBlock: {
            tenantId,
            serviceType: block.serviceType,
            date: block.date,
            hourBlock: block.hourBlock,
          },
        },
      });

      if (existing) {
        const dateStr = block.date.toISOString().split("T")[0];
        duplicates.push(
          `${block.serviceType} on ${dateStr} at ${block.hourBlock}`,
        );
      }
    }

    if (duplicates.length > 0) {
      const duplicateList = duplicates.slice(0, 5).join(", ");
      const remaining =
        duplicates.length > 5 ? ` and ${duplicates.length - 5} more` : "";
      throw new Error(
        `Capacity blocks already exist for: ${duplicateList}${remaining}. Please remove existing blocks or choose different dates.`,
      );
    }

    // Create all blocks
    await db.capacityBlock.createMany({
      data: input.map((block) => ({
        tenantId,
        serviceType: block.serviceType,
        date: block.date,
        hourBlock: block.hourBlock,
        totalCapacity: block.totalCapacity,
        availableCapacity: block.totalCapacity,
        equipmentId: block.equipmentId,
        roomId: block.roomId,
      })),
    });

    // Return created blocks
    return db.capacityBlock.findMany({
      where: {
        tenantId,
        date: input[0].date,
        serviceType: input[0].serviceType,
      },
      orderBy: {
        hourBlock: "asc",
      },
    });
  }

  /**
   * Get available capacity for a date and service type
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging_sonography, etc.)
   * @param date - Date to check capacity for
   * @returns Array of capacity availability information
   */
  static async getAvailableCapacity(
    tenantId: string,
    serviceType: string,
    date: Date,
  ): Promise<CapacityAvailability[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Create date range for the entire day (handles timezone issues)
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const blocks = await db.capacityBlock.findMany({
      where: {
        tenantId,
        serviceType,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        isActive: true,
      },
      orderBy: {
        hourBlock: "asc",
      },
    });

    return blocks.map((block) => ({
      id: block.id,
      hourBlock: block.hourBlock,
      totalCapacity: block.totalCapacity,
      scheduledCount: block.scheduledCount,
      walkinCount: block.walkinCount,
      availableCapacity: block.availableCapacity,
      isAvailable: block.availableCapacity > 0,
    }));
  }

  /**
   * Reserve capacity for a scheduled appointment
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block to reserve
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if capacity block not found or insufficient capacity
   */
  static async reserveCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const block = await db.capacityBlock.findUnique({
      where: { id: capacityBlockId },
    });

    if (!block) {
      throw new Error("Capacity block not found");
    }

    if (block.availableCapacity < capacityWeight) {
      throw new Error(
        `Insufficient capacity. Need ${capacityWeight}, available ${block.availableCapacity}`,
      );
    }

    return db.capacityBlock.update({
      where: { id: capacityBlockId },
      data: {
        scheduledCount: { increment: 1 },
        availableCapacity: { decrement: capacityWeight },
      },
    });
  }

  /**
   * Record a walk-in patient (consumes capacity)
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service
   * @param capacityWeight - How many capacity units to consume (default: 1)
   * @returns Updated capacity block
   * @throws Error if no capacity block found or insufficient capacity
   */
  static async recordWalkin(
    tenantId: string,
    serviceType: string,
    capacityWeight: number = 1,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const now = new Date();
    const currentHour = now.getHours();
    const hourBlock = `${currentHour.toString().padStart(2, "0")}:00-${(currentHour + 1).toString().padStart(2, "0")}:00`;

    // Get date at midnight for query
    const dateOnly = new Date(now);
    dateOnly.setHours(0, 0, 0, 0);

    const block = await db.capacityBlock.findUnique({
      where: {
        tenantId_serviceType_date_hourBlock: {
          tenantId,
          serviceType,
          date: dateOnly,
          hourBlock,
        },
      },
    });

    if (!block) {
      throw new Error(
        `No capacity block found for current hour (${hourBlock})`,
      );
    }

    if (block.availableCapacity < capacityWeight) {
      throw new Error(
        `Insufficient capacity. Need ${capacityWeight}, available ${block.availableCapacity}`,
      );
    }

    return db.capacityBlock.update({
      where: { id: block.id },
      data: {
        walkinCount: { increment: 1 },
        availableCapacity: { decrement: capacityWeight },
      },
    });
  }

  /**
   * Release capacity when appointment is cancelled or no-show
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block
   * @param capacityWeight - How many capacity units to release (default: 1)
   * @param wasScheduled - Whether this was a scheduled appointment (true) or walk-in (false)
   * @returns Updated capacity block
   */
  static async releaseCapacity(
    tenantId: string,
    capacityBlockId: string,
    capacityWeight: number = 1,
    wasScheduled: boolean = true,
  ): Promise<CapacityBlock> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.capacityBlock.update({
      where: { id: capacityBlockId },
      data: {
        scheduledCount: wasScheduled ? { decrement: 1 } : undefined,
        walkinCount: !wasScheduled ? { decrement: 1 } : undefined,
        availableCapacity: { increment: capacityWeight },
      },
    });
  }

  /**
   * Get capacity block by ID
   * @param tenantId - Tenant identifier
   * @param capacityBlockId - ID of the capacity block
   * @returns Capacity block or null if not found
   */
  static async findById(
    tenantId: string,
    capacityBlockId: string,
  ): Promise<CapacityBlock | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.capacityBlock.findFirst({
      where: {
        id: capacityBlockId,
        tenantId,
      },
    });
  }

  /**
   * Find an available capacity block for a specific service type and hour block
   * @param tenantId - Tenant identifier
   * @param serviceType - Type of service (lab, imaging, etc.)
   * @param date - Date to find capacity for
   * @param hourBlock - Hour block (e.g., "09:00-10:00")
   * @returns Capacity block ID if found
   * @throws Error if no capacity block found
   */
  static async findAvailableCapacityBlock(
    tenantId: string,
    serviceType: string,
    date: Date,
    hourBlock: string,
  ): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const capacityBlock = await db.capacityBlock.findFirst({
      where: {
        tenantId,
        serviceType,
        blockReason: null,
        status: "available",
        isActive: true,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        hourBlock,
        availableCapacity: { gt: 0 },
      },
    });

    if (!capacityBlock) {
      throw new Error(
        `No active capacity block found for ${serviceType} at ${hourBlock}`,
      );
    }

    return capacityBlock.id;
  }

  /**
   * Create capacity blocks with smart generation (date range, holidays, staff adjustment)
   * @param tenantId - Tenant identifier
   * @param input - Smart bulk capacity input with date range and options
   * @returns Result with blocks created, days processed, and skipped days
   * @throws Error if no blocks can be created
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
      const { HolidayService } = await import("./holiday-service");
      holidays = await HolidayService.getHolidays(tenantId, {
        start: startDate,
        end: endDate,
      });
    }

    // Generate capacity blocks for each day and hour
    const blocks: CapacityBlockCreateInput[] = [];
    const skippedDays: Array<{ date: Date; reason: string }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      // Check if this date is a holiday
      const isHoliday = holidays.some((h) => {
        const holidayStart = new Date(h.startDate);
        const holidayEnd = new Date(h.endDate);
        holidayStart.setHours(0, 0, 0, 0);
        holidayEnd.setHours(23, 59, 59, 999);
        const checkDate = new Date(currentDate);
        checkDate.setHours(12, 0, 0, 0);
        return checkDate >= holidayStart && checkDate <= holidayEnd;
      });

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
        const { UserScheduleService } = await import("./user-schedule-service");
        const schedules = await UserScheduleService.getActiveSchedulesForDate(
          tenantId,
          new Date(currentDate),
        );

        // Filter by service type if not 'both'
        let relevantSchedules = schedules;
        if (serviceType !== "both") {
          relevantSchedules = schedules.filter(
            (s: any) =>
              s.serviceTypes.length === 0 ||
              s.serviceTypes.includes(serviceType),
          );
        }

        const staffCount = relevantSchedules.length;

        // Skip if no staff available
        if (staffCount === 0) {
          skippedDays.push({
            date: new Date(currentDate),
            reason: "no_staff",
          });
          currentDate.setDate(currentDate.getDate() + 1);
          continue;
        }

        // Adjust capacity: 5 units per staff member
        const staffBasedCapacity = staffCount * 5;
        capacityForDate = Math.min(totalCapacity, staffBasedCapacity);
      }

      // Create blocks for configured hours
      for (let hour = startHour; hour <= endHour; hour++) {
        const hourBlock = `${hour.toString().padStart(2, "0")}:00-${(hour + 1).toString().padStart(2, "0")}:00`;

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

    // Use existing createCapacityBlocks method
    await this.createCapacityBlocks(tenantId, blocks);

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
   * Create breaks on capacity blocks for a date range
   * @param tenantId - Tenant identifier
   * @param input - Break creation input with date range and time
   * @returns Result with number of blocks updated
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
