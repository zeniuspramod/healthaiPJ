/**
 * Service Category API Routes
 * Location: apps/hospital/app/api/v1/service-category/route.ts
 * Requirements: 9.1-9.3, 12.1
 *
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { ServiceCategoryService } from "@/services/service-category/service-category.service";
import {
  validateCreateServiceCategoryRequest,
  validateQueryServiceCategoryParams,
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
// GET /api/v1/service-category
// ============================================================================

async function handleGet(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);

    // Check if requesting tree view
    if (searchParams.get("tree") === "true") {
      const result = await ServiceCategoryService.getTree(
        auth.session.tenantId,
      );

      await AuditLogger.logPhiRead({
        tenantId: auth.session.tenantId,
        userId: auth.session.userId,
        resource: AuditResource.CONFIG,
        endpoint: "/api/v1/service-category",
        method: "GET",
        ipAddress: extractIpAddress(req),
        userAgent: extractUserAgent(req),
        description: "Retrieved service category tree",
      });

      return successResponse(result);
    }

    const params = {
      search: searchParams.get("search") ?? undefined,
      isActive: searchParams.get("isActive") ?? undefined,
      parentCategoryId: searchParams.get("parentCategoryId") ?? undefined,
      level: searchParams.get("level") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
      includeChildren: searchParams.get("includeChildren") ?? undefined,
    };

    const validatedParams = validateQueryServiceCategoryParams(params);
    const result = await ServiceCategoryService.list(
      auth.session.tenantId,
      validatedParams,
    );

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.CONFIG,
      endpoint: "/api/v1/service-category",
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed service categories with ${result.data?.length || 0} results`,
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
// POST /api/v1/service-category
// ============================================================================

async function handlePost(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: "/api/v1/service-category",
    });
    const data = validateCreateServiceCategoryRequest(sanitizedBody);

    const result = await ServiceCategoryService.create(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.CONFIG,
      resourceId: result.id,
      operation: "create",
      endpoint: "/api/v1/service-category",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { name: data.name, code: data.code },
      description: `Created service category: ${data.name}`,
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
