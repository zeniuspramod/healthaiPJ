/**
 * Hospital Portal - Role-Based Access Control (RBAC) Template
 *
 * PURPOSE: Fine-grained authorization for hospital resources
 * Enforces least-privilege access to PHI/PII
 *
 * PRINCIPLES:
 * - Least Privilege: Users get minimum required permissions
 * - Resource-Level: Permissions checked per resource
 * - Audit Trail: All access decisions logged
 * - Hierarchical: Roles can inherit permissions
 *
 * FILE NAMING: rbac.ts
 * LOCATION: packages/services/src/hospital/infrastructure/rbac.ts
 */

import { AuditLogger } from './audit-logger.template'

// ============================================================================
// SECTION 1: PERMISSION DEFINITIONS
// ============================================================================

/**
 * Resource types in the hospital system
 */
export enum Resource {
  PATIENT = 'patient',
  APPOINTMENT = 'appointment',
  MEDICAL_RECORD = 'medical_record',
  PRESCRIPTION = 'prescription',
  LAB_ORDER = 'lab_order',
  LAB_RESULT = 'lab_result',
  BILLING = 'billing',
  STAFF = 'staff',
  DEPARTMENT = 'department',
  INVENTORY = 'inventory',
  REPORT = 'report',
  SETTINGS = 'settings',
  AUDIT_LOG = 'audit_log',
}

/**
 * Actions that can be performed on resources
 */
export enum Action {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  EXPORT = 'export',
  PRINT = 'print',
  APPROVE = 'approve',
  ASSIGN = 'assign',
}

/**
 * Permission string format: resource:action
 */
export type Permission = `${Resource}:${Action}`

/**
 * Generate permission string
 */
export function permission(resource: Resource, action: Action): Permission {
  return `${resource}:${action}`
}

// ============================================================================
// SECTION 2: ROLE DEFINITIONS
// ============================================================================

/**
 * Hospital roles with their permissions
 */
export enum Role {
  // Administrative Roles
  HOSPITAL_ADMIN = 'hospital_admin',
  DEPARTMENT_HEAD = 'department_head',
  RECEPTIONIST = 'receptionist',
  BILLING_STAFF = 'billing_staff',

  // Clinical Roles
  DOCTOR = 'doctor',
  NURSE = 'nurse',
  LAB_TECHNICIAN = 'lab_technician',
  PHARMACIST = 'pharmacist',
  RADIOLOGIST = 'radiologist',

  // Support Roles
  DATA_ENTRY = 'data_entry',
  VIEWER = 'viewer',
}

