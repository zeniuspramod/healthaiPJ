/**
 * UserRole Service
 * Location: apps/hospital/services/user-role/user-role.service.ts
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 *
 * Business logic for UserRole operations (role assignment/revocation).
 * Includes validation, cache invalidation, and audit logging.
 */

import { getHospitalTenantContext } from "@healthai/database";
import { getRedisClient } from "@healthai/services";
import {
  UserRoleRepository,
  type UserRoleWithRole,
} from "./user-role.repository";
import {
  type AssignUserRoleRequest,
  type UserRoleResponse,
  type QueryUserRoleParams,
  validateAssignUserRoleRequest,
} from "./user-role.contract";
import {
  userRoleNotFoundError,
  userRoleAlreadyExistsError,
  invalidRoleError,
  invalidUserError,
} from "./user-role.errors";
import { RoleRepository } from "../role/role.repository";
import { AuditLogger } from "@/lib/security/audit-logger";

// ============================================================================
// CONSTANTS
// ============================================================================

const RBAC_CACHE_KEY_PREFIX = "rbac:permissions:";

// ============================================================================
// TYPES
// ============================================================================

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

// ============================================================================
// SERVICE
// ============================================================================

export class UserRoleService {
  // ---------------------------------------------------------------------------
  // ASSIGN ROLE (Requirement 3.3)
  // ---------------------------------------------------------------------------

  /**
   * Assign a role to a user
   *
   * Business Rules:
   * - Role must exist and be active
   * - User must exist
   * - No duplicate active assignment allowed
   * - Cache must be invalidated after assignment
   * - Audit log must be created
   *
   * @param tenantId - Hospital tenant ID
   * @param input - Role assignment data (userId, roleId, expiresAt?)
   * @param assignedBy - ID of user performing the assignment
   * @returns Created UserRole response
   */
  static async assignRole(
    tenantId: string,
    input: AssignUserRoleRequest,
    assignedBy: string,
  ): Promise<UserRoleResponse> {
    // 1. Validate input
    const data = validateAssignUserRoleRequest(input);

    // 2. Validate role exists and is active
    const role = await RoleRepository.findById(tenantId, data.roleId);
    if (!role || !role.isActive) {
      throw invalidRoleError(data.roleId);
    }

    // 3. Validate user exists
    const userExists = await this.userExists(tenantId, data.userId);
    if (!userExists) {
      throw invalidUserError(data.userId);
    }

    // 4. Check for duplicate active assignment
    const existingActive = await UserRoleRepository.existsActive(
      tenantId,
      data.userId,
      data.roleId,
    );
    if (existingActive) {
      throw userRoleAlreadyExistsError(data.userId, data.roleId);
    }

    // 5. Create UserRole record
    const created = await UserRoleRepository.create(tenantId, data, assignedBy);

    // 6. Invalidate RBAC cache for user
    await this.invalidateUserCache(tenantId, data.userId);

    // 7. Log audit event
    await AuditLogger.logConfigChange({
      tenantId,
      userId: assignedBy,
      resource: "user_role",
      resourceId: created.id,
      newValues: {
        userId: data.userId,
        roleId: data.roleId,
        roleName: role.displayName,
        assignedBy,
        expiresAt: data.expiresAt ?? null,
      },
      description: `Assigned role "${role.displayName}" to user`,
    });

    return this.toResponse(created);
  }

  // ---------------------------------------------------------------------------
  // REVOKE ROLE (Requirement 3.4)
  // ---------------------------------------------------------------------------

  /**
   * Revoke a role from a user (soft delete)
   *
   * Business Rules:
   * - UserRole must exist
   * - Sets isActive=false (NOT hard delete)
   * - Cache must be invalidated after revocation
   * - Audit log must be created with reason
   *
   * @param tenantId - Hospital tenant ID
   * @param userRoleId - ID of the UserRole to revoke
   * @param revokedBy - ID of user performing the revocation
   * @param reason - Reason for revocation
   * @returns Revoked UserRole response
   */
  static async revokeRole(
    tenantId: string,
    userRoleId: string,
    revokedBy: string,
    reason: string,
  ): Promise<UserRoleResponse> {
    // 1. Validate UserRole exists
    const existing = await UserRoleRepository.findById(tenantId, userRoleId);
    if (!existing) {
      throw userRoleNotFoundError(userRoleId);
    }

    // 2. Deactivate (soft delete)
    const deactivated = await UserRoleRepository.deactivate(
      tenantId,
      userRoleId,
    );

    // 3. Invalidate RBAC cache for user
    await this.invalidateUserCache(tenantId, existing.userId);

    // 4. Log audit event
    await AuditLogger.logConfigChange({
      tenantId,
      userId: revokedBy,
      resource: "user_role",
      resourceId: userRoleId,
      oldValues: { isActive: true },
      newValues: { isActive: false, reason },
      description: `Revoked role "${existing.role.displayName}" from user: ${reason}`,
    });

    return this.toResponse(deactivated);
  }

