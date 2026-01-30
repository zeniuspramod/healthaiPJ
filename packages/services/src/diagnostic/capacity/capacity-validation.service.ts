/**
 * Capacity Validation Service
 *
 * Responsibility: Validation logic for capacity operations
 *
 * Business Rules:
 * - No duplicate capacity blocks for same tenant/service/date/hour
 * - Validates before creation to prevent conflicts
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { CreateCapacityBlockInput } from "./capacity-utils";

/**
 * CapacityValidationService
 *
 * Handles validation for capacity operations
 */
export class CapacityValidationService {
  /**
   * Validate no duplicate capacity block exists
   *
   * Checks if a capacity block already exists for the same tenant, service type,
   * date, and hour block combination.
   *
   * @param tenantId - Tenant identifier
   * @param data - Capacity block data to validate
   * @returns True if no duplicate exists
   * @throws Error if duplicate found
   *
   * Business Logic:
   * - Queries for existing block with same unique key
   * - Throws descriptive error if duplicate found
   */
  static async validateNoDuplicate(
    tenantId: string,
    data: CreateCapacityBlockInput,
  ): Promise<boolean> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const existing = await db.capacityBlock.findUnique({
      where: {
        tenantId_serviceType_date_hourBlock: {
          tenantId,
          serviceType: data.serviceType,
          date: data.date,
          hourBlock: data.hourBlock,
        },
      },
    });

    if (existing) {
      const dateStr = data.date.toISOString().split("T")[0];
      throw new Error(
        `Capacity block already exists for ${data.serviceType} on ${dateStr} at ${data.hourBlock}`,
      );
    }

    return true;
  }

  /**
   * Validate no duplicates in bulk creation
   *
   * Checks multiple capacity blocks for duplicates against existing blocks.
   * Returns all duplicates found for better error messaging.
   *
   * @param tenantId - Tenant identifier
   * @param data - Array of capacity block data to validate
   * @returns True if no duplicates found
   * @throws Error if any duplicates found (lists all duplicates)
   *
   * Business Logic:
   * - Queries for each block to check for duplicates
   * - Collects all duplicates found
   * - Throws error with list of all duplicates (up to 5 shown)
   */
  static async validateNoDuplicates(
    tenantId: string,
    data: CreateCapacityBlockInput[],
  ): Promise<boolean> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const duplicates: string[] = [];

    for (const block of data) {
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

    return true;
  }
}
