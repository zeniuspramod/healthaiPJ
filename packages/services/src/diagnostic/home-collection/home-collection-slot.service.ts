/**
 * Home Collection Slot Service
 *
 * Purpose: Manage home collection slot availability, booking, and CRUD operations
 *
 * Responsibilities:
 * - Query available slots for areas and dates
 * - Book and release slots
 * - Create and update slots
 * - Advanced slot filtering
 * - Bulk slot generation
 *
 * Business Rules:
 * - Slots have maximum capacity (maxCollections)
 * - Slots track booked count
 * - Slots cannot be overbooked
 * - Duplicate slots (same area + date + time window) are not allowed
 *
 * Follows ADR-001: Service Layer Pattern
 */

import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";
import {
  calculateBookingPercentage,
  normalizeToStartOfDay,
  normalizeToEndOfDay,
} from "./home-collection-utils";

type HomeCollectionSlot = DiagnosticTypes.HomeCollectionSlot;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Home collection slot availability information
 */
export interface HomeCollectionAvailability {
  id: string;
  areaCode: string;
  areaName: string;
  timeWindow: string;
  maxCollections: number;
  bookedCount: number;
  availableSlots: number;
  isAvailable: boolean;
}

/**
 * Input for creating home collection slots
 */
export interface HomeCollectionSlotCreateInput {
  areaCode: string;
  areaName: string;
  date: Date;
  timeWindow: string;
  maxCollections: number;
}

/**
 * Filters for finding slots
 */
export interface SlotFilters {
  date?: string;
  areaCode?: string;
  areaIds?: string[];
  timeWindows?: string[];
  status?: "available" | "partial" | "full";
  capacityThreshold?: {
    operator: "lt" | "lte" | "gt" | "gte";
    value: number;
  };
}

/**
 * Bulk slot generation input
 */
export interface BulkGenerateInput {
  areaIds: string[];
  date: string;
  timeWindows: string[];
  maxCollections: number;
}

/**
 * Bulk slot generation result
 */
export interface BulkGenerateResult {
  created: number;
  skipped: number;
  errors: Array<{ areaId: string; error: string }>;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * HomeCollectionSlotService
 *
 * Manages home collection slot operations including availability checking,
 * booking, creation, and advanced filtering.
 */
export class HomeCollectionSlotService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get available home collection slots for an area
   *
   * @param tenantId - Tenant identifier
   * @param pincode - Pincode/area code
   * @param date - Date to check availability for
   * @returns Array of available slots
   *
   * Business Logic:
   * - Normalizes date to start/end of day for comparison
   * - Only returns active slots
   * - Calculates available slots (maxCollections - bookedCount)
   * - Orders by time window
   */
  static async getAvailableSlots(
    tenantId: string,
    pincode: string,
    date: Date,
  ): Promise<HomeCollectionAvailability[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Normalize date to start of day for comparison
    const startOfDay = normalizeToStartOfDay(date);
    const endOfDay = normalizeToEndOfDay(date);

    const slots = await db.homeCollectionSlot.findMany({
      where: {
        tenantId,
        areaCode: pincode,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        isActive: true,
      },
      orderBy: {
        timeWindow: "asc",
      },
    });

    return slots.map((slot) => ({
      id: slot.id,
      areaCode: slot.areaCode,
      areaName: slot.areaName,
      timeWindow: slot.timeWindow,
      maxCollections: slot.maxCollections,
      bookedCount: slot.bookedCount,
      availableSlots: slot.maxCollections - slot.bookedCount,
      isAvailable: slot.bookedCount < slot.maxCollections,
    }));
  }

  /**
   * Check if home collection is available for a pincode
   *
   * @param tenantId - Tenant identifier
   * @param pincode - Pincode to check
   * @param date - Date to check
   * @returns True if available, false otherwise
   *
   * Business Logic:
   * - Delegates to getAvailableSlots
   * - Returns true if any slot has availability
   */
  static async checkAvailability(
    tenantId: string,
    pincode: string,
    date: Date,
  ): Promise<boolean> {
    const slots = await this.getAvailableSlots(tenantId, pincode, date);
    return slots.some((slot) => slot.isAvailable);
  }

  /**
   * Find a single home collection slot by ID
   *
   * @param tenantId - Tenant identifier
   * @param slotId - Slot ID
   * @returns Slot or null if not found
   */
  static async findSlotById(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const slot = await db.homeCollectionSlot.findFirst({
      where: {
        id: slotId,
        tenantId,
      },
    });

    return slot;
  }

