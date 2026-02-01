/**
 * Branding Logo Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Service for managing tenant logo uploads
 * Follows ADR-001: Service Layer Pattern
 * Single Responsibility: LOGO management only
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { StorageService } from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Logo upload result
 */
export interface LogoUploadResult {
  logoUrl: string;
  message: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * BrandingLogoService
 *
 * Purpose: Manage tenant logo uploads and deletions
 *
 * Responsibilities:
 * - Upload logo to cloud storage
 * - Update logoUrl in TenantConfig
 * - Delete logo from cloud storage
 * - Clean up old logos on replacement
 *
 * Business Rules:
 * - Logo files stored at: tenants/{tenantId}/branding/{filename}
 * - Old logo is deleted when new logo is uploaded
 * - Logo URL is set to null when deleted
 */
export class BrandingLogoService {
  // ==========================================================================
  // LOGO OPERATIONS
  // ==========================================================================

  /**
   * Upload logo and update configuration
   *
   * @param tenantId - Tenant identifier
   * @param filename - Logo filename
   * @param fileBuffer - File buffer
   * @param contentType - MIME type
   * @returns Logo URL
   *
   * Business Logic:
   * - Uploads file to cloud storage
   * - Updates TenantConfig.logoUrl
   * - Deletes old logo if exists
   * - Uses transaction for atomicity
   *
   * Validations:
   * - Tenant ID must be provided
   * - Configuration must exist
   * - File buffer must be valid
   *
   * Side Effects:
   * - Uploads file to cloud storage
   * - Updates TenantConfig record
   * - Deletes old logo file
   */
  static async uploadLogo(
    tenantId: string,
    filename: string,
    fileBuffer: Buffer,
    contentType: string,
  ): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get existing config
      const existing = await tx.tenantConfig.findUnique({
        where: { tenantId },
        select: { logoUrl: true },
      });

      if (!existing) {
        throw new Error("Tenant configuration not found");
      }

      // Step 2: Upload new logo to storage
      const storagePath = `tenants/${tenantId}/branding/${filename}`;
      const uploadResult = await StorageService.uploadFile(
        storagePath,
        fileBuffer,
        contentType,
      );

      if (!uploadResult.success || !uploadResult.url) {
        throw new Error(
          uploadResult.error || "Failed to upload logo to storage",
        );
      }

      const logoUrl = uploadResult.url;

      // Step 3: Update TenantConfig with new logo URL
      await tx.tenantConfig.update({
        where: { tenantId },
        data: { logoUrl },
      });

      // Step 4: Delete old logo if exists (best effort, don't fail transaction)
      if (existing.logoUrl) {
        try {
          await this.deleteLogoFile(existing.logoUrl);
        } catch (error) {
          console.warn(
            `[BrandingLogoService] Failed to delete old logo: ${error}`,
          );
          // Continue - old logo cleanup failure shouldn't block upload
        }
      }

      return logoUrl;
    });
  }

  /**
   * Delete logo and update configuration
   *
   * @param tenantId - Tenant identifier
   * @returns void
   *
   * Business Logic:
   * - Deletes logo file from cloud storage
   * - Sets TenantConfig.logoUrl to null
   * - Uses transaction for atomicity
   *
   * Validations:
   * - Tenant ID must be provided
   * - Configuration must exist
   * - Logo must exist
   *
   * Side Effects:
   * - Deletes file from cloud storage
   * - Updates TenantConfig record
   */
  static async deleteLogo(tenantId: string): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get existing config
      const existing = await tx.tenantConfig.findUnique({
        where: { tenantId },
        select: { logoUrl: true },
      });

      if (!existing) {
        throw new Error("Tenant configuration not found");
      }

      if (!existing.logoUrl) {
        throw new Error("No logo to delete");
      }

      // Step 2: Delete logo from storage
      await this.deleteLogoFile(existing.logoUrl);

      // Step 3: Update TenantConfig to remove logo URL
      await tx.tenantConfig.update({
        where: { tenantId },
        data: { logoUrl: null },
      });
    });
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * Delete logo file from storage
   *
   * @param logoUrl - Logo URL to delete
   * @returns void
   *
   * Purpose: Extract storage path from URL and delete file
   */
  private static async deleteLogoFile(logoUrl: string): Promise<void> {
    // Extract storage path from URL
    // URL format: https://cdn.example.com/tenants/{tenantId}/branding/{filename}
    // We need: tenants/{tenantId}/branding/{filename}
    const urlParts = logoUrl.split("/");
    const tenantsIndex = urlParts.findIndex((part) => part === "tenants");

    if (tenantsIndex === -1) {
      throw new Error("Invalid logo URL format");
    }

    const storagePath = urlParts.slice(tenantsIndex).join("/");
    await StorageService.deleteFile(storagePath);
  }
}
