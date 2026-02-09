/**
 * Staff Provisioning Service
 * Location: apps/hospital/services/staff-provisioning/staff-provisioning.service.ts
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 8.1
 *
 * Orchestrates atomic creation of StaffMember + User + AuthIdentity + UserRole.
 * Uses SAGA-style rollback since operations span Management DB and Hospital DB.
 * COMPLIANCE: DISHA - All provisioning actions are audit-logged. No PII in logs.
 */

import { getHospitalTenantContext } from "@healthai/database";
import { UserCreationService, AuthIdentityService } from "@healthai/services";

import { StaffMemberService } from "../staff-member/staff-member.service";
import { StaffMemberRepository } from "../staff-member/staff-member.repository";
import type { CreateStaffMemberRequest } from "../staff-member/staff-member.contract";
import { UserRoleService } from "../user-role/user-role.service";
import { RoleRepository } from "../role/role.repository";
import { AuditLogger, AuditResource, RBACService } from "@/lib/security";

import type {
  ProvisionStaffRequest,
  LinkOrphanedUserRequest,
  GrantAccessRequest,
  RevokeAccessRequest,
} from "./staff-provisioning.contract";
import { MINIMAL_DATA_DEFAULTS } from "./staff-provisioning.contract";
import {
  emailInUseError,
  staffNotFoundError,
  alreadyHasAccessError,
  noAccessError,
  userNotFoundError,
  userAlreadyLinkedError,
  authServiceError,
  rollbackFailedError,
} from "./staff-provisioning.errors";

// ============================================================================
// CONSTANTS
// ============================================================================

const HOSPITAL_PORTAL = "hospital";
const DEFAULT_ROLE = "staff";

// ============================================================================
// TYPES
// ============================================================================
interface ProvisionStaffResponse {
  staffMember: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
  };
  user?: {
    id: string;
    email: string;
  };
  roles?: string[];
}

interface LinkOrphanedUserResponse {
  staffMember: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
  };
  user: {
    id: string;
    email: string | null;
  };
  roles: string[];
}

interface GrantAccessResponse {
  staffMember: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
  };
  user: { id: string; email: string };
  roles: string[];
}

interface RevokeAccessResponse {
  staffMember: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
  };
  user: { id: string; deactivated: true };
}

interface UpdateRolesResponse {
  staffMember: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
  };
  user: { id: string };
  previousRoles: string[];
  currentRoles: string[];
}

/** StaffMember with optional linked User for access checks */
interface StaffMemberWithUser {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  userId: string | null;
  user?: { id: string; isActive: boolean } | null;
}

/** Minimal User fields needed for orphaned user linking */
interface HospitalUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

// ============================================================================
// PRIVATE HELPERS
// ============================================================================
/** Build StaffMember data from provisioning input, applying defaults for missing fields */
function buildStaffData(
  input: ProvisionStaffRequest,
): CreateStaffMemberRequest {
  const { grantSystemAccess, roleIds, sendWelcomeEmail, ...staffFields } =
    input;

  return {
    ...staffFields,
    category: staffFields.category ?? MINIMAL_DATA_DEFAULTS.category,
    employmentType:
      staffFields.employmentType ?? MINIMAL_DATA_DEFAULTS.employmentType,
    designation: staffFields.designation ?? MINIMAL_DATA_DEFAULTS.designation,
    joiningDate: staffFields.joiningDate ?? new Date(),
  };
}

/** Check if email is already registered in AuthIdentity (Management DB) */
async function assertEmailAvailable(email: string): Promise<void> {
  const existing = await AuthIdentityService.findIdentity(email);
  if (existing?.isActive) {
    throw emailInUseError();
  }
}

