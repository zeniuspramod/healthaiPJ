/**
 * Branding Query Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Service for querying tenant branding configuration
 * Follows ADR-001: Service Layer Pattern
 * Single Responsibility: READ operations only
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type TenantConfig = DiagnosticTypes.TenantConfig;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Branding configuration response type
 * Returns only branding-related fields
 */
export interface BrandingConfig {
  legalName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  gstin: string | null;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  updatedAt: Date;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * BrandingQueryService
 *
 * Purpose: Query tenant branding configuration
 *
 * Responsibilities:
 * - Retrieve branding configuration
 * - Return only branding-related fields
 * - Handle null values gracefully
 *
 * Business Rules:
 * - All branding fields are optional
 * - Returns null for unpopulated fields
 * - Maintains tenant isolation
 */
export class BrandingQueryService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get branding configuration
   *
   * @param tenantId - Tenant identifier
   * @returns Branding configuration with all branding fields
   *
   * Business Logic:
   * - Returns all branding-related fields from TenantConfig
   * - Returns null for unpopulated fields
   * - Always returns updatedAt timestamp
   *
   * Validations:
   * - Tenant ID must be provided
   * - Configuration must exist
   *
   * Side Effects:
   * - None
   */
  static async getBrandingConfig(tenantId: string): Promise<BrandingConfig> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const config = await db.tenantConfig.findUnique({
      where: { tenantId },
      select: {
        legalName: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        gstin: true,
        phone: true,
        email: true,
        logoUrl: true,
        updatedAt: true,
      },
    });

    if (!config) {
      throw new Error("Tenant configuration not found");
    }

    return config;
  }

  /**
   * Check if branding configuration is complete
   *
   * @param tenantId - Tenant identifier
   * @returns True if all required branding fields are populated
   *
   * Business Logic:
   * - Checks if legalName, addressLine1, city, state, postalCode, gstin, phone, email are populated
   * - Logo is optional
   *
   * Validations:
   * - Tenant ID must be provided
   *
   * Side Effects:
   * - None
   */
  static async isBrandingComplete(tenantId: string): Promise<boolean> {
    const config = await this.getBrandingConfig(tenantId);

    return !!(
      config.legalName &&
      config.addressLine1 &&
      config.city &&
      config.state &&
      config.postalCode &&
      config.gstin &&
      config.phone &&
      config.email
    );
  }
}
