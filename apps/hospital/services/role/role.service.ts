/**
 * Role Service
 * Location: apps/hospital/services/role/role.service.ts
 * Requirements: 7.1-7.10, 12.1
 * 
 * Business logic for Role and Permission management (RBAC).
 * Includes system role protection, permission assignment, role cloning, and audit logging.
 */

import { RoleRepository } from './role.repository'
import {
  type CreateRoleRequest,
  type UpdateRoleRequest,
  type CloneRoleRequest,
  type QueryRoleParams,
  type QueryPermissionsParams,
  type PermissionAssignment,
  type RoleResponse,
  type RoleDetailResponse,
  type PermissionResponse,
  type PermissionsByCategory,
  type UserWithRoleResponse,
  SYSTEM_ROLE_NAMES,
  validateCreateRoleRequest,
  validateUpdateRoleRequest,
  validateCloneRoleRequest,
  validatePermissionAssignment,
} from './role.contract'
import {
  roleNotFoundError,
  roleDuplicateNameError,
  systemRoleDeleteError,
  systemRoleModifyError,
  roleHasUsersError,
  permissionNotFoundError,
  sourceRoleNotFoundError,
  cannotCloneInactiveRoleError,
} from './role.errors'
import { AuditLogger, AuditResource } from '@/lib/security'

// ============================================================================
// TYPES
// ============================================================================

interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

// ============================================================================
// SERVICE
// ============================================================================