  // ---------------------------------------------------------------------------
  // GET USER ROLES (Requirement 3.2)
  // ---------------------------------------------------------------------------

  /**
   * Get all active roles for a user
   *
   * @param tenantId - Hospital tenant ID
   * @param userId - User ID to get roles for
   * @returns Array of active UserRole responses
   */
  static async getUserRoles(
    tenantId: string,
    userId: string,
  ): Promise<UserRoleResponse[]> {
    const userRoles = await UserRoleRepository.findActiveByUserId(
      tenantId,
      userId,
    );
    return userRoles.map((ur) => this.toResponse(ur));
  }

  // ---------------------------------------------------------------------------
  // GET ROLE USERS (Requirement 3.2)
  // ---------------------------------------------------------------------------

  /**
   * Get all users with a specific role
   *
   * @param tenantId - Hospital tenant ID
   * @param roleId - Role ID to get users for
   * @returns Array of UserRole responses
   */
  static async getRoleUsers(
    tenantId: string,
    roleId: string,
  ): Promise<UserRoleResponse[]> {
    const userRoles = await UserRoleRepository.findByRoleId(tenantId, roleId);
    return userRoles.map((ur) => this.toResponse(ur));
  }

  // ---------------------------------------------------------------------------
  // LIST WITH PAGINATION
  // ---------------------------------------------------------------------------

  /**
   * List UserRoles with filters and pagination
   *
   * @param tenantId - Hospital tenant ID
   * @param params - Query parameters
   * @returns Paginated UserRole responses
   */
  static async list(
    tenantId: string,
    params: QueryUserRoleParams,
  ): Promise<PaginatedResult<UserRoleResponse>> {
    const { page, pageSize } = params;
    const { data, total } = await UserRoleRepository.findMany(tenantId, params);
    const totalPages = Math.ceil(total / pageSize);

    return {
      data: data.map((item) => this.toResponse(item)),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // GET BY ID
  // ---------------------------------------------------------------------------

  /**
   * Get a UserRole by ID
   *
   * @param tenantId - Hospital tenant ID
   * @param id - UserRole ID
   * @returns UserRole response
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<UserRoleResponse> {
    const userRole = await UserRoleRepository.findById(tenantId, id);
    if (!userRole) {
      throw userRoleNotFoundError(id);
    }
    return this.toResponse(userRole);
  }

  // ---------------------------------------------------------------------------
  // CACHE INVALIDATION (Requirement 11.2)
  // ---------------------------------------------------------------------------

  /**
   * Invalidate RBAC cache for a user
   *
   * @param tenantId - Hospital tenant ID
   * @param userId - User ID to invalidate cache for
   */
  static async invalidateUserCache(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    try {
      const redis = getRedisClient();
      const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;
      await redis.del(cacheKey);
    } catch (error) {
      // Log but don't fail - cache invalidation is best-effort
      console.error("[UserRoleService] Failed to invalidate cache:", error);
    }
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Check if a user exists in the hospital database
   */
  private static async userExists(
    tenantId: string,
    userId: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const count = await db.user.count({ where: { id: userId, tenantId } });
    return count > 0;
  }

  /**
   * Transform database entity to API response
   */
  private static toResponse(entity: UserRoleWithRole): UserRoleResponse {
    return {
      id: entity.id,
      userId: entity.userId,
      roleId: entity.roleId,
      roleName: entity.role.name,
      roleDisplayName: entity.role.displayName,
      assignedBy: entity.assignedBy,
      assignedAt: entity.assignedAt,
      expiresAt: entity.expiresAt,
      isActive: entity.isActive,
    };
  }
}
