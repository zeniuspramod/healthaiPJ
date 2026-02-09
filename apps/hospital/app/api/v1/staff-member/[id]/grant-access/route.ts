/**
 * Grant Access API Route
 * Location: apps/hospital/app/api/v1/staff-member/[id]/grant-access/route.ts
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 *
 * Grants system access to an existing StaffMember (creates User + AuthIdentity + UserRole).
 * Security: RBAC (staff:update + role:assign), rate limiting, audit logging (DISHA), input sanitization (OWASP)
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getServerSession } from "@/lib/auth";
import { StaffProvisioningService } from "@/services/staff-provisioning/staff-provisioning.service";
import {
  validateGrantAccessRequest,
  isStaffProvisioningError,
} from "@/services/staff-provisioning";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
  requireAllPermissions,
  Resource,
  Action,
} from "@/lib/security";

// ============================================================================
// TYPES
// ============================================================================

type RouteContext = { params: Promise<{ id: string }> };

// ============================================================================
// CONSTANTS
// ============================================================================

const ENDPOINT_BASE = "/api/v1/staff-member";
const REQUIRED_PERMISSIONS = [
  { resource: Resource.STAFF, action: Action.UPDATE },
  { resource: Resource.ROLE, action: Action.ASSIGN },
] as const;

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, ...details, timestamp: new Date().toISOString() },
    },
    { status },
  );
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth() {
  const session = await getServerSession();
  if (!session) {
    return {
      error: errorResponse("UNAUTHORIZED", "Authentication required", 401),
    };
  }
  if (session.portal !== "hospital") {
    return {
      error: errorResponse("FORBIDDEN", "Hospital portal access required", 403),
    };
  }
  return { session };
}

// ============================================================================
// POST /api/v1/staff-member/[id]/grant-access
// ============================================================================

/**
 * Grant system access to an existing staff member
 * @requires staff:update + role:assign permissions
 */
async function handlePost(req: Request, context: RouteContext) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requireAllPermissions([...REQUIRED_PERMISSIONS])(
    auth.session as Parameters<ReturnType<typeof requireAllPermissions>>[0],
    req,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const { id: staffId } = await context.params;
    const endpoint = `${ENDPOINT_BASE}/${staffId}/grant-access`;

    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint,
    });
    const data = validateGrantAccessRequest(sanitizedBody);

    const result = await StaffProvisioningService.grantAccess(
      auth.session.tenantId,
      auth.session.userId,
      staffId,
      data,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: result.staffMember.id,
      operation: "update",
      endpoint,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: {
        grantedUserId: result.user.id,
        email: data.email,
        roles: result.roles,
      },
      description: `Granted system access to staff member: ${result.staffMember.firstName} ${result.staffMember.lastName}`,
    });

    return successResponse(result);
  } catch (error) {
    return handleError(error);
  }
}

export const POST = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePost(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    "[Grant Access API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );

  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }

  if (isStaffProvisioningError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  if (error instanceof Error) {
    if (error.message.includes("not found")) {
      return errorResponse("NOT_FOUND", "Resource not found", 404);
    }
    if (error.message.includes("already exists")) {
      return errorResponse("CONFLICT", "Resource already exists", 409);
    }
  }

  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
