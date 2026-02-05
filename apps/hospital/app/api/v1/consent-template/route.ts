/**
 * Consent Template API Routes
 * Location: apps/hospital/app/api/v1/consent-template/route.ts
 * Requirements: 10.1-10.11, 12.1
 *
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA/DPDP compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { ConsentTemplateService } from "@/services/consent-template/consent-template.service";
import {
  validateCreateConsentTemplateRequest,
  validateQueryConsentTemplateParams,
  isConsentTemplateError,
} from "@/services/consent-template";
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
// GET /api/v1/consent-template
// ============================================================================

async function handleGet(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);

    // Check if requesting by trigger event
    const triggerEvent = searchParams.get("triggerEvent");
    if (triggerEvent && searchParams.get("activeOnly") === "true") {
      const result = await ConsentTemplateService.getByTriggerEvent(
        auth.session.tenantId,
        triggerEvent,
      );

      await AuditLogger.logPhiRead({
        tenantId: auth.session.tenantId,
        userId: auth.session.userId,
        resource: AuditResource.CONSENT_TEMPLATE,
        endpoint: "/api/v1/consent-template",
        method: "GET",
        ipAddress: extractIpAddress(req),
        userAgent: extractUserAgent(req),
        description: `Retrieved consent templates for trigger: ${triggerEvent}`,
      });

      return successResponse(result);
    }

    const params = {
      search: searchParams.get("search") ?? undefined,
      consentType: searchParams.get("consentType") ?? undefined,
      triggerEvent: searchParams.get("triggerEvent") ?? undefined,
      isActive: searchParams.get("isActive") ?? undefined,
      isRequired: searchParams.get("isRequired") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
    };

    const validatedParams = validateQueryConsentTemplateParams(params);
    const result = await ConsentTemplateService.list(
      auth.session.tenantId,
      validatedParams,
    );

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.CONSENT_TEMPLATE,
      endpoint: "/api/v1/consent-template",
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed consent templates with ${result.data?.length || 0} results`,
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
// POST /api/v1/consent-template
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
      endpoint: "/api/v1/consent-template",
    });
    const data = validateCreateConsentTemplateRequest(sanitizedBody);

    const result = await ConsentTemplateService.create(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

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
    "[Consent Template API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );

  if (error instanceof ZodError) {
    const firstError = error.errors[0];
    return errorResponse("VALIDATION_ERROR", firstError.message, 400, {
      field: firstError.path.join("."),
    });
  }

  if (isConsentTemplateError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}