/** Create User + AuthIdentity via UserCreationService */
async function createUserAndIdentity(
  tenantId: string,
  input: ProvisionStaffRequest,
): Promise<{ userId: string; identityId: string }> {
  try {
    return await UserCreationService.createUser({
      email: input.email!,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      role: DEFAULT_ROLE,
      tenantId,
      portal: HOSPITAL_PORTAL,
    });
  } catch (error) {
    throw authServiceError({
      operation: "createUser",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

/** Link User to StaffMember via repository */
async function linkUserToStaff(
  tenantId: string,
  staffId: string,
  userId: string,
): Promise<void> {
  await StaffMemberRepository.linkUserAccount(tenantId, staffId, userId);
}

/** Assign multiple roles to a user, returning role names for audit */
async function assignRoles(
  tenantId: string,
  userId: string,
  roleIds: string[],
  actorUserId: string,
): Promise<string[]> {
  const roleNames: string[] = [];

  for (const roleId of roleIds) {
    await UserRoleService.assignRole(tenantId, { userId, roleId }, actorUserId);
    const role = await RoleRepository.findById(tenantId, roleId);
    if (role) {
      roleNames.push(role.displayName ?? role.name);
    }
  }

  return roleNames;
}

/** Rollback StaffMember creation (hard delete via direct DB access) */
async function rollbackStaffMember(
  tenantId: string,
  staffId: string,
): Promise<void> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.staffMember.delete({ where: { id: staffId, tenantId } });
  } catch (rollbackError) {
    console.error("[StaffProvisioning] Failed to rollback StaffMember", {
      staffId,
    });
    throw rollbackFailedError({
      operation: "rollbackStaffMember",
      staffId,
    });
  }
}

/** Rollback User + AuthIdentity creation */
async function rollbackUserAndIdentity(
  email: string,
  userId: string,
  tenantId: string,
): Promise<void> {
  try {
    await UserCreationService.deleteUserAndIdentity(
      email,
      userId,
      HOSPITAL_PORTAL,
      tenantId,
    );
  } catch (rollbackError) {
    console.error("[StaffProvisioning] Failed to rollback User+Identity");
    throw rollbackFailedError({
      operation: "rollbackUserAndIdentity",
      userId,
    });
  }
}

/** Fetch User from hospital DB, throw if not found */
async function fetchHospitalUser(
  tenantId: string,
  userId: string,
): Promise<HospitalUser> {
  const { db } = await getHospitalTenantContext(tenantId);
  const user = await db.user.findUnique({
    where: { id: userId, tenantId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
    },
  });

  if (!user) throw userNotFoundError(userId);
  return user;
}

/** Assert that a User has no existing linked StaffMember */
async function assertUserNotLinked(
  tenantId: string,
  userId: string,
): Promise<void> {
  const existing = await StaffMemberRepository.findByUserId(tenantId, userId);
  if (existing) throw userAlreadyLinkedError(userId);
}

/** Fetch StaffMember with linked User for access checks */
async function fetchStaffWithUser(
  tenantId: string,
  staffId: string,
): Promise<StaffMemberWithUser> {
  const { db } = await getHospitalTenantContext(tenantId);
  const staff = await db.staffMember.findUnique({
    where: { id: staffId, tenantId },
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      userId: true,
      user: { select: { id: true, isActive: true } },
    },
  });

  if (!staff) throw staffNotFoundError(staffId);
  return staff;
}

/** Deactivate a User by setting isActive to false */
async function deactivateUser(tenantId: string, userId: string): Promise<void> {
  const { db } = await getHospitalTenantContext(tenantId);
  await db.user.update({
    where: { id: userId, tenantId },
    data: { isActive: false },
  });
}

/** Log grant-access action for DISHA compliance */
async function logGrantAccessAudit(
  tenantId: string,
  actorUserId: string,
  staffId: string,
  userId: string,
  roleNames: string[],
): Promise<void> {
  await AuditLogger.logConfigChange({
    tenantId,
    userId: actorUserId,
    resource: AuditResource.STAFF,
    resourceId: staffId,
    newValues: {
      staffMemberId: staffId,
      linkedUserId: userId,
      assignedRoles: roleNames,
      action: "grant_access",
    },
    description: `Granted system access to staff member with roles: ${roleNames.join(", ")}`,
  });
}

/** Log revoke-access action for DISHA compliance */
async function logRevokeAccessAudit(
  tenantId: string,
  actorUserId: string,
  staffId: string,
  userId: string,
  reason: string | undefined,
): Promise<void> {
  await AuditLogger.logConfigChange({
    tenantId,
    userId: actorUserId,
    resource: AuditResource.STAFF,
    resourceId: staffId,
    newValues: {
      staffMemberId: staffId,
      deactivatedUserId: userId,
      reason: reason ?? "No reason provided",
      action: "revoke_access",
    },
    description: reason
      ? `Revoked system access from staff member: ${reason}`
      : "Revoked system access from staff member",
  });
}

/** Get current active role names for a user (for audit comparison) */
async function getCurrentRoleNames(
  tenantId: string,
  userId: string,
): Promise<{ roleIds: string[]; roleNames: string[] }> {
  const currentRoles = await UserRoleService.getUserRoles(tenantId, userId);
  const roleIds = currentRoles.map((r) => r.roleId);
  const roleNames = currentRoles.map((r) => r.roleDisplayName ?? r.roleName);
  return { roleIds, roleNames };
}

/** Remove roles not in the new set by deactivating their UserRole records */
async function removeStaleRoles(
  tenantId: string,
  userId: string,
  currentRoles: { id: string; roleId: string }[],
  newRoleIds: string[],
  actorUserId: string,
): Promise<void> {
  const newRoleSet = new Set(newRoleIds);
  const rolesToRemove = currentRoles.filter((r) => !newRoleSet.has(r.roleId));

  for (const role of rolesToRemove) {
    await UserRoleService.revokeRole(
      tenantId,
      role.id,
      actorUserId,
      "Role replaced via updateRoles",
    );
  }
}

/** Log role update action for DISHA compliance */
async function logUpdateRolesAudit(
  tenantId: string,
  actorUserId: string,
  staffId: string,
  oldRoleNames: string[],
  newRoleNames: string[],
): Promise<void> {
  await AuditLogger.logConfigChange({
    tenantId,
    userId: actorUserId,
    resource: AuditResource.STAFF,
    resourceId: staffId,
    oldValues: { roles: oldRoleNames },
    newValues: { roles: newRoleNames, action: "update_roles" },
    description: `Updated staff roles from [${oldRoleNames.join(", ")}] to [${newRoleNames.join(", ")}]`,
  });
}

/** Build StaffMember creation data from an orphaned User's profile */
function buildStaffDataFromUser(
  user: HospitalUser,
  input: LinkOrphanedUserRequest,
): CreateStaffMemberRequest {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone ?? "",
    email: user.email ?? undefined,
    category: input.category ?? MINIMAL_DATA_DEFAULTS.category,
    employmentType:
      input.employmentType ?? MINIMAL_DATA_DEFAULTS.employmentType,
    designation: input.designation ?? MINIMAL_DATA_DEFAULTS.designation,
    joiningDate: input.joiningDate ?? new Date(),
    departmentId: input.departmentId,
  };
}

