/**
 * Service Category [id] API Routes
 * Location: apps/hospital/app/api/v1/service-category/[id]/route.ts
 * Requirements: 9.1-9.3, 12.1
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { ServiceCategoryService } from "@/services/service-category/service-category.service";
import {
  validateUpdateServiceCategoryRequest,
  isServiceCategoryError,
} from "@/services/service-category";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from "@/lib/security";

interface RouteContext {
  params: Promise<{ id: string }>;
}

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

// GET /api/v1/service-category/[id]
async function handleGet(
  req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await ctx.params;
    const result = await ServiceCategoryService.getById(
      auth.session.tenantId,
      id,
    );

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SERVICE_CATEGORY,
      resourceId: id,
      endpoint: `/api/v1/service-category/${id}`,
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved service category: ${result.name}`,
    });

    return successResponse(result);
  } catch (error) {
    return handleError(error);
  }
}

export const GET = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleGet(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// PUT /api/v1/service-category/[id]
async function handlePut(
  req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await ctx.params;
    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: `/api/v1/service-category/${id}`,
    });
    const data = validateUpdateServiceCategoryRequest(sanitizedBody);

    const result = await ServiceCategoryService.update(
      auth.session.tenantId,
      id,
      auth.session.userId,
      data,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SERVICE_CATEGORY,
      resourceId: id,
      operation: "update",
      endpoint: `/api/v1/service-category/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: data,
      description: `Updated service category: ${result.name}`,
    });

    return successResponse(result);
  } catch (error) {
    return handleError(error);
  }
}

export const PUT = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePut(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

// DELETE /api/v1/service-category/[id]
async function handleDelete(
  req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await ctx.params;
    await ServiceCategoryService.delete(
      auth.session.tenantId,
      id,
      auth.session.userId,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SERVICE_CATEGORY,
      resourceId: id,
      operation: "delete",
      endpoint: `/api/v1/service-category/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Deleted service category`,
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}

export const DELETE = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleDelete(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);

function handleError(error: unknown): NextResponse {
  console.error(
    "[Service Category API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );

  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }

  if (isServiceCategoryError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
