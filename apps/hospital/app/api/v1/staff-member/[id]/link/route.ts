/**
 * Link Orphaned User API Route
 * Location: apps/hospital/app/api/v1/staff-member/[id]/link/route.ts
 * Requirements: 3.1, 3.2, 3.3, 3.4
 *
 * Links an existing orphaned User (no StaffMember) to a new StaffMember record.
 * Security: RBAC (staff:create), rate limiting, audit logging (DISHA), input sanitization (OWASP)
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getServerSession } from "@/lib/auth";
import { StaffProvisioningService } from "@/services/staff-provisioning/staff-provisioning.service";
import {
  validateLinkOrphanedUserRequest,
  isStaffProvisioningError,
} from "@/services/staff-provisioning";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
  requirePermission,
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
// POST /api/v1/staff-member/[id]/link
// ============================================================================

/**
 * Link an orphaned user to a new StaffMember record
 * @requires staff:create permission
 */
async function handlePost(req: Request, context: RouteContext) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await requirePermission(Resource.STAFF, Action.CREATE)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    req,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const { id: userId } = await context.params;
    const endpoint = `${ENDPOINT_BASE}/${userId}/link`;

    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint,
    });
    const data = validateLinkOrphanedUserRequest(sanitizedBody);

    const result = await StaffProvisioningService.linkOrphanedUser(
      auth.session.tenantId,
      auth.session.userId,
      userId,
      data,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: result.staffMember.id,
      operation: "create",
      endpoint,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: {
        linkedUserId: userId,
        staffMemberId: result.staffMember.id,
        roles: result.roles,
      },
      description: `Linked orphaned user to staff member: ${result.staffMember.firstName} ${result.staffMember.lastName}`,
    });

    return successResponse(result, 201);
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
    "[Link Orphaned User API] Error:",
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