/** Log orphaned user link action for DISHA compliance */
async function logLinkAudit(
  tenantId: string,
  actorUserId: string,
  staffId: string,
  targetUserId: string,
  roleNames: string[],
): Promise<void> {
  await AuditLogger.logConfigChange({
    tenantId,
    userId: actorUserId,
    resource: AuditResource.STAFF,
    resourceId: staffId,
    newValues: {
      staffMemberId: staffId,
      linkedUserId: targetUserId,
      assignedRoles: roleNames,
      action: "link_orphaned_user",
    },
    description:
      roleNames.length > 0
        ? `Linked orphaned user to staff member with roles: ${roleNames.join(", ")}`
        : "Linked orphaned user to staff member",
  });
}

/** Log provisioning action for DISHA compliance */
async function logProvisioningAudit(
  tenantId: string,
  actorUserId: string,
  staffId: string,
  userId: string | undefined,
  roleNames: string[],
): Promise<void> {
  await AuditLogger.logConfigChange({
    tenantId,
    userId: actorUserId,
    resource: AuditResource.STAFF,
    resourceId: staffId,
    newValues: {
      staffMemberId: staffId,
      linkedUserId: userId ?? null,
      assignedRoles: roleNames,
      grantedSystemAccess: userId != null,
    },
    description: userId
      ? `Provisioned staff member with system access and roles: ${roleNames.join(", ")}`
      : "Provisioned staff member without system access",
  });
}

// ============================================================================
// SERVICE CLASS
// ============================================================================
export class StaffProvisioningService {
  /**
   * Atomically create StaffMember + optional User/AuthIdentity/UserRole
   * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 8.1
   */
  static async provision(
    tenantId: string,
    actorUserId: string,
    input: ProvisionStaffRequest,
  ): Promise<ProvisionStaffResponse> {
    if (!input.grantSystemAccess) {
      return this.provisionStaffOnly(tenantId, actorUserId, input);
    }

    return this.provisionStaffWithAccess(tenantId, actorUserId, input);
  }