export class RoleService {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    userId: string,
    input: CreateRoleRequest
  ): Promise<RoleResponse> {
    const data = validateCreateRoleRequest(input)

    // Check for duplicate name
    const nameExists = await RoleRepository.nameExists(tenantId, data.name)
    if (nameExists) {
      throw roleDuplicateNameError(data.name)
    }

    const created = await RoleRepository.create(tenantId, data)

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ROLE,
      resourceId: created.id,
      newValues: { name: data.name, displayName: data.displayName },
      description: `Created role: ${data.displayName}`,
    })

    return this.toResponse(created)
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async getById(tenantId: string, id: string): Promise<RoleDetailResponse> {
    const role = await RoleRepository.findById(tenantId, id)
    if (!role) {
      throw roleNotFoundError(id)
    }

    const permissions = await RoleRepository.findRolePermissions(tenantId, id)
    return this.toDetailResponse(role, permissions)
  }

  static async list(
    tenantId: string,
    params: QueryRoleParams
  ): Promise<PaginatedResult<RoleResponse>> {
    const { page, pageSize } = params
    const { data, total } = await RoleRepository.findMany(tenantId, params)
    const totalPages = Math.ceil(total / pageSize)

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
    }
  }

  static async getUsersWithRole(
    tenantId: string,
    roleId: string
  ): Promise<UserWithRoleResponse[]> {
    const role = await RoleRepository.findById(tenantId, roleId)
    if (!role) {
      throw roleNotFoundError(roleId)
    }

    return RoleRepository.findUsersWithRole(tenantId, roleId)
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    userId: string,
    id: string,
    input: UpdateRoleRequest
  ): Promise<RoleResponse> {
    const data = validateUpdateRoleRequest(input)

    const existing = await RoleRepository.findById(tenantId, id)
    if (!existing) {
      throw roleNotFoundError(id)
    }

    const updated = await RoleRepository.update(tenantId, id, data)

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      oldValues: { displayName: existing.displayName, isActive: existing.isActive },
      newValues: { displayName: updated.displayName, isActive: updated.isActive },
      description: `Updated role: ${updated.displayName}`,
    })

    return this.toResponse(updated)
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async delete(tenantId: string, userId: string, id: string): Promise<void> {
    const existing = await RoleRepository.findById(tenantId, id)
    if (!existing) {
      throw roleNotFoundError(id)
    }

    // Prevent deletion of system roles (Requirement 7.8)
    if (existing.isSystemRole) {
      throw systemRoleDeleteError()
    }

    // Prevent deletion of roles with assigned users (Requirement 7.9)
    const userCount = await RoleRepository.getUserCount(tenantId, id)
    if (userCount > 0) {
      throw roleHasUsersError(userCount)
    }

    await RoleRepository.softDelete(tenantId, id)

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      oldValues: { name: existing.name, displayName: existing.displayName },
      description: `Deleted role: ${existing.displayName}`,
    })
  }

  // ---------------------------------------------------------------------------
  // PERMISSIONS
  // ---------------------------------------------------------------------------

  static async getAllPermissions(
    params: QueryPermissionsParams
  ): Promise<PermissionResponse[]> {
    const permissions = await RoleRepository.findAllPermissions(params)
    return permissions.map((p) => this.toPermissionResponse(p))
  }

  static async getPermissionsByCategory(): Promise<PermissionsByCategory> {
    const permissions = await RoleRepository.findAllPermissions({ isActive: true })

    const result: PermissionsByCategory = {
      clinical: [],
      administrative: [],
      financial: [],
    }

    for (const permission of permissions) {
      const response = this.toPermissionResponse(permission)
      const category = permission.category as keyof PermissionsByCategory

      if (category && result[category]) {
        result[category].push(response)
      }
    }

    return result
  }

  static async assignPermissions(
    tenantId: string,
    userId: string,
    roleId: string,
    input: PermissionAssignment
  ): Promise<RoleDetailResponse> {
    const assignment = validatePermissionAssignment(input)

    const role = await RoleRepository.findById(tenantId, roleId)
    if (!role) {
      throw roleNotFoundError(roleId)
    }

    // Validate all permission IDs exist
    const invalidIds = await RoleRepository.validatePermissionIds(assignment.permissionIds)
    if (invalidIds.length > 0) {
      throw permissionNotFoundError(invalidIds)
    }

    // Get old permissions for audit
    const oldPermissions = await RoleRepository.findRolePermissions(tenantId, roleId)

    await RoleRepository.assignPermissions(tenantId, roleId, assignment)

    // Get new permissions for response
    const newPermissions = await RoleRepository.findRolePermissions(tenantId, roleId)

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.PERMISSION,
      resourceId: roleId,
      oldValues: { permissionCount: oldPermissions.length },
      newValues: { permissionCount: newPermissions.length },
      description: `Updated permissions for role: ${role.displayName}`,
    })

    // Re-fetch role to get updated counts
    const updatedRole = await RoleRepository.findById(tenantId, roleId)
    return this.toDetailResponse(updatedRole!, newPermissions)
  }

  // ---------------------------------------------------------------------------
  // CLONE (Requirement 7.10)
  // ---------------------------------------------------------------------------

  static async cloneRole(
    tenantId: string,
    userId: string,
    input: CloneRoleRequest
  ): Promise<RoleResponse> {
    const data = validateCloneRoleRequest(input)

    // Validate source role exists
    const sourceRole = await RoleRepository.findById(tenantId, data.sourceRoleId)
    if (!sourceRole) {
      throw sourceRoleNotFoundError(data.sourceRoleId)
    }

    // Cannot clone inactive role
    if (!sourceRole.isActive) {
      throw cannotCloneInactiveRoleError()
    }

    // Check for duplicate name
    const nameExists = await RoleRepository.nameExists(tenantId, data.name)
    if (nameExists) {
      throw roleDuplicateNameError(data.name)
    }

    const cloned = await RoleRepository.cloneRole(tenantId, data.sourceRoleId, {
      name: data.name,
      displayName: data.displayName,
      description: data.description,
    })

    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ROLE,
      resourceId: cloned.id,
      newValues: {
        name: data.name,
        displayName: data.displayName,
        clonedFrom: sourceRole.displayName,
      },
      description: `Cloned role "${sourceRole.displayName}" as "${data.displayName}"`,
    })

    return this.toResponse(cloned)
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  static isSystemRole(roleName: string): boolean {
    return SYSTEM_ROLE_NAMES.includes(roleName as (typeof SYSTEM_ROLE_NAMES)[number])
  }

  // ---------------------------------------------------------------------------
  // RESPONSE TRANSFORMERS
  // ---------------------------------------------------------------------------

  private static toResponse(entity: {
    id: string
    tenantId: string
    name: string
    displayName: string
    description: string | null
    isSystemRole: boolean
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    _count: { userRoles: number; rolePermissions: number }
  }): RoleResponse {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      name: entity.name,
      displayName: entity.displayName,
      description: entity.description,
      isSystemRole: entity.isSystemRole,
      isActive: entity.isActive,
      userCount: entity._count.userRoles,
      permissionCount: entity._count.rolePermissions,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    }
  }

  private static toDetailResponse(
    entity: {
      id: string
      tenantId: string
      name: string
      displayName: string
      description: string | null
      isSystemRole: boolean
      isActive: boolean
      createdAt: Date
      updatedAt: Date
      _count: { userRoles: number; rolePermissions: number }
    },
    permissions: Array<{
      id: string
      resource: string
      action: string
      displayName: string
      description: string | null
      category: string | null
      isActive: boolean
    }>
  ): RoleDetailResponse {
    return {
      ...this.toResponse(entity),
      permissions: permissions.map((p) => this.toPermissionResponse(p)),
    }
  }

  private static toPermissionResponse(entity: {
    id: string
    resource: string
    action: string
    displayName: string
    description: string | null
    category: string | null
    isActive: boolean
  }): PermissionResponse {
    return {
      id: entity.id,
      resource: entity.resource,
      action: entity.action,
      displayName: entity.displayName,
      description: entity.description,
      category: entity.category,
      isActive: entity.isActive,
    }
  }
}
