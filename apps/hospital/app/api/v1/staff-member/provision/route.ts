/**
 * Staff Provisioning API Route
 * Location: apps/hospital/app/api/v1/staff-member/provision/route.ts
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 *
 * Atomically creates a StaffMember with optional system access.
 * Security: RBAC (staff:create), rate limiting, audit logging (DISHA), input sanitization (OWASP)
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getServerSession } from "@/lib/auth";
import { StaffProvisioningService } from "@/services/staff-provisioning/staff-provisioning.service";
import { validateProvisionStaffRequest } from "@/services/staff-provisioning";
import { isStaffProvisioningError } from "@/services/staff-provisioning";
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
// POST /api/v1/staff-member/provision
// ============================================================================

/**
 * Provision a new staff member with optional system access
 * @requires staff:create permission
 */
async function handlePost(req: Request) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  // RBAC check - requires staff:create permission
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
    // Sanitize and validate request body
    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: "/api/v1/staff-member/provision",
    });
    const data = validateProvisionStaffRequest(sanitizedBody);

    const result = await StaffProvisioningService.provision(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: result.staffMember.id,
      operation: "create",
      endpoint: "/api/v1/staff-member/provision",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: {
        firstName: result.staffMember.firstName,
        lastName: result.staffMember.lastName,
        grantSystemAccess: data.grantSystemAccess,
        roles: result.roles,
      },
      description: `Provisioned staff member: ${result.staffMember.firstName} ${result.staffMember.lastName}`,
    });

    return successResponse(result, 201);
  } catch (error) {
    return handleError(error);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    "[Staff Provisioning API] Error:",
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