  /**
   * Link an orphaned User to a new StaffMember record
   * Requirements: 3.1, 3.2, 3.3, 3.4, 8.2
   */
  static async linkOrphanedUser(
    tenantId: string,
    actorUserId: string,
    targetUserId: string,
    input: LinkOrphanedUserRequest,
  ): Promise<LinkOrphanedUserResponse> {
    // Step 1: Verify User exists and is not already linked
    const user = await fetchHospitalUser(tenantId, targetUserId);
    await assertUserNotLinked(tenantId, targetUserId);

    // Step 2: Create StaffMember from User's profile data
    const staffData = buildStaffDataFromUser(user, input);
    const staffMember = await StaffMemberService.create(
      tenantId,
      staffData,
      actorUserId,
    );

    // Step 3: Link User to StaffMember
    await linkUserToStaff(tenantId, staffMember.id, targetUserId);

    // Step 4: Assign roles if provided
    const roleNames = input.roleIds?.length
      ? await assignRoles(tenantId, targetUserId, input.roleIds, actorUserId)
      : [];

    // Step 5: Audit log
    await logLinkAudit(
      tenantId,
      actorUserId,
      staffMember.id,
      targetUserId,
      roleNames,
    );

    return {
      staffMember: {
        id: staffMember.id,
        employeeId: staffMember.employeeId,
        firstName: staffMember.firstName,
        lastName: staffMember.lastName,
      },
      user: { id: targetUserId, email: user.email },
      roles: roleNames,
    };
  }

  /**
   * Grant system access to an existing StaffMember
   * Requirements: 4.1, 4.4, 4.5, 8.2
   */
  static async grantAccess(
    tenantId: string,
    actorUserId: string,
    staffId: string,
    input: GrantAccessRequest,
  ): Promise<GrantAccessResponse> {
    const staff = await fetchStaffWithUser(tenantId, staffId);
    if (staff.userId && staff.user?.isActive) {
      throw alreadyHasAccessError(staffId);
    }

    await assertEmailAvailable(input.email);

    const { userId } = await createUserAndIdentity(tenantId, {
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: input.email,
      phone: "",
    } as ProvisionStaffRequest);

    await linkUserToStaff(tenantId, staffId, userId);
    const roleNames = await assignRoles(
      tenantId,
      userId,
      input.roleIds,
      actorUserId,
    );
    await logGrantAccessAudit(
      tenantId,
      actorUserId,
      staffId,
      userId,
      roleNames,
    );

    return {
      staffMember: {
        id: staff.id,
        employeeId: staff.employeeId,
        firstName: staff.firstName,
        lastName: staff.lastName,
      },
      user: { id: userId, email: input.email },
      roles: roleNames,
    };
  }

  /**
   * Revoke system access from a StaffMember
   * Requirements: 4.2, 4.3, 8.3
   */
  static async revokeAccess(
    tenantId: string,
    actorUserId: string,
    staffId: string,
    input: RevokeAccessRequest,
  ): Promise<RevokeAccessResponse> {
    const staff = await fetchStaffWithUser(tenantId, staffId);
    if (!staff.userId || !staff.user?.isActive) {
      throw noAccessError(staffId);
    }

    await deactivateUser(tenantId, staff.userId);
    await RBACService.invalidateUserCache(tenantId, staff.userId);
    await logRevokeAccessAudit(
      tenantId,
      actorUserId,
      staffId,
      staff.userId,
      input.reason,
    );

    return {
      staffMember: {
        id: staff.id,
        employeeId: staff.employeeId,
        firstName: staff.firstName,
        lastName: staff.lastName,
      },
      user: { id: staff.userId, deactivated: true },
    };
  }

