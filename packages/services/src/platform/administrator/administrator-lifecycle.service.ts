/**
 * Administrator Lifecycle Service
 *
 * Handles administrator lifecycle operations (activate/deactivate/delete)
 */

import { managementDb } from "@healthai/database";
import { AdministratorOperationLogger } from "./administrator-logger";
import {
  getUserFromDatabase,
  updateUserInDatabase,
  deleteUserFromDatabase,
} from "./administrator-utils";
import type { Administrator } from "./administrator-types";

export class AdministratorLifecycleService {
  /**
   * Deactivate administrator
   */
  static async deactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    try {
      // 1. Update user in tenant database
      const user = await updateUserInDatabase(tenantId, userId, {
        isActive: false,
      });

      // 2. Sync with AuthIdentity
      try {
        await managementDb.authIdentity.update({
          where: { email: user.email },
          data: { isActive: false },
        });
      } catch (e) {
        console.warn(
          `Failed to sync deactivation to AuthIdentity for ${user.email}`,
          e,
        );
      }

      AdministratorOperationLogger.logSuccess("deactivate", {
        tenantId,
        userId,
        email: user.email,
      });

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError("deactivate", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  /**
   * Reactivate administrator
   */
  static async reactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    try {
      // 1. Update user in tenant database
      const user = await updateUserInDatabase(tenantId, userId, {
        isActive: true,
      });

      // 2. Sync with AuthIdentity
      try {
        await managementDb.authIdentity.update({
          where: { email: user.email },
          data: { isActive: true },
        });
      } catch (e) {
        console.warn(
          `Failed to sync reactivation to AuthIdentity for ${user.email}`,
          e,
        );
      }

      AdministratorOperationLogger.logSuccess("reactivate", {
        tenantId,
        userId,
        email: user.email,
      });

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError("reactivate", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  /**
   * Delete administrator (hard delete)
   */
  static async delete(tenantId: string, userId: string): Promise<void> {
    try {
      // 1. Get user email before deletion
      const user = await getUserFromDatabase(tenantId, userId);
      if (!user) {
        throw new Error("Administrator not found");
      }

      // 2. Delete user from tenant database
      await deleteUserFromDatabase(tenantId, userId);

      // 3. Delete AuthIdentity from management database
      try {
        await managementDb.authIdentity.delete({
          where: { email: user.email },
        });
      } catch (e) {
        console.warn(`Failed to delete AuthIdentity for ${user.email}`, e);
      }

      AdministratorOperationLogger.logSuccess("delete", {
        tenantId,
        userId,
        email: user.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError("delete", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }
}
