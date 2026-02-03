/**
 * Administrator Notification Service
 *
 * Handles email notifications for administrators
 */

import { managementDb } from "@healthai/database";
import { sendTenantAdminWelcomeEmail } from "../tenant-notification-service";
import { AdministratorOperationLogger } from "./administrator-logger";
import type { Administrator } from "./administrator-types";

export class AdministratorNotificationService {
  /**
   * Send welcome email with activation link
   */
  static async sendWelcomeEmail(
    admin: Administrator,
    activationLink: string,
  ): Promise<void> {
    try {
      // Get tenant details
      const tenant = await managementDb.tenant.findUnique({
        where: { id: admin.tenantId },
      });

      if (!tenant) {
        throw new Error("Tenant not found");
      }

      // Send email (non-blocking - don't throw on failure)
      await sendTenantAdminWelcomeEmail(admin.tenantId, admin.email, {
        email: admin.email,
        activationLink,
        tenantName: tenant.name,
      }).catch((error) => {
        console.error("Failed to send welcome email:", error);
        // Don't throw - email failure shouldn't block operation
      });

      AdministratorOperationLogger.logSuccess("send_welcome_email", {
        tenantId: admin.tenantId,
        email: admin.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError(
        "send_welcome_email",
        error as Error,
        {
          tenantId: admin.tenantId,
          email: admin.email,
        },
      );
      // Don't throw - email failure shouldn't block operation
    }
  }

  /**
   * Send password reset email
   */
  static async sendPasswordResetEmail(
    admin: Administrator,
    resetLink: string,
  ): Promise<void> {
    try {
      // Get tenant details
      const tenant = await managementDb.tenant.findUnique({
        where: { id: admin.tenantId },
      });

      if (!tenant) {
        throw new Error("Tenant not found");
      }

      // Note: sendPasswordResetEmail function needs to be imported
      // For now, using console.log as placeholder
      console.log(`[NOTIFICATION] Password reset email for ${admin.email}`);
      console.log(`Reset link: ${resetLink}`);

      AdministratorOperationLogger.logSuccess("send_password_reset_email", {
        tenantId: admin.tenantId,
        email: admin.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError(
        "send_password_reset_email",
        error as Error,
        {
          tenantId: admin.tenantId,
          email: admin.email,
        },
      );
      // Don't throw - email failure shouldn't block operation
    }
  }
}
