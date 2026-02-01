/**
 * Unified Appointment Scheduling Service
 *
 * Responsibility: Slot availability queries
 *
 * Business Rules:
 * - Returns available capacity blocks for service types
 * - Filters slots by test constraints (fasting, duration, timing)
 * - Transforms capacity blocks to slot format
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityService } from "../capacity/capacity-orchestrator.service";

/**
 * UnifiedAppointmentSchedulingService
 *
 * Handles slot availability queries for appointment scheduling
 */
export class UnifiedAppointmentSchedulingService {
  /**
   * Get available slots without test information (Voice Agent)
   * Returns all capacity blocks for a service type and date
   * Use when test is not yet known (e.g., voice agent initial query)
   */
  static async getAvailableSlotsGeneric(
    tenantId: string,
    serviceType: "lab" | "imaging" | "consultation",
    date: Date,
    doctorId?: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // For consultations, we might want different logic
    // For now, treat all service types uniformly with capacity blocks

    // Get capacity blocks for the service type
    const capacityBlocks = await CapacityService.getAvailableCapacity(
      tenantId,
      serviceType === "consultation" ? "lab" : serviceType, // Map consultation to lab for now
      date,
    );

    // Transform to simple slot format
    return capacityBlocks
      .filter((block) => block.availableCapacity > 0)
      .map((block) => {
        const [startTime, endTime] = block.hourBlock.split("-");
        return {
          id: block.id,
          time: startTime.trim(),
          hourBlock: block.hourBlock,
          available: true,
          capacityBlockId: block.id,
          remainingCapacity: block.availableCapacity,
          maxCapacity: block.totalCapacity,
        };
      });
  }

  /**
   * Get available slots for a specific test
   * Respects test constraints (fasting, duration, timing)
   */
  static async getAvailableSlotsForTest(
    tenantId: string,
    testId: string,
    testType: string,
    date: Date,
  ) {
    // Import services dynamically to avoid circular dependencies
    const { LabTestService } = await import("../lab-testing/lab-test-service");
    const { ImagingServiceService } =
      await import("../lab-testing/imaging-service-service");

    // 1. Get test constraints from LabTest or ImagingService model
    const constraint =
      testType === "lab"
        ? await LabTestService.getSchedulingConstraints(tenantId, testId)
        : await ImagingServiceService.getSchedulingConstraints(
            tenantId,
            testId,
          );

    // 2. Get ACTUAL capacity blocks from CapacityService (single query)
    const capacityBlocks = await CapacityService.getAvailableCapacity(
      tenantId,
      testType,
      date,
    );

    // 3. Filter by test constraints (in memory - fast)
    const availableSlots = capacityBlocks.filter((block) => {
      // Morning only check (fasting tests)
      if (constraint?.morningOnly) {
        const hour = parseInt(block.hourBlock.split(":")[0]);
        if (hour >= 12) return false;
      }

      // Capacity check
      if (block.availableCapacity < (constraint?.capacityWeight || 1)) {
        return false;
      }

      return block.isAvailable;
    });

    // 4. Transform to expected format
    return availableSlots.map((block) => ({
      time: block.hourBlock.split("-")[0].trim(),
      hourBlock: block.hourBlock,
      available: true,
      capacityBlockId: block.id,
      testingDuration: constraint?.testingDuration,
      capacityNeeded: constraint?.capacityWeight || 1,
      remainingCapacity: block.availableCapacity,
    }));
  }
}
