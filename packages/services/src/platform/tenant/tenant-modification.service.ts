/**
 * Tenant Modification Service
 *
 * Responsibility: Update tenant records
 *
 * Business Rules:
 * - Validates status transitions
 * - Logs audit actions
 * - Sends notification emails
 * - Soft delete (status change to suspended)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import type { Tenant, UpdateTenantInput } from "./tenant-types";
import {
  isValidStatusTransition,
  VALID_STATUS_TRANSITIONS,
} from "./tenant-utils";
import {
  InvalidStatusTransitionError,
  TenantNotFoundError,
} from "./tenant-types";
import { TenantOperationLogger } from "./tenant-logger";
import { AuditService } from "../audit-service";
import { sendTenantStatusChangeEmail } from "../tenant-notification-service";

/**
 * TenantModificationService
 *
 * Purpose: Handle tenant update operations
 *
 * Responsibilities:
 * - Update tenant records
 * - Update tenant status with validation
 * - Delete tenants (soft delete)
 * - Log audit actions
 */
export class TenantModificationService {
  /**
   * Update tenant
   *
   * @param id - Tenant ID
   * @param data - Update data
   * @param performedBy - User ID performing the action
   * @returns Updated tenant
   */
  static async update(
    id: string,
    data: UpdateTenantInput,
    performedBy: string,
  ): Promise<Tenant> {
    try {
      // Get current state for audit
      const currentTenant = await managementDb.tenant.findUnique({
        where: { id },
      });

      if (!currentTenant) {
        throw new TenantNotFoundError(id);
      }

      // Update tenant
      const updatedTenant = await managementDb.tenant.update({
        where: { id },
        data,
      });

      // Audit log (non-blocking)
      AuditService.logAction(performedBy, "update", "tenant", id, {
        afterState: {
          changes: Object.keys(data).filter(
            (k) => (data as any)[k] !== (currentTenant as any)[k],
          ),
        },
      }).catch((error) => {
        TenantOperationLogger.logWarning(
          "audit_log",
          "Failed to create audit log for tenant update",
          { tenantId: id, error: error.message },
        );
      });

      TenantOperationLogger.logStep("tenant_updated", {
        tenantId: id,
        tenantName: updatedTenant.name,
        performedBy,
      });

      return updatedTenant;
    } catch (error) {
      TenantOperationLogger.logError("tenant_update", error as Error, {
        tenantId: id,
        performedBy,
      });
      throw error;
    }
  }

  /**
   * Update tenant status with validation
   *
   * @param tenantId - Tenant ID
   * @param status - New status
   * @param reason - Reason for status change (optional)
   * @param performedBy - User ID performing the action (optional)
   * @returns Updated tenant
   */
  static async updateStatus(
    tenantId: string,
    status: "active" | "suspended" | "trial" | "deactivated",
    reason?: string,
    performedBy?: string,
  ): Promise<Tenant> {
    try {
      // Get current tenant
      const tenant = await managementDb.tenant.findUnique({
        where: { id: tenantId },
      });

      if (!tenant) {
        throw new TenantNotFoundError(tenantId);
      }

      // Validate status transition
      if (!isValidStatusTransition(tenant.status, status)) {
        throw new InvalidStatusTransitionError(tenant.status, status);
      }

      // Update status
      const updatedTenant = await managementDb.tenant.update({
        where: { id: tenantId },
        data: { status },
      });

      // Send status change notification email (non-blocking)
      sendTenantStatusChangeEmail(tenantId, tenant.email, {
        tenantName: tenant.name,
        oldStatus: tenant.status,
        newStatus: status,
        reason,
      }).catch((error) => {
        TenantOperationLogger.logWarning(
          "status_change_email",
          "Failed to send status change email",
          {
            tenantId,
            error: error.message,
          },
        );
      });

      // Audit log (non-blocking)
      if (performedBy) {
        AuditService.logTenantStatusChange(
          performedBy,
          tenantId,
          tenant.status,
          status,
          reason,
        ).catch((error) => {
          TenantOperationLogger.logWarning(
            "audit_log",
            "Failed to create audit log for tenant status change",
            { tenantId, error: error.message },
          );
        });
      }

      TenantOperationLogger.logStep("tenant_status_updated", {
        tenantId,
        oldStatus: tenant.status,
        newStatus: status,
        reason,
      });

      return updatedTenant;
    } catch (error) {
      TenantOperationLogger.logError("tenant_status_update", error as Error, {
        tenantId,
        newStatus: status,
      });
      throw error;
    }
  }

  /**
   * Delete tenant (soft delete via status change)
   *
   * @param id - Tenant ID
   * @param performedBy - User ID performing the action
   * @returns Deleted tenant
   */
  static async delete(id: string, performedBy: string): Promise<Tenant> {
    try {
      const deletedTenant = await managementDb.tenant.update({
        where: { id },
        data: {
          status: "suspended", // Soft delete
        },
      });

      // Audit log (non-blocking)
      AuditService.logAction(performedBy, "delete", "tenant", id, {
        afterState: { type: "soft_delete" },
      }).catch((error) => {
        TenantOperationLogger.logWarning(
          "audit_log",
          "Failed to create audit log for tenant deletion",
          { tenantId: id, error: error.message },
        );
      });

      TenantOperationLogger.logStep("tenant_deleted", {
        tenantId: id,
        tenantName: deletedTenant.name,
        performedBy,
      });

      return deletedTenant;
    } catch (error) {
      TenantOperationLogger.logError("tenant_delete", error as Error, {
        tenantId: id,
        performedBy,
      });
      throw error;
    }
  }

  /**
   * Update tenant settings
   *
   * @param tenantId - Tenant ID
   * @param settings - Settings to update
   * @param performedBy - User ID performing the action
   * @returns Promise<void>
   */
  static async updateSettings(
    tenantId: string,
    settings: any,
    performedBy: string,
  ): Promise<void> {
    try {
      // Map settings to tenant fields
      const updateData: any = {};
      if (settings.name) updateData.name = settings.name;
      if (settings.logo) updateData.logo = settings.logo;
      if (settings.website) updateData.website = settings.website;

      if (Object.keys(updateData).length > 0) {
        await this.update(tenantId, updateData, performedBy);
      }

      TenantOperationLogger.logStep("tenant_settings_updated", {
        tenantId,
        performedBy,
      });
    } catch (error) {
      TenantOperationLogger.logError("tenant_settings_update", error as Error, {
        tenantId,
        performedBy,
      });
      throw error;
    }
  }
}
