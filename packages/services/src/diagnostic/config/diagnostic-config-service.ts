/**
 * Diagnostic Config Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Service for managing tenant configuration
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type TenantConfig = DiagnosticTypes.TenantConfig;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 * Use ONLY fields that exist in Prisma schema
 */

/**
 * Config response type
 * Returns only the fields exposed by the API
 */
export interface ConfigResponse {
  tenantName: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
}

/**
 * Input for updating tenant config
 */
export interface UpdateConfigInput {
  tenantName?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  workingHoursStart?: string;
  workingHoursEnd?: string;
  systemOfMeasurement?: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * DiagnosticConfigService
 *
 * Purpose: Manage tenant configuration settings
 *
 * Responsibilities:
 * - Retrieve tenant configuration
 * - Update tenant configuration
 * - Provide fallback values when config not found
 *
 * Business Rules:
 * - Always return tenantName (with fallback)
 * - Maintain tenant isolation
 * - Only expose configured fields
 */
export class DiagnosticConfigService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get tenant configuration
   *
   * @param tenantId - Tenant identifier
   * @returns Tenant configuration with selected fields
   *
   * Business Logic:
   * - Returns tenantName, timezone, currency, dateFormat
   * - Provides fallback if config not found
   *
   * Validations:
   * - Tenant ID must be provided
   *
   * Side Effects:
   * - None
   */
  static async getConfig(tenantId: string): Promise<ConfigResponse> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const config = await db.tenantConfig.findUnique({
      where: { tenantId },
      select: {
        tenantName: true,
        timezone: true,
        currency: true,
        dateFormat: true,
      },
    });

    // Fallback if config not found
    if (!config) {
      return { tenantName: "Diagnostic Center" };
    }

    return config;
  }

  /**
   * Get full tenant configuration
   *
   * @param tenantId - Tenant identifier
   * @returns Complete tenant configuration
   */
  static async getFullConfig(tenantId: string): Promise<TenantConfig | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const config = await db.tenantConfig.findUnique({
      where: { tenantId },
    });

    return config;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update tenant configuration
   *
   * @param tenantId - Tenant identifier
   * @param data - Update data
   * @returns Updated tenant configuration
   *
   * Business Logic:
   * - Updates only provided fields
   * - Maintains existing values for unprovided fields
   */
  static async updateConfig(
    tenantId: string,
    data: UpdateConfigInput,
  ): Promise<TenantConfig> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify config exists
    const existing = await db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (!existing) {
      throw new Error("Tenant configuration not found");
    }

    // Update configuration
    const updated = await db.tenantConfig.update({
      where: { tenantId },
      data: {
        ...(data.tenantName !== undefined && { tenantName: data.tenantName }),
        ...(data.timezone !== undefined && { timezone: data.timezone }),
        ...(data.currency !== undefined && { currency: data.currency }),
        ...(data.dateFormat !== undefined && { dateFormat: data.dateFormat }),
        ...(data.workingHoursStart !== undefined && {
          workingHoursStart: data.workingHoursStart,
        }),
        ...(data.workingHoursEnd !== undefined && {
          workingHoursEnd: data.workingHoursEnd,
        }),
        ...(data.systemOfMeasurement !== undefined && {
          systemOfMeasurement: data.systemOfMeasurement,
        }),
      },
    });

    return updated;
  }
}
