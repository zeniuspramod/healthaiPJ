/**
 * StaffMember API Routes
 * Location: apps/hospital/app/api/v1/staff-member/route.ts
 *
 * Security Features:
 * - RBAC permission checks (staff:list, staff:create)
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { StaffMemberService } from "@/services/staff-member/staff-member.service";
import {
  validateQueryStaffMemberParams,
  validateCreateStaffMemberRequest,
} from "@/services/staff-member";
import { isStaffMemberError } from "@/services/staff-member";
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
  if (!session)
    return {
      error: errorResponse("UNAUTHORIZED", "Authentication required", 401),
    };
  if (session.portal !== "hospital")
    return {
      error: errorResponse("FORBIDDEN", "Hospital portal access required", 403),
    };
  return { session };
}

// ============================================================================
// GET /api/v1/staff-member
// ============================================================================

/**
 * List staff members
 * @requires staff:list permission
 */
async function handleGet(req: Request) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  // RBAC check - requires staff:list permission
  const authz = await requirePermission(Resource.STAFF, Action.LIST)(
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
      page: searchParams.get("page") || undefined,
      pageSize: searchParams.get("pageSize") || undefined,
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || undefined,
      category: searchParams.get("category") || undefined,
      employmentType: searchParams.get("employmentType") || undefined,
      departmentId: searchParams.get("departmentId") || undefined,
      accessStatus: searchParams.get("accessStatus") || undefined,
      sortBy: searchParams.get("sortBy") || undefined,
      sortOrder: searchParams.get("sortOrder") || undefined,
    };
    const validatedParams = validateQueryStaffMemberParams(params);
    const result = await StaffMemberService.list(
      auth.session.tenantId,
      validatedParams,
    );

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      endpoint: "/api/v1/staff-member",
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed staff members with ${result.data?.length || 0} results`,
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
// POST /api/v1/staff-member
// ============================================================================

/**
 * Create a new staff member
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
      endpoint: "/api/v1/staff-member",
    });
    const data = validateCreateStaffMemberRequest(sanitizedBody);

    const result = await StaffMemberService.create(
      auth.session.tenantId,
      data,
      auth.session.userId,
    );

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: result.id,
      operation: "create",
      endpoint: "/api/v1/staff-member",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { firstName: data.firstName, lastName: data.lastName },
      description: `Created staff member: ${data.firstName} ${data.lastName}`,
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
    "[Staff Member API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );
  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }
  if (isStaffMemberError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }
  if (error instanceof Error) {
    if (error.message.includes("not found"))
      return errorResponse("NOT_FOUND", "Resource not found", 404);
    if (error.message.includes("already exists"))
      return errorResponse("CONFLICT", "Resource already exists", 409);
  }
  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
