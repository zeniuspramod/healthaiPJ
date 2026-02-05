/**
 * Role API Routes
 * Location: apps/hospital/app/api/v1/role/route.ts
 * Requirements: 7.1, 7.2, 7.10, 9.1, 9.2, 9.3, 12.1
 *
 * Security Features:
 * - RBAC permission checks (role:list, role:create)
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { RoleService } from "@/services/role/role.service";
import {
  validateQueryRoleParams,
  validateCreateRoleRequest,
  validateCloneRoleRequest,
  isRoleError,
} from "@/services/role";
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
  | { session: { tenantId: string; userId: string; portal: string } }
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
// GET /api/v1/role - List all roles with pagination and filtering
// ============================================================================

/**
 * List all roles with pagination and filtering
 * @requires role:list permission
 */
async function handleGet(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  // RBAC check - requires role:list permission
  const authz = await requirePermission(Resource.ROLE, Action.LIST)(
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
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      isActive: searchParams.get("isActive") ?? undefined,
      isSystemRole: searchParams.get("isSystemRole") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
    };

    const validatedParams = validateQueryRoleParams(params);
    const result = await RoleService.list(
      auth.session.tenantId,
      validatedParams,
    );

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      endpoint: "/api/v1/role",
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed roles with ${result.data?.length || 0} results`,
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
// POST /api/v1/role - Create a new role or clone an existing role
// ============================================================================

/**
 * Create a new role or clone an existing role
 * @requires role:create permission
 */
async function handlePost(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  // RBAC check - requires role:create permission
  const authz = await requirePermission(Resource.ROLE, Action.CREATE)(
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
      endpoint: "/api/v1/role",
    });

    // Check if this is a clone request
    if (sanitizedBody.sourceRoleId) {
      const data = validateCloneRoleRequest(sanitizedBody);
      const result = await RoleService.cloneRole(
        auth.session.tenantId,
        auth.session.userId,
        data,
      );

      // Audit log for PHI write (clone)
      await AuditLogger.logPhiWrite({
        tenantId: auth.session.tenantId,
        userId: auth.session.userId,
        resource: AuditResource.ROLE,
        resourceId: result.id,
        operation: "create",
        endpoint: "/api/v1/role",
        ipAddress: extractIpAddress(req),
        userAgent: extractUserAgent(req),
        newValues: { name: data.name, sourceRoleId: data.sourceRoleId },
        description: `Cloned role: ${data.name} from ${data.sourceRoleId}`,
      });

      return successResponse(result, 201);
    }

    // Regular create
    const data = validateCreateRoleRequest(sanitizedBody);
    const result = await RoleService.create(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    // Audit log for PHI write (create)
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: result.id,
      operation: "create",
      endpoint: "/api/v1/role",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { name: data.name },
      description: `Created role: ${data.name}`,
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
    "[Role API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );

  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }

  if (isRoleError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