/**
 * Role permission mappings
 * Define what each role can do
 */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.HOSPITAL_ADMIN]: [
    // Full access to everything
    ...Object.values(Resource).flatMap((r) =>
      Object.values(Action).map((a) => permission(r, a))
    ),
  ],

  [Role.DEPARTMENT_HEAD]: [
    // Patient management
    permission(Resource.PATIENT, Action.CREATE),
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.UPDATE),
    permission(Resource.PATIENT, Action.LIST),

    // Appointments
    permission(Resource.APPOINTMENT, Action.CREATE),
    permission(Resource.APPOINTMENT, Action.READ),
    permission(Resource.APPOINTMENT, Action.UPDATE),
    permission(Resource.APPOINTMENT, Action.DELETE),
    permission(Resource.APPOINTMENT, Action.LIST),

    // Medical records (read-only for oversight)
    permission(Resource.MEDICAL_RECORD, Action.READ),
    permission(Resource.MEDICAL_RECORD, Action.LIST),

    // Staff management in department
    permission(Resource.STAFF, Action.READ),
    permission(Resource.STAFF, Action.LIST),
    permission(Resource.STAFF, Action.ASSIGN),

    // Reports
    permission(Resource.REPORT, Action.READ),
    permission(Resource.REPORT, Action.LIST),
    permission(Resource.REPORT, Action.EXPORT),
  ],

  [Role.DOCTOR]: [
    // Patient access
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.LIST),

    // Appointments
    permission(Resource.APPOINTMENT, Action.READ),
    permission(Resource.APPOINTMENT, Action.UPDATE),
    permission(Resource.APPOINTMENT, Action.LIST),

    // Medical records (full access for assigned patients)
    permission(Resource.MEDICAL_RECORD, Action.CREATE),
    permission(Resource.MEDICAL_RECORD, Action.READ),
    permission(Resource.MEDICAL_RECORD, Action.UPDATE),
    permission(Resource.MEDICAL_RECORD, Action.LIST),

    // Prescriptions
    permission(Resource.PRESCRIPTION, Action.CREATE),
    permission(Resource.PRESCRIPTION, Action.READ),
    permission(Resource.PRESCRIPTION, Action.UPDATE),
    permission(Resource.PRESCRIPTION, Action.LIST),

    // Lab orders
    permission(Resource.LAB_ORDER, Action.CREATE),
    permission(Resource.LAB_ORDER, Action.READ),
    permission(Resource.LAB_ORDER, Action.LIST),

    // Lab results (read-only)
    permission(Resource.LAB_RESULT, Action.READ),
    permission(Resource.LAB_RESULT, Action.LIST),
  ],

  [Role.NURSE]: [
    // Patient access
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.LIST),

    // Appointments
    permission(Resource.APPOINTMENT, Action.READ),
    permission(Resource.APPOINTMENT, Action.UPDATE),
    permission(Resource.APPOINTMENT, Action.LIST),

    // Medical records (limited)
    permission(Resource.MEDICAL_RECORD, Action.READ),
    permission(Resource.MEDICAL_RECORD, Action.LIST),

    // Prescriptions (read-only)
    permission(Resource.PRESCRIPTION, Action.READ),
    permission(Resource.PRESCRIPTION, Action.LIST),
  ],

  [Role.RECEPTIONIST]: [
    // Patient registration
    permission(Resource.PATIENT, Action.CREATE),
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.UPDATE),
    permission(Resource.PATIENT, Action.LIST),

    // Appointments (full access)
    permission(Resource.APPOINTMENT, Action.CREATE),
    permission(Resource.APPOINTMENT, Action.READ),
    permission(Resource.APPOINTMENT, Action.UPDATE),
    permission(Resource.APPOINTMENT, Action.DELETE),
    permission(Resource.APPOINTMENT, Action.LIST),

    // Billing (limited)
    permission(Resource.BILLING, Action.CREATE),
    permission(Resource.BILLING, Action.READ),
    permission(Resource.BILLING, Action.LIST),
  ],

  [Role.BILLING_STAFF]: [
    // Patient (read-only for billing)
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.LIST),

    // Billing (full access)
    permission(Resource.BILLING, Action.CREATE),
    permission(Resource.BILLING, Action.READ),
    permission(Resource.BILLING, Action.UPDATE),
    permission(Resource.BILLING, Action.LIST),
    permission(Resource.BILLING, Action.PRINT),
    permission(Resource.BILLING, Action.EXPORT),
  ],

  [Role.LAB_TECHNICIAN]: [
    // Patient (read-only)
    permission(Resource.PATIENT, Action.READ),

    // Lab orders
    permission(Resource.LAB_ORDER, Action.READ),
    permission(Resource.LAB_ORDER, Action.UPDATE),
    permission(Resource.LAB_ORDER, Action.LIST),

    // Lab results
    permission(Resource.LAB_RESULT, Action.CREATE),
    permission(Resource.LAB_RESULT, Action.READ),
    permission(Resource.LAB_RESULT, Action.UPDATE),
    permission(Resource.LAB_RESULT, Action.LIST),
  ],

  [Role.PHARMACIST]: [
    // Patient (read-only)
    permission(Resource.PATIENT, Action.READ),

    // Prescriptions
    permission(Resource.PRESCRIPTION, Action.READ),
    permission(Resource.PRESCRIPTION, Action.UPDATE),
    permission(Resource.PRESCRIPTION, Action.LIST),

    // Inventory
    permission(Resource.INVENTORY, Action.READ),
    permission(Resource.INVENTORY, Action.UPDATE),
    permission(Resource.INVENTORY, Action.LIST),
  ],

  [Role.RADIOLOGIST]: [
    // Patient (read-only)
    permission(Resource.PATIENT, Action.READ),

    // Lab orders (imaging)
    permission(Resource.LAB_ORDER, Action.READ),
    permission(Resource.LAB_ORDER, Action.LIST),

    // Lab results (imaging reports)
    permission(Resource.LAB_RESULT, Action.CREATE),
    permission(Resource.LAB_RESULT, Action.READ),
    permission(Resource.LAB_RESULT, Action.UPDATE),
    permission(Resource.LAB_RESULT, Action.LIST),
  ],

  [Role.DATA_ENTRY]: [
    // Patient (create and update only)
    permission(Resource.PATIENT, Action.CREATE),
    permission(Resource.PATIENT, Action.READ),
    permission(Resource.PATIENT, Action.UPDATE),
    permission(Resource.PATIENT, Action.LIST),
  ],

  [Role.VIEWER]: [
    // Read-only access to non-sensitive data
    permission(Resource.PATIENT, Action.LIST),
    permission(Resource.APPOINTMENT, Action.LIST),
    permission(Resource.REPORT, Action.READ),
    permission(Resource.REPORT, Action.LIST),
  ],
}

// ============================================================================
// SECTION 3: AUTHORIZATION SERVICE
// ============================================================================

/**
 * Authorization context for permission checks
 */
export interface AuthContext {
  userId: string
  tenantId: string
  role: Role
  departmentId?: string
  assignedPatientIds?: string[]
}

/**
 * Resource context for resource-level checks
 */
export interface ResourceContext {
  resourceType: Resource
  resourceId?: string
  ownerId?: string
  departmentId?: string
}

/**
 * Authorization result
 */
export interface AuthzResult {
  allowed: boolean
  reason?: string
}

/**
 * RBAC Authorization Service
 */
