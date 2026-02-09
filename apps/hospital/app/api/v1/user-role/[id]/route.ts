/**
 * UserRole Revoke API Route
 * Location: apps/hospital/app/api/v1/user-role/[id]/route.ts
 * Requirements: 6.2, 6.3, 6.4, 6.5
 *
 * DELETE /api/v1/user-role/[id] - Revoke role assignment (requires role:assign)
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { UserRoleService } from "@/services/user-role/user-role.service";
import {
  validateRevokeUserRoleRequest,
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

type RouteContext = { params: Promise<{ id: string }> };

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

async function verifyAuth(): Promise<
  | { error: NextResponse }
  | {
      session: {
        tenantId: string;
        userId: string;
        portal: string;
        role: string;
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

/**
 * DELETE /api/v1/user-role/[id] - Revoke role assignment
 * @requires role:assign permission
 */
async function handleDelete(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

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
    const { id } = await context.params;
    const endpoint = `/api/v1/user-role/${id}`;

    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint,
    });
    const data = validateRevokeUserRoleRequest(sanitizedBody);

    const result = await UserRoleService.revokeRole(
      auth.session.tenantId,
      id,
      auth.session.userId,
      data.reason,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      operation: "delete",
      endpoint,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      oldValues: { isActive: true },
      newValues: { isActive: false, reason: data.reason },
      description: `Revoked role ${result.roleDisplayName} from user`,
    });

    return successResponse(result);
  } catch (error) {
    return handleError(error);
  }
}

export const DELETE = withRateLimit(
  ((req: NextRequest, ctx: RouteContext) => handleDelete(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);
