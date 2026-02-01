/**
 * Branding Update Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Service for updating tenant branding configuration
 * Follows ADR-001: Service Layer Pattern
 * Single Responsibility: UPDATE operations only
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

type TenantConfig = DiagnosticTypes.TenantConfig;

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input for updating branding configuration
 * All fields are required for complete branding setup
 */
export interface UpdateBrandingInput {
  legalName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  gstin: string;
  phone: string;
  email: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * BrandingUpdateService
 *
 * Purpose: Update tenant branding configuration
 *
 * Responsibilities:
 * - Update branding fields in TenantConfig
 * - Validate configuration exists
 * - Return updated configuration
 *
 * Business Rules:
 * - Only updates branding fields
 * - Does not modify other TenantConfig fields
 * - All provided fields are updated atomically
 */
export class BrandingUpdateService {
  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update branding configuration
   *
   * @param tenantId - Tenant identifier
   * @param data - Branding configuration data
   * @returns Updated tenant configuration
   *
   * Business Logic:
   * - Updates only branding-related fields
   * - Preserves other TenantConfig fields
   * - Updates updatedAt timestamp automatically
   *
   * Validations:
   * - Tenant ID must be provided
   * - Configuration must exist
   * - All required fields must be provided
   *
   * Side Effects:
   * - Updates TenantConfig record
   * - Triggers updatedAt timestamp update
   */
  static async updateBrandingConfig(
    tenantId: string,
    data: UpdateBrandingInput,
  ): Promise<TenantConfig> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify config exists
    const existing = await db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (!existing) {
      throw new Error("Tenant configuration not found");
    }

    // Update branding configuration
    const updated = await db.tenantConfig.update({
      where: { tenantId },
      data: {
        legalName: data.legalName,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2 || null,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        gstin: data.gstin,
        phone: data.phone,
        email: data.email,
      },
    });

    return updated;
  }
}
