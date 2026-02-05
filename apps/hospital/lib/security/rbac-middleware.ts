/**
 * Hospital Portal - RBAC Permission Middleware
 * Location: apps/hospital/lib/security/rbac-middleware.ts
 * Requirements: 5.1, 5.2, 5.3, 10.1
 *
 * PURPOSE: Permission middleware functions for API route protection
 * Extracts session, checks permissions, logs denials
 */

import { RBACService, Resource, Action } from "./rbac";

// ============================================================================
// TYPES
// ============================================================================

/** Session type from getServerSession() */
export interface ServerSession {
  userId: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  tenantName: string;
  portal: "hospital";
}

/** Middleware result type */
export type MiddlewareResult =
  | { authorized: true }
  | {
      authorized: false;
      error: { code: string; message: string; requiredPermission: string };
    };

/** Permission check input */
interface PermissionCheck {
  resource: Resource;
  action: Action;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const AUTHZ_PERMISSION_DENIED = "AUTHZ_PERMISSION_DENIED";
const PERMISSION_DENIED_MESSAGE =
  "You do not have permission to perform this action";

// ============================================================================
// MIDDLEWARE FUNCTIONS
// ============================================================================

/**
 * Middleware to require a single permission
 * Requirements: 5.1, 5.2, 5.3, 10.1
 *
 * @example
 * const authz = await requirePermission(Resource.STAFF, Action.CREATE)(session)
 * if (!authz.authorized) {
 *   return errorResponse(authz.error.code, authz.error.message, 403)
 * }
 */
export function requirePermission(
  resource: Resource,
  action: Action,
): (session: ServerSession, req?: Request) => Promise<MiddlewareResult> {
  return async (
    session: ServerSession,
    req?: Request,
  ): Promise<MiddlewareResult> => {
    const { tenantId, userId } = session;
    const requiredPermission = `${resource}:${action}`;

    const result = await RBACService.checkPermission(
      tenantId,
      userId,
      resource,
      action,
    );

    if (result.allowed) {
      return { authorized: true };
    }

    await logAuthzDenied(session, resource, action, requiredPermission, req);
    return createDeniedResult(requiredPermission);
  };
}

/**
 * Middleware to require ALL specified permissions
 * Requirements: 5.1, 5.2, 5.3, 10.1
 *
 * @example
 * const authz = await requireAllPermissions([
 *   { resource: Resource.STAFF, action: Action.READ },
 *   { resource: Resource.STAFF, action: Action.UPDATE }
 * ])(session)
 */
export function requireAllPermissions(
  permissions: PermissionCheck[],
): (session: ServerSession, req?: Request) => Promise<MiddlewareResult> {
  return async (
    session: ServerSession,
    req?: Request,
  ): Promise<MiddlewareResult> => {
    const { tenantId, userId } = session;
    const userPermissions = await RBACService.getUserPermissions(
      tenantId,
      userId,
    );
    const userPermissionSet = new Set(userPermissions);

    for (const { resource, action } of permissions) {
      const requiredPermission = `${resource}:${action}`;
      if (!userPermissionSet.has(requiredPermission)) {
        await logAuthzDenied(
          session,
          resource,
          action,
          requiredPermission,
          req,
        );
        return createDeniedResult(requiredPermission);
      }
    }

    return { authorized: true };
  };
}

/**
 * Middleware to require ANY of the specified permissions
 * Requirements: 5.1, 5.2, 5.3, 10.1
 *
 * @example
 * const authz = await requireAnyPermission([
 *   { resource: Resource.STAFF, action: Action.READ },
 *   { resource: Resource.STAFF, action: Action.LIST }
 * ])(session)
 */
export function requireAnyPermission(
  permissions: PermissionCheck[],
): (session: ServerSession, req?: Request) => Promise<MiddlewareResult> {
  return async (
    session: ServerSession,
    req?: Request,
  ): Promise<MiddlewareResult> => {
    const { tenantId, userId } = session;
    const userPermissions = await RBACService.getUserPermissions(
      tenantId,
      userId,
    );
    const userPermissionSet = new Set(userPermissions);

    const requiredPermissionStrings = permissions.map(
      (p) => `${p.resource}:${p.action}`,
    );

    for (const permStr of requiredPermissionStrings) {
      if (userPermissionSet.has(permStr)) {
        return { authorized: true };
      }
    }

    // None of the permissions matched - log denial with first permission as reference
    const firstPerm = permissions[0];
    const requiredPermission = requiredPermissionStrings.join(" OR ");
    await logAuthzDenied(
      session,
      firstPerm.resource,
      firstPerm.action,
      requiredPermission,
      req,
    );

    return createDeniedResult(requiredPermission);
  };
}

// ============================================================================
// PRIVATE HELPERS
// ============================================================================

/** Create a denied middleware result */
function createDeniedResult(requiredPermission: string): MiddlewareResult {
  return {
    authorized: false,
    error: {
      code: AUTHZ_PERMISSION_DENIED,
      message: PERMISSION_DENIED_MESSAGE,
      requiredPermission,
    },
  };
}

/** Log authorization denial via AuditLogger */
async function logAuthzDenied(
  session: ServerSession,
  resource: Resource,
  action: Action,
  requiredPermission: string,
  req?: Request,
): Promise<void> {
  const { AuditLogger } = await import("./audit-logger");

  const ipAddress = extractIpFromRequest(req);
  const userAgent = req?.headers.get("user-agent") || "unknown";

  await AuditLogger.logAuthzDenied({
    tenantId: session.tenantId,
    userId: session.userId,
    resource: mapResourceToAuditResource(resource),
    requiredPermission,
    ipAddress,
    userAgent,
    description: `Permission denied: ${requiredPermission} for ${resource}:${action}`,
  });
}

/** Extract IP address from request */
function extractIpFromRequest(req?: Request): string {
  if (!req) return "unknown";
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Map Resource enum to AuditResource string */
function mapResourceToAuditResource(resource: Resource): string {
  const resourceMap: Record<Resource, string> = {
    [Resource.PATIENT]: "patient",
    [Resource.APPOINTMENT]: "appointment",
    [Resource.MEDICAL_RECORD]: "consultation",
    [Resource.PRESCRIPTION]: "prescription",
    [Resource.LAB_ORDER]: "lab_order",
    [Resource.LAB_RESULT]: "lab_result",
    [Resource.BILLING]: "invoice",
    [Resource.STAFF]: "staff",
    [Resource.DEPARTMENT]: "department",
    [Resource.INVENTORY]: "config",
    [Resource.REPORT]: "config",
    [Resource.SETTINGS]: "config",
    [Resource.AUDIT_LOG]: "security",
    [Resource.ROLE]: "role",
    [Resource.ADMISSION]: "admission",
    [Resource.HOSPITAL_CONFIG]: "hospital_config",
    [Resource.FINANCIAL_REPORTS]: "config",
  };
  return resourceMap[resource] || "config";
}
