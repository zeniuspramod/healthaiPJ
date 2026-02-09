/**
 * UserRole API Routes
 * Location: apps/hospital/app/api/v1/user-role/route.ts
 * Requirements: 6.1, 6.3, 6.4, 6.5
 *
 * Endpoints:
 * - GET /api/v1/user-role?userId={id} - List roles for a user (requires role:read)
 * - POST /api/v1/user-role - Assign role to user (requires role:assign)
 *
 * Security Features:
 * - Rate limiting via @healthai/services
 * - RBAC permission checks
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { UserRoleService } from "@/services/user-role/user-role.service";
import {
  validateAssignUserRoleRequest,
  validateQueryUserRoleParams,
  isUserRoleError,
} from "@/services/user-role";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  requirePermission,
  Resource,
  Action,
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from "@/lib/security";

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, details, timestamp: new Date().toISOString() },
    },
    { status },
  );
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth(): Promise<
  | { error: NextResponse }
  | {
      session: {
        tenantId: string;
        userId: string;
        portal: string;
        role: string;
        email: string;
        firstName: string;
        lastName: string;
        tenantName: string;
      };
    }
> {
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
// GET /api/v1/user-role - List roles for a user
// Requires: role:read permission
// ============================================================================

async function handleGet(req: NextRequest): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  // RBAC check - requires role:read permission
  const authz = await requirePermission(Resource.ROLE, Action.READ)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    req,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const { searchParams } = new URL(req.url);
    const params = {
      userId: searchParams.get("userId") ?? undefined,
      roleId: searchParams.get("roleId") ?? undefined,
      isActive: searchParams.get("isActive") ?? undefined,
      includeExpired: searchParams.get("includeExpired") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
    };

    const validatedParams = validateQueryUserRoleParams(params);
    const result = await UserRoleService.list(
      auth.session.tenantId,
      validatedParams,
    );

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      endpoint: "/api/v1/user-role",
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed user roles with ${result.data?.length || 0} results`,
    });

    return successResponse(result);
  } catch (error) {
    return handleError(error);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// ============================================================================
// POST /api/v1/user-role - Assign role to user
// Requires: role:assign permission
// ============================================================================

async function handlePost(req: NextRequest): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  // RBAC check - requires role:assign permission
  const authz = await requirePermission(Resource.ROLE, Action.ASSIGN)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    req,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: "/api/v1/user-role",
    });

    const data = validateAssignUserRoleRequest(sanitizedBody);
    const result = await UserRoleService.assignRole(
      auth.session.tenantId,
      data,
      auth.session.userId,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: result.id,
      operation: "create",
      endpoint: "/api/v1/user-role",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { userId: data.userId, roleId: data.roleId },
      description: `Assigned role ${result.roleDisplayName} to user`,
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

function handleError(error: unknown): NextResponse {
  console.error(
    "[UserRole API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );

  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }

  if (isUserRoleError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