  /**
   * Replace roles for a StaffMember with system access
   * Requirements: 7.1, 7.2, 7.3, 8.4
   */
  static async updateRoles(
    tenantId: string,
    actorUserId: string,
    staffId: string,
    roleIds: string[],
  ): Promise<UpdateRolesResponse> {
    const staff = await fetchStaffWithUser(tenantId, staffId);
    if (!staff.userId || !staff.user?.isActive) {
      throw noAccessError(staffId);
    }

    // Step 1: Capture current roles for audit trail
    const oldRoles = await getCurrentRoleNames(tenantId, staff.userId);
    const currentRoles = await UserRoleService.getUserRoles(
      tenantId,
      staff.userId,
    );

    // Step 2: Remove roles not in the new set
    await removeStaleRoles(
      tenantId,
      staff.userId,
      currentRoles,
      roleIds,
      actorUserId,
    );

    // Step 3: Add roles not in the current set
    const currentRoleIdSet = new Set(currentRoles.map((r) => r.roleId));
    const rolesToAdd = roleIds.filter((id) => !currentRoleIdSet.has(id));
    if (rolesToAdd.length > 0) {
      await assignRoles(tenantId, staff.userId, rolesToAdd, actorUserId);
    }

    // Step 4: Invalidate permission cache
    await RBACService.invalidateUserCache(tenantId, staff.userId);

    // Step 5: Build new role names for response and audit
    const newRoles = await getCurrentRoleNames(tenantId, staff.userId);
    await logUpdateRolesAudit(
      tenantId,
      actorUserId,
      staffId,
      oldRoles.roleNames,
      newRoles.roleNames,
    );

    return {
      staffMember: {
        id: staff.id,
        employeeId: staff.employeeId,
        firstName: staff.firstName,
        lastName: staff.lastName,
      },
      user: { id: staff.userId },
      previousRoles: oldRoles.roleNames,
      currentRoles: newRoles.roleNames,
    };
  }

  /** Create StaffMember only (no system access) */
  private static async provisionStaffOnly(
    tenantId: string,
    actorUserId: string,
    input: ProvisionStaffRequest,
  ): Promise<ProvisionStaffResponse> {
    const staffData = buildStaffData(input);
    const staffMember = await StaffMemberService.create(
      tenantId,
      staffData,
      actorUserId,
    );

    await logProvisioningAudit(
      tenantId,
      actorUserId,
      staffMember.id,
      undefined,
      [],
    );

    return {
      staffMember: {
        id: staffMember.id,
        employeeId: staffMember.employeeId,
        firstName: staffMember.firstName,
        lastName: staffMember.lastName,
      },
    };
  }

  /** Create StaffMember + User + AuthIdentity + UserRole with SAGA rollback */
  private static async provisionStaffWithAccess(
    tenantId: string,
    actorUserId: string,
    input: ProvisionStaffRequest,
  ): Promise<ProvisionStaffResponse> {
    // Step 0: Check email uniqueness before any mutations
    await assertEmailAvailable(input.email!);

    // Step 1: Create StaffMember
    const staffData = buildStaffData(input);
    const staffMember = await StaffMemberService.create(
      tenantId,
      staffData,
      actorUserId,
    );

    // Step 2: Create User + AuthIdentity (rollback StaffMember on failure)
    let userId: string;
    try {
      const result = await createUserAndIdentity(tenantId, input);
      userId = result.userId;
    } catch (error) {
      await rollbackStaffMember(tenantId, staffMember.id);
      throw error;
    }

    // Step 3: Link User to StaffMember
    try {
      await linkUserToStaff(tenantId, staffMember.id, userId);
    } catch (error) {
      await rollbackUserAndIdentity(input.email!, userId, tenantId);
      await rollbackStaffMember(tenantId, staffMember.id);
      throw error;
    }

    // Step 4: Assign roles (rollback User + StaffMember on failure)
    let roleNames: string[];
    try {
      roleNames = await assignRoles(
        tenantId,
        userId,
        input.roleIds!,
        actorUserId,
      );
    } catch (error) {
      await rollbackUserAndIdentity(input.email!, userId, tenantId);
      await rollbackStaffMember(tenantId, staffMember.id);
      throw error;
    }

    // Step 5: Audit log
    await logProvisioningAudit(
      tenantId,
      actorUserId,
      staffMember.id,
      userId,
      roleNames,
    );

    return {
      staffMember: {
        id: staffMember.id,
        employeeId: staffMember.employeeId,
        firstName: staffMember.firstName,
        lastName: staffMember.lastName,
      },
      user: {
        id: userId,
        email: input.email!,
      },
      roles: roleNames,
    };
  }
}
