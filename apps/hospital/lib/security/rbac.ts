/**
 * Hospital Portal - Role-Based Access Control (RBAC) Service
 * Location: apps/hospital/lib/security/rbac.ts
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 11.1, 11.2, 11.4
 *
 * PURPOSE: Fine-grained authorization for hospital resources
 * Enforces least-privilege access to PHI/PII with Redis caching
 */

import { getHospitalTenantContext } from "@healthai/database";
import { getRedisClient } from "@healthai/services";

// ============================================================================
// CONSTANTS
// ============================================================================

const RBAC_CACHE_KEY_PREFIX = "rbac:permissions:";
const DEFAULT_CACHE_TTL_SECONDS = 300;
const CACHE_TTL_SECONDS = parseInt(
  process.env.RBAC_CACHE_TTL_SECONDS || String(DEFAULT_CACHE_TTL_SECONDS),
  10,
);

// ============================================================================
// ENUMS
// ============================================================================

/** Resource types matching Permission.resource in database */
export enum Resource {
  PATIENT = "patient",
  APPOINTMENT = "appointment",
  MEDICAL_RECORD = "medical_record",
  PRESCRIPTION = "prescription",
  LAB_ORDER = "lab_order",
  LAB_RESULT = "lab_result",
  BILLING = "billing",
  STAFF = "staff",
  DEPARTMENT = "department",
  INVENTORY = "inventory",
  REPORT = "report",
  SETTINGS = "settings",
  AUDIT_LOG = "audit_log",
  ROLE = "role",
  ADMISSION = "admission",
  HOSPITAL_CONFIG = "hospital_config",
  FINANCIAL_REPORTS = "financial_reports",
}

/** Actions matching Permission.action in database */
export enum Action {
  CREATE = "create",
  READ = "read",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  EXPORT = "export",
  PRINT = "print",
  APPROVE = "approve",
  ASSIGN = "assign",
  CANCEL = "cancel",
}

// ============================================================================
// TYPES
// ============================================================================

export interface AuthzResult {
  allowed: boolean;
  reason?: string;
}

export interface ModuleAccess {
  [moduleName: string]: {
    canAccess: boolean;
    permissions: string[];
  };
}

export interface RoleResponse {
  id: string;
  name: string;
  displayName: string;
  isSystemRole: boolean;
}

// ============================================================================
// MODULE-TO-PERMISSION MAPPING
// ============================================================================

const MODULE_PERMISSION_MAP: Record<string, string[]> = {
  dashboard: ["patient:read", "appointment:read"], // Dashboard needs basic read access
  patients: ["patient:read", "patient:list"],
  appointments: ["appointment:read", "appointment:list"],
  opd: ["appointment:read", "appointment:list"],
  ipd: ["admission:read", "admission:list"],
  emergency: ["patient:read", "appointment:read"], // Emergency needs patient and appointment access
  billing: ["billing:read", "billing:list"],
  reports: ["audit_log:read", "financial_reports:read"],
  staff: ["staff:read", "staff:list"],
  settings: ["hospital_config:read", "role:read"],
};

// ============================================================================
// RBAC SERVICE
// ============================================================================

export class RBACService {
  /** Check if user has permission for a resource action */
  static async checkPermission(
    tenantId: string,
    userId: string,
    resource: string,
    action: string,
  ): Promise<AuthzResult> {
    const requiredPermission = `${resource}:${action}`;
    const permissions = await this.getUserPermissions(tenantId, userId);
    const allowed = permissions.includes(requiredPermission);
    return {
      allowed,
      reason: allowed ? undefined : `Missing permission: ${requiredPermission}`,
    };
  }

  /** Get all effective permissions for a user (cache-first) */
  static async getUserPermissions(
    tenantId: string,
    userId: string,
  ): Promise<string[]> {
    const cached = await this.getFromCache(tenantId, userId);
    if (cached !== null) return cached;

    const permissions = await this.queryPermissionsFromDb(tenantId, userId);
    await this.setCache(tenantId, userId, permissions);
    return permissions;
  }