  /**
   * Find home collection slots with enhanced filtering
   *
   * @param tenantId - Tenant identifier
   * @param filters - Query filters (date, area codes, time windows, status, capacity threshold)
   * @returns Array of home collection slots
   *
   * Business Logic:
   * - Status calculation: available (0-30%), partial (31-99%), full (100%)
   * - Capacity threshold filtering on booking percentage
   * - Multiple filters are combined with AND logic
   * - Client-side filtering for calculated fields (status, capacity)
   *
   * Validations:
   * - Date must be valid ISO date string
   * - Capacity threshold operator must be one of: lt, lte, gt, gte
   * - Capacity threshold value must be 0-100
   */
  static async findSlots(
    tenantId: string,
    filters: SlotFilters = {},
  ): Promise<HomeCollectionSlot[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const where: any = { tenantId };

    // Date filtering
    if (filters.date) {
      // Parse date to start/end of day range
      const queryDate = new Date(filters.date);
      // Ensure valid date
      if (!isNaN(queryDate.getTime())) {
        const startOfDay = normalizeToStartOfDay(queryDate);
        const endOfDay = normalizeToEndOfDay(queryDate);
        where.date = {
          gte: startOfDay,
          lte: endOfDay,
        };
      }
    }

    // Area code filtering (pincode)
    if (filters.areaCode) {
      where.areaCode = filters.areaCode;
    }

    // Area IDs filtering (multiple area codes)
    if (filters.areaIds && filters.areaIds.length > 0) {
      where.areaCode = {
        in: filters.areaIds,
      };
    }

    // Time window filtering
    if (filters.timeWindows && filters.timeWindows.length > 0) {
      where.timeWindow = {
        in: filters.timeWindows,
      };
    }

    // Fetch all slots matching basic filters
    const slots = await db.homeCollectionSlot.findMany({
      where,
      orderBy: [{ date: "asc" }, { timeWindow: "asc" }],
    });

    // Apply client-side filtering for status and capacity threshold
    // (These require calculated fields that aren't in the database)
    let filteredSlots = slots;

    // Status filtering (based on booking percentage)
    if (filters.status) {
      filteredSlots = filteredSlots.filter((slot) => {
        const bookingPercentage = calculateBookingPercentage(
          slot.bookedCount,
          slot.maxCollections,
        );

        switch (filters.status) {
          case "available":
            return bookingPercentage >= 0 && bookingPercentage <= 30;
          case "partial":
            return bookingPercentage > 30 && bookingPercentage < 100;
          case "full":
            return bookingPercentage === 100;
          default:
            return true;
        }
      });
    }

    // Capacity threshold filtering
    if (filters.capacityThreshold) {
      const { operator, value } = filters.capacityThreshold;
      filteredSlots = filteredSlots.filter((slot) => {
        const bookingPercentage = calculateBookingPercentage(
          slot.bookedCount,
          slot.maxCollections,
        );

        switch (operator) {
          case "lt":
            return bookingPercentage < value;
          case "lte":
            return bookingPercentage <= value;
          case "gt":
            return bookingPercentage > value;
          case "gte":
            return bookingPercentage >= value;
          default:
            return true;
        }
      });
    }

    return filteredSlots;
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create home collection slots
   *
   * @param tenantId - Tenant identifier
   * @param input - Array of slot configurations
   * @returns Created slots
   *
   * Business Logic:
   * - Validates no duplicate slots exist (same area + date + time window)
   * - Creates all slots in bulk
   * - Returns created slots ordered by time window
   *
   * Validations:
   * - Duplicate slots throw error
   *
   * @throws Error if duplicate slot exists
   */
  static async createSlots(
    tenantId: string,
    input: HomeCollectionSlotCreateInput[],
  ): Promise<HomeCollectionSlot[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate no duplicates
    for (const slot of input) {
      const existing = await db.homeCollectionSlot.findUnique({
        where: {
          tenantId_areaCode_date_timeWindow: {
            tenantId,
            areaCode: slot.areaCode,
            date: slot.date,
            timeWindow: slot.timeWindow,
          },
        },
      });

      if (existing) {
        throw new Error(
          `Home collection slot already exists for ${slot.areaCode} on ${slot.date.toISOString()} at ${slot.timeWindow}`,
        );
      }
    }

    // Create all slots
    await db.homeCollectionSlot.createMany({
      data: input.map((slot) => ({
        tenantId,
        areaCode: slot.areaCode,
        areaName: slot.areaName,
        date: slot.date,
        timeWindow: slot.timeWindow,
        maxCollections: slot.maxCollections,
      })),
    });

    // Return created slots
    return db.homeCollectionSlot.findMany({
      where: {
        tenantId,
        date: input[0].date,
        areaCode: input[0].areaCode,
      },
      orderBy: {
        timeWindow: "asc",
      },
    });
  }

  /**
   * Bulk generate home collection slots
   *
   * @param tenantId - Tenant identifier
   * @param data - Bulk generation parameters
   * @returns Generation result with counts and errors
   *
   * Business Logic:
   * - Fetches serviceable areas by IDs
   * - Creates slots for each area and time window combination
   * - Handles duplicate slot errors gracefully (skips existing)
   * - Reports missing/inactive areas as errors
   *
   * Validations:
   * - Areas must exist and be active
   * - Duplicate slots are skipped (not treated as errors)
   */
  static async bulkGenerateSlots(
    tenantId: string,
    data: BulkGenerateInput,
  ): Promise<BulkGenerateResult> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch serviceable areas
    const areas = await db.serviceableArea.findMany({
      where: {
        id: { in: data.areaIds },
        tenantId,
        isActive: true,
      },
    });

    // Track results
    const response: BulkGenerateResult = {
      created: 0,
      skipped: 0,
      errors: [],
    };

    // Validate all areas were found
    const foundAreaIds = new Set(areas.map((a) => a.id));
    const missingAreaIds = data.areaIds.filter((id) => !foundAreaIds.has(id));

    if (missingAreaIds.length > 0) {
      missingAreaIds.forEach((areaId) => {
        response.errors.push({
          areaId,
          error: "Area not found or inactive",
        });
      });
    }

    // Create slots for each area and time window combination
    const slotDate = new Date(data.date);

    for (const area of areas) {
      for (const timeWindow of data.timeWindows) {
        try {
          // Use existing createSlots method
          await this.createSlots(tenantId, [
            {
              areaCode: area.pincode,
              areaName: area.areaName,
              date: slotDate,
              timeWindow,
              maxCollections: data.maxCollections,
            },
          ]);

          response.created++;
        } catch (error) {
          // Handle duplicate slot errors gracefully (skip existing, don't fail)
          if (
            error instanceof Error &&
            error.message.includes("already exists")
          ) {
            response.skipped++;
          } else {
            response.errors.push({
              areaId: area.id,
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }
      }
    }

    return response;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Book a home collection slot
   *
   * @param tenantId - Tenant identifier
   * @param slotId - ID of the slot to book
   * @returns Updated slot
   *
   * Business Logic:
   * - Increments bookedCount by 1
   * - Validates slot exists
   * - Validates slot not fully booked
   *
   * Validations:
   * - Slot must exist
   * - bookedCount must be < maxCollections
   *
   * @throws Error if slot not found or fully booked
   */
  static async bookSlot(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const slot = await db.homeCollectionSlot.findUnique({
      where: { id: slotId },
    });

    if (!slot) {
      throw new Error("Home collection slot not found");
    }

    if (slot.bookedCount >= slot.maxCollections) {
      throw new Error("Home collection slot is fully booked");
    }

    return db.homeCollectionSlot.update({
      where: { id: slotId },
      data: {
        bookedCount: { increment: 1 },
      },
    });
  }

  /**
   * Release a home collection slot (when appointment cancelled)
   *
   * @param tenantId - Tenant identifier
   * @param slotId - ID of the slot to release
   * @returns Updated slot
   *
   * Business Logic:
   * - Decrements bookedCount by 1
   * - Used when appointments are cancelled
   */
  static async releaseSlot(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.homeCollectionSlot.update({
      where: { id: slotId },
      data: {
        bookedCount: { decrement: 1 },
      },
    });
  }

  /**
   * Update a single home collection slot
   *
   * @param tenantId - Tenant identifier
   * @param slotId - Slot ID
   * @param updates - Fields to update
   * @returns Updated slot
   *
   * Business Logic:
   * - Updates maxCollections and/or isActive
   * - Used for capacity adjustments and slot activation/deactivation
   */
  static async updateSlot(
    tenantId: string,
    slotId: string,
    updates: {
      maxCollections?: number;
      isActive?: boolean;
    },
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const updatedSlot = await db.homeCollectionSlot.update({
      where: {
        id: slotId,
        tenantId,
      },
      data: updates,
    });

    return updatedSlot;
  }
}
