/**
 * UserRole Repository
 * Location: apps/hospital/services/user-role/user-role.repository.ts
 * Requirements: 2.1, 2.2, 2.3, 2.4
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  AssignUserRoleRequest,
  QueryUserRoleParams,
} from "./user-role.contract";

// ============================================================================
// TYPES
// ============================================================================

export interface UserRoleWithRole {
  id: string;
  tenantId: string;
  userId: string;
  roleId: string;
  assignedBy: string | null;
  assignedAt: Date;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  role: { id: string; name: string; displayName: string; isActive: boolean };
}

interface PaginatedResult<T> {
  data: T[];
  total: number;
}

interface UpdateUserRoleData {
  expiresAt?: Date | null;
  isActive?: boolean;
}

const ROLE_SELECT = {
  role: { select: { id: true, name: true, displayName: true, isActive: true } },
};

// ============================================================================
// REPOSITORY
// ============================================================================

export class UserRoleRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Create a new UserRole assignment
   */
  static async create(
    tenantId: string,
    data: AssignUserRoleRequest,
    assignedBy: string,
  ): Promise<UserRoleWithRole> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.create({
      data: {
        tenantId,
        userId: data.userId,
        roleId: data.roleId,
        assignedBy,
        assignedAt: new Date(),
        expiresAt: data.expiresAt ?? null,
        isActive: true,
      },
      include: ROLE_SELECT,
    });
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /** Find UserRole by ID */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<UserRoleWithRole | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.findUnique({
      where: { id, tenantId },
      include: ROLE_SELECT,
    });
  }

  /** Find all UserRoles for a user */
  static async findByUserId(
    tenantId: string,
    userId: string,
  ): Promise<UserRoleWithRole[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.findMany({
      where: { tenantId, userId },
      include: ROLE_SELECT,
      orderBy: { assignedAt: "desc" },
    });
  }

  /** Find all UserRoles for a role */
  static async findByRoleId(
    tenantId: string,
    roleId: string,
  ): Promise<UserRoleWithRole[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.findMany({
      where: { tenantId, roleId },
      include: ROLE_SELECT,
      orderBy: { assignedAt: "desc" },
    });
  }

  /** Find active, non-expired UserRoles for a user */
  static async findActiveByUserId(
    tenantId: string,
    userId: string,
  ): Promise<UserRoleWithRole[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();
    return db.userRole.findMany({
      where: {
        tenantId,
        userId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        role: { isActive: true },
      },
      include: ROLE_SELECT,
      orderBy: { assignedAt: "desc" },
    });
  }

  /** Find UserRoles with pagination and filters */
  static async findMany(
    tenantId: string,
    params: QueryUserRoleParams,
  ): Promise<PaginatedResult<UserRoleWithRole>> {
    const { db } = await getHospitalTenantContext(tenantId);
    const { page, pageSize, sortBy, sortOrder } = params;
    const where = this.buildWhereClause(tenantId, params);

    const [data, total] = await Promise.all([
      db.userRole.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy:
          sortBy === "roleName"
            ? { role: { name: sortOrder } }
            : { [sortBy]: sortOrder },
        include: ROLE_SELECT,
      }),
      db.userRole.count({ where }),
    ]);

    return { data, total };
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  /** Update a UserRole */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateUserRoleData,
  ): Promise<UserRoleWithRole> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.update({
      where: { id, tenantId },
      data: { ...data, updatedAt: new Date() },
      include: ROLE_SELECT,
    });
  }

  /** Deactivate a UserRole (soft delete) */
  static async deactivate(
    tenantId: string,
    id: string,
  ): Promise<UserRoleWithRole> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.update({
      where: { id, tenantId },
      data: { isActive: false, updatedAt: new Date() },
      include: ROLE_SELECT,
    });
  }

  // ---------------------------------------------------------------------------
  // EXISTENCE CHECKS
  // ---------------------------------------------------------------------------

  /** Check if an active UserRole exists for user and role combination */
  static async existsActive(
    tenantId: string,
    userId: string,
    roleId: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();
    const count = await db.userRole.count({
      where: {
        tenantId,
        userId,
        roleId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    });
    return count > 0;
  }

  /** Check if a UserRole exists by ID */
  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const count = await db.userRole.count({ where: { id, tenantId } });
    return count > 0;
  }

  // ---------------------------------------------------------------------------
  // QUERY BUILDERS (Private)
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: QueryUserRoleParams,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId };
    const now = new Date();

    if (params.userId) where.userId = params.userId;
    if (params.roleId) where.roleId = params.roleId;
    if (params.isActive !== undefined) where.isActive = params.isActive;
    if (!params.includeExpired) {
      where.OR = [{ expiresAt: null }, { expiresAt: { gt: now } }];
    }

    return where;
  }
}
