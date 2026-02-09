/**
 * Role Repository
 * Location: apps/hospital/services/role/role.repository.ts
 * Requirements: 7.1, 7.3, 7.4, 7.5, 7.7, 7.10
 * CRITICAL: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext, sharedHospitalDb } from "@healthai/database";
import type {
  CreateRoleRequest,
  UpdateRoleRequest,
  QueryRoleParams,
  QueryPermissionsParams,
  PermissionAssignment,
} from "./role.contract";

// ============================================================================
// TYPES
// ============================================================================

interface PaginatedResult<T> {
  data: T[];
  total: number;
}

interface RoleWithCounts {
  id: string;
  tenantId: string;
  name: string;
  displayName: string;
  description: string | null;
  isSystemRole: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    userRoles: number;
    rolePermissions: number;
  };
}

// ============================================================================
// REPOSITORY
// ============================================================================

export class RoleRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    data: CreateRoleRequest,
  ): Promise<RoleWithCounts> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.role.create({
      data: {
        tenantId,
        name: data.name,
        displayName: data.displayName,
        description: data.description,
        isSystemRole: false,
        isActive: true,
      },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
      },
    });
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(
    tenantId: string,
    id: string,
  ): Promise<RoleWithCounts | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.role.findUnique({
      where: { id, tenantId },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
      },
    });
  }

  static async findByName(
    tenantId: string,
    name: string,
  ): Promise<RoleWithCounts | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.role.findUnique({
      where: { tenantId_name: { tenantId, name } },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
      },
    });
  }

  static async findMany(
    tenantId: string,
    params: QueryRoleParams,
  ): Promise<PaginatedResult<RoleWithCounts>> {
    const { db } = await getHospitalTenantContext(tenantId);
    const { page, pageSize, sortBy, sortOrder } = params;
    const where = this.buildWhereClause(tenantId, params);

    const [data, total] = await Promise.all([
      db.role.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { userRoles: true, rolePermissions: true } },
        },
      }),
      db.role.count({ where }),
    ]);

    return { data, total };
  }

  static async nameExists(
    tenantId: string,
    name: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where: { tenantId: string; name: string; id?: { not: string } } = {
      tenantId,
      name,
    };
    if (excludeId) where.id = { not: excludeId };
    const count = await db.role.count({ where });
    return count > 0;
  }

  static async getUserCount(tenantId: string, roleId: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.userRole.count({
      where: { roleId, tenantId, isActive: true },
    });
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    id: string,
    data: UpdateRoleRequest,
  ): Promise<RoleWithCounts> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.role.update({
      where: { id, tenantId },
      data: { ...data, updatedAt: new Date() },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
      },
    });
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async softDelete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.role.update({
      where: { id, tenantId },
      data: { isActive: false, updatedAt: new Date() },
    });
  }

  // ---------------------------------------------------------------------------
  // PERMISSIONS
  // ---------------------------------------------------------------------------

  static async findAllPermissions(params: QueryPermissionsParams) {
    const where = this.buildPermissionWhereClause(params);

    return sharedHospitalDb.permission.findMany({
      where,
      orderBy: [{ category: "asc" }, { resource: "asc" }, { action: "asc" }],
    });
  }

  static async findRolePermissions(tenantId: string, roleId: string) {
    const { db } = await getHospitalTenantContext(tenantId);
    const rolePermissions = await db.rolePermission.findMany({
      where: { roleId, tenantId, isActive: true },
      include: { permission: true },
    });
    return rolePermissions.map((rp) => rp.permission);
  }

  static async assignPermissions(
    tenantId: string,
    roleId: string,
    assignment: PermissionAssignment,
  ): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    // Remove existing permissions
    await db.rolePermission.deleteMany({
      where: { roleId, tenantId },
    });

    // Add new permissions
    await db.rolePermission.createMany({
      data: assignment.permissionIds.map((permissionId) => ({
        tenantId,
        roleId,
        permissionId,
        constraints: assignment.constraints ?? undefined,
        isActive: true,
      })),
    });
  }

  static async validatePermissionIds(
    permissionIds: string[],
  ): Promise<string[]> {
    const { db } = await getHospitalTenantContext("shared");
    const existing = await db.permission.findMany({
      where: { id: { in: permissionIds }, isActive: true },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((p) => p.id));
    return permissionIds.filter((id) => !existingIds.has(id));
  }

  // ---------------------------------------------------------------------------
  // USERS WITH ROLE
  // ---------------------------------------------------------------------------

  static async findUsersWithRole(tenantId: string, roleId: string) {
    const { db } = await getHospitalTenantContext(tenantId);
    const userRoles = await db.userRole.findMany({
      where: { roleId, tenantId, isActive: true },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    return userRoles.map((ur) => ({
      id: ur.user.id,
      firstName: ur.user.firstName,
      lastName: ur.user.lastName,
      email: ur.user.email,
      assignedAt: ur.assignedAt,
      expiresAt: ur.expiresAt,
    }));
  }

  // ---------------------------------------------------------------------------
  // CLONE
  // ---------------------------------------------------------------------------

  static async cloneRole(
    tenantId: string,
    sourceRoleId: string,
    newRoleData: CreateRoleRequest,
  ): Promise<RoleWithCounts> {
    const { db } = await getHospitalTenantContext(tenantId);

    // Get source role permissions
    const sourcePermissions = await db.rolePermission.findMany({
      where: { roleId: sourceRoleId, tenantId, isActive: true },
      select: { permissionId: true, constraints: true },
    });

    // Create new role with permissions in transaction
    return db.$transaction(async (tx) => {
      const newRole = await tx.role.create({
        data: {
          tenantId,
          name: newRoleData.name,
          displayName: newRoleData.displayName,
          description: newRoleData.description,
          isSystemRole: false,
          isActive: true,
        },
        include: {
          _count: { select: { userRoles: true, rolePermissions: true } },
        },
      });

      if (sourcePermissions.length > 0) {
        await tx.rolePermission.createMany({
          data: sourcePermissions.map((sp) => ({
            tenantId,
            roleId: newRole.id,
            permissionId: sp.permissionId,
            constraints: sp.constraints ?? undefined,
            isActive: true,
          })),
        });
      }

      // Re-fetch to get updated counts
      return tx.role.findUniqueOrThrow({
        where: { id: newRole.id },
        include: {
          _count: { select: { userRoles: true, rolePermissions: true } },
        },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // QUERY BUILDERS
  // ---------------------------------------------------------------------------

  private static buildWhereClause(tenantId: string, params: QueryRoleParams) {
    const where: Record<string, unknown> = { tenantId };

    if (params.isActive !== undefined) {
      where.isActive = params.isActive;
    }
    if (params.isSystemRole !== undefined) {
      where.isSystemRole = params.isSystemRole;
    }
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { displayName: { contains: params.search, mode: "insensitive" } },
        { description: { contains: params.search, mode: "insensitive" } },
      ];
    }

    return where;
  }

  private static buildPermissionWhereClause(params: QueryPermissionsParams) {
    const where: Record<string, unknown> = {};

    if (params.isActive !== undefined) {
      where.isActive = params.isActive;
    } else {
      where.isActive = true;
    }
    if (params.category) {
      where.category = params.category;
    }
    if (params.resource) {
      where.resource = params.resource;
    }
    if (params.search) {
      where.OR = [
        { displayName: { contains: params.search, mode: "insensitive" } },
        { resource: { contains: params.search, mode: "insensitive" } },
        { action: { contains: params.search, mode: "insensitive" } },
      ];
    }

    return where;
  }
}