export class RBACService {
  /**
   * Check if user has permission for an action
   *
   * @param auth - User's auth context
   * @param resource - Resource type
   * @param action - Action to perform
   * @param resourceContext - Optional resource-level context
   * @returns Authorization result
   */
  static async checkPermission(
    auth: AuthContext,
    resource: Resource,
    action: Action,
    resourceContext?: ResourceContext
  ): Promise<AuthzResult> {
    const requiredPermission = permission(resource, action)

    // 1. Check role-based permission
    const rolePermissions = ROLE_PERMISSIONS[auth.role] || []
    const hasRolePermission = rolePermissions.includes(requiredPermission)

    if (!hasRolePermission) {
      // Log denied access
      await AuditLogger.logAuthzDenied({
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        resourceType: resource,
        resourceId: resourceContext?.resourceId || 'unknown',
        requiredPermission,
      })

      return {
        allowed: false,
        reason: `Role ${auth.role} does not have ${requiredPermission} permission`,
      }
    }

    // 2. Check resource-level permissions (if applicable)
    if (resourceContext) {
      const resourceCheck = await this.checkResourceLevel(
        auth,
        action,
        resourceContext
      )
      if (!resourceCheck.allowed) {
        return resourceCheck
      }
    }

    return { allowed: true }
  }

  /**
   * Check resource-level permissions
   * E.g., doctors can only access their assigned patients
   */
  private static async checkResourceLevel(
    auth: AuthContext,
    action: Action,
    context: ResourceContext
  ): Promise<AuthzResult> {
    // Admins bypass resource-level checks
    if (auth.role === Role.HOSPITAL_ADMIN) {
      return { allowed: true }
    }

    // Department-level isolation
    if (context.departmentId && auth.departmentId) {
      if (context.departmentId !== auth.departmentId) {
        // Department heads can access their department only
        if (auth.role === Role.DEPARTMENT_HEAD) {
          return {
            allowed: false,
            reason: 'Cannot access resources from other departments',
          }
        }
      }
    }

    // Patient-level isolation for clinical roles
    if (
      context.resourceType === Resource.MEDICAL_RECORD ||
      context.resourceType === Resource.PRESCRIPTION
    ) {
      if (auth.role === Role.DOCTOR && auth.assignedPatientIds) {
        // Doctors can only access assigned patients' records
        // This would need to be checked against the actual patient ID
        // Implementation depends on how patient assignment is tracked
      }
    }

    return { allowed: true }
  }

  /**
   * Get all permissions for a role
   */
  static getPermissionsForRole(role: Role): Permission[] {
    return ROLE_PERMISSIONS[role] || []
  }

  /**
   * Check if role has specific permission
   */
  static roleHasPermission(role: Role, perm: Permission): boolean {
    return (ROLE_PERMISSIONS[role] || []).includes(perm)
  }
}

// ============================================================================
// SECTION 4: AUTHORIZATION MIDDLEWARE
// ============================================================================

/**
 * Create authorization middleware for API routes
 */
export function requirePermission(resource: Resource, action: Action) {
  return async function authzMiddleware(
    auth: AuthContext,
    resourceContext?: ResourceContext
  ): Promise<AuthzResult> {
    return RBACService.checkPermission(auth, resource, action, resourceContext)
  }
}

/**
 * Decorator for service methods requiring authorization
 */
export function Authorize(resource: Resource, action: Action) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value

    descriptor.value = async function (...args: any[]) {
      // First argument should be auth context
      const auth = args[0] as AuthContext

      const result = await RBACService.checkPermission(auth, resource, action)

      if (!result.allowed) {
        throw new Error(`Authorization denied: ${result.reason}`)
      }

      return originalMethod.apply(this, args)
    }

    return descriptor
  }
}

// ============================================================================
// SECTION 5: PERMISSION CHECKING HELPERS
// ============================================================================

/**
 * Check multiple permissions (AND logic)
 */
export async function requireAllPermissions(
  auth: AuthContext,
  permissions: Array<{ resource: Resource; action: Action }>
): Promise<AuthzResult> {
  for (const { resource, action } of permissions) {
    const result = await RBACService.checkPermission(auth, resource, action)
    if (!result.allowed) {
      return result
    }
  }
  return { allowed: true }
}

/**
 * Check multiple permissions (OR logic)
 */
export async function requireAnyPermission(
  auth: AuthContext,
  permissions: Array<{ resource: Resource; action: Action }>
): Promise<AuthzResult> {
  const reasons: string[] = []

  for (const { resource, action } of permissions) {
    const result = await RBACService.checkPermission(auth, resource, action)
    if (result.allowed) {
      return { allowed: true }
    }
    if (result.reason) {
      reasons.push(result.reason)
    }
  }

  return {
    allowed: false,
    reason: `None of the required permissions granted: ${reasons.join('; ')}`,
  }
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Import RBACService in API routes
[ ] Call checkPermission before processing requests
[ ] Pass resourceContext for resource-level checks
[ ] Add role to session/JWT claims
[ ] Implement patient assignment tracking for doctors
[ ] Add department assignment for department-level isolation
[ ] Log all authorization decisions
[ ] Review and update role permissions quarterly
*/