  /** Get all active roles for a user */
  static async getUserRoles(
    tenantId: string,
    userId: string,
  ): Promise<RoleResponse[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();

    const userRoles = await db.userRole.findMany({
      where: {
        userId,
        tenantId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            displayName: true,
            isSystemRole: true,
            isActive: true,
          },
        },
      },
    });

    return userRoles
      .filter((ur) => ur.role.isActive)
      .map((ur) => ({
        id: ur.role.id,
        name: ur.role.name,
        displayName: ur.role.displayName,
        isSystemRole: ur.role.isSystemRole,
      }));
  }

  /** Check if user has a specific permission */
  static async hasPermission(
    tenantId: string,
    userId: string,
    permission: string,
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(tenantId, userId);
    return permissions.includes(permission);
  }

  /** Get module access for UI navigation */
  static async getModuleAccess(
    tenantId: string,
    userId: string,
  ): Promise<ModuleAccess> {
    const userPermissions = await this.getUserPermissions(tenantId, userId);
    const userPermissionSet = new Set(userPermissions);
    const moduleAccess: ModuleAccess = {};

    for (const [moduleName, requiredPermissions] of Object.entries(
      MODULE_PERMISSION_MAP,
    )) {
      const matchingPermissions = requiredPermissions.filter((p) =>
        userPermissionSet.has(p),
      );
      moduleAccess[moduleName] = {
        canAccess: matchingPermissions.length > 0,
        permissions: matchingPermissions,
      };
    }
    return moduleAccess;
  }

  /** Invalidate user's permission cache */
  static async invalidateUserCache(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    try {
      const redis = getRedisClient();
      const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;
      await redis.del(cacheKey);
    } catch (error) {
      console.error("[RBACService] Failed to invalidate cache:", error);
    }
  }

  /**
   * Invalidate cache for ALL users with a specific role
   * Called when RolePermission is created/updated/deleted
   * Requirements: 11.3, 11.5
   *
   * @param tenantId - Hospital tenant ID
   * @param roleId - Role ID whose users need cache invalidation
   */
  static async invalidateRoleCache(
    tenantId: string,
    roleId: string,
  ): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const now = new Date();

      // Query all active UserRoles for this role
      const userRoles = await db.userRole.findMany({
        where: {
          roleId,
          tenantId,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: { userId: true },
      });

      if (userRoles.length === 0) {
        return;
      }

      // Delete cache keys for all affected users
      const redis = getRedisClient();
      const cacheKeys = userRoles.map(
        (ur) => `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${ur.userId}`,
      );

      // Use pipeline for efficient batch deletion
      const pipeline = redis.pipeline();
      for (const key of cacheKeys) {
        pipeline.del(key);
      }
      await pipeline.exec();

      console.log(
        `[RBACService] Invalidated cache for ${userRoles.length} users with role ${roleId}`,
      );
    } catch (error) {
      // Log but don't fail - cache invalidation is best-effort
      console.error("[RBACService] Failed to invalidate role cache:", error);
    }
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  private static async getFromCache(
    tenantId: string,
    userId: string,
  ): Promise<string[] | null> {
    try {
      const redis = getRedisClient();
      const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;
      const cached = await redis.get(cacheKey);
      return cached ? (JSON.parse(cached) as string[]) : null;
    } catch (error) {
      console.error(
        "[RBACService] Cache read failed, falling back to DB:",
        error,
      );
      return null;
    }
  }

  private static async setCache(
    tenantId: string,
    userId: string,
    permissions: string[],
  ): Promise<void> {
    try {
      const redis = getRedisClient();
      const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;
      await redis.setex(
        cacheKey,
        CACHE_TTL_SECONDS,
        JSON.stringify(permissions),
      );
    } catch (error) {
      console.error("[RBACService] Cache write failed:", error);
    }
  }

  /**
   * Query effective permissions from database
   * Joins: user_roles -> roles -> role_permissions -> permissions
   * Filters: isActive=true, non-expired
   */
  private static async queryPermissionsFromDb(
    tenantId: string,
    userId: string,
  ): Promise<string[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();

    const userRoles = await db.userRole.findMany({
      where: {
        userId,
        tenantId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              where: { isActive: true },
              include: {
                permission: {
                  select: { resource: true, action: true, isActive: true },
                },
              },
            },
          },
        },
      },
    });

    const permissionSet = new Set<string>();
    for (const userRole of userRoles) {
      if (!userRole.role.isActive) continue;
      for (const rp of userRole.role.rolePermissions) {
        if (!rp.permission.isActive) continue;
        permissionSet.add(`${rp.permission.resource}:${rp.permission.action}`);
      }
    }
    return Array.from(permissionSet);
  }
}

/** Helper function to create permission string */
export function permission(resource: Resource, action: Action): string {
  return `${resource}:${action}`;
}

// Re-export middleware from separate file for convenience
export {
  requirePermission,
  requireAllPermissions,
  requireAnyPermission,
  type ServerSession,
  type MiddlewareResult,
} from "./rbac-middleware";
