/**
 * Department API Routes
 * Location: apps/hospital/app/api/v1/department/route.ts
 *
 * GET  - List departments with pagination and search
 * POST - Create a new department
 *
 * Security Features:
 * - RBAC permission checks (department:list, department:create)
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { DepartmentService } from "@/services/department/department.service";
import {
  validateCreateDepartmentRequest,
  validateQueryDepartmentParams,
} from "@/services/department";
import { isDepartmentError } from "@/services/department";
import { ZodError } from "zod";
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

// =============================================================================
// RESPONSE HELPERS
// =============================================================================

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

// =============================================================================
// AUTH MIDDLEWARE
// =============================================================================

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

// =============================================================================
// GET - List Departments (with rate limiting)
// =============================================================================

/**
 * List departments with pagination and search
 * @requires department:list permission
 */
async function handleGet(request: Request) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  // RBAC check - requires department:list permission
  const authz = await requirePermission(Resource.DEPARTMENT, Action.LIST)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    const { searchParams } = new URL(request.url);
    const params = validateQueryDepartmentParams({
      search: searchParams.get("search") || undefined,
      isActive: searchParams.get("isActive") || undefined,
      page: searchParams.get("page") || 1,
      pageSize: searchParams.get("pageSize") || 20,
      sortBy: searchParams.get("sortBy") || "name",
      sortOrder: searchParams.get("sortOrder") || "asc",
    });

    const result = await DepartmentService.list(auth.session.tenantId, params);

    // Audit log for PHI read (department list)
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.DEPARTMENT,
      endpoint: "/api/v1/department",
      method: "GET",
      ipAddress: extractIpAddress(request),
      userAgent: extractUserAgent(request),
      description: `Listed departments with ${result.data?.length || 0} results`,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return handleError(error);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// =============================================================================
// POST - Create Department (with rate limiting)
// =============================================================================

/**
 * Create a new department
 * @requires department:create permission
 */
async function handlePost(request: Request) {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  // RBAC check - requires department:create permission
  const authz = await requirePermission(Resource.DEPARTMENT, Action.CREATE)(
    auth.session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }

  try {
    // Sanitize and validate request body
    const rawBody = await request.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(request),
      endpoint: "/api/v1/department",
    });
    const data = validateCreateDepartmentRequest(sanitizedBody);

    const result = await DepartmentService.create(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    // Audit log for PHI write (department creation)
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.DEPARTMENT,
      resourceId: result.id,
      operation: "create",
      endpoint: "/api/v1/department",
      ipAddress: extractIpAddress(request),
      userAgent: extractUserAgent(request),
      newValues: { name: data.name, code: data.code },
      description: `Created department: ${data.name}`,
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// =============================================================================
// ERROR HANDLER
// =============================================================================

function handleError(error: unknown): NextResponse {
  if (isDepartmentError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: error.errors,
        },
      },
      { status: 400 },
    );
  }

  console.error("Department API Error:", error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
    },
    { status: 500 },
  );
}
