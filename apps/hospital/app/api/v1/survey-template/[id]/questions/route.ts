/**
 * Survey Question List & Create API Routes
 * Location: apps/hospital/app/api/v1/survey-template/[id]/questions/route.ts
 * Requirements: 4.1, 7.1, 8.1, 8.2, 8.3, 8.4, 8.5
 */
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { SurveyQuestionService } from "@/services/survey-template/survey-question.service";
import { SurveyQuestionRepository } from "@/services/survey-template/survey-question.repository";
import {
  validateCreateSurveyQuestionRequest,
  isSurveyTemplateError,
} from "@/services/survey-template";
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

function handleError(error: unknown): NextResponse {
  console.error(
    "[Survey Question API] Error:",
    error instanceof Error ? error.message : "Unknown error",
  );
  if (error instanceof ZodError) {
    const first = error.errors[0];
    return errorResponse("VALIDATION_ERROR", first.message, 400, {
      field: first.path.join("."),
    });
  }
  if (isSurveyTemplateError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }
  return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
}

// GET /api/v1/survey-template/[id]/questions
async function handleGet(
  req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await ctx.params;
    const questions = await SurveyQuestionRepository.listBySurvey(
      auth.session.tenantId,
      id,
    );

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SURVEY_TEMPLATE,
      resourceId: id,
      endpoint: `/api/v1/survey-template/${id}/questions`,
      method: "GET",
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed ${questions.length} questions for survey template`,
    });

    return successResponse(questions);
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

// POST /api/v1/survey-template/[id]/questions
async function handlePost(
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
      endpoint: `/api/v1/survey-template/${id}/questions`,
    });
    const data = validateCreateSurveyQuestionRequest(sanitizedBody);

    const result = await SurveyQuestionService.create(
      auth.session.tenantId,
      auth.session.userId,
      id,
      data,
    );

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
