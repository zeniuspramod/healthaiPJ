/**
 * Survey Question Update & Delete API Routes
 * Location: apps/hospital/app/api/v1/survey-template/[id]/questions/[questionId]/route.ts
 * Requirements: 4.2, 4.3, 5.3, 8.1, 8.2, 8.3, 8.4, 8.5
 */
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { SurveyQuestionService } from "@/services/survey-template/survey-question.service";
import {
  validateUpdateSurveyQuestionRequest,
  isSurveyTemplateError,
} from "@/services/survey-template";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { sanitizeRequestBody, extractIpAddress } from "@/lib/security";

interface RouteContext {
  params: Promise<{ id: string; questionId: string }>;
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

// PUT /api/v1/survey-template/[id]/questions/[questionId]
async function handlePut(
  req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id: _surveyId, questionId } = await ctx.params;
    const rawBody = await req.json();
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: `/api/v1/survey-template/${_surveyId}/questions/${questionId}`,
    });
    const data = validateUpdateSurveyQuestionRequest(sanitizedBody);

    const result = await SurveyQuestionService.update(
      auth.session.tenantId,
      auth.session.userId,
      questionId,
      data,
    );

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

// DELETE /api/v1/survey-template/[id]/questions/[questionId]
async function handleDelete(
  _req: Request,
  ctx: RouteContext,
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id: _surveyId, questionId } = await ctx.params;
    await SurveyQuestionService.delete(
      auth.session.tenantId,
      auth.session.userId,
      questionId,
    );

    return successResponse({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}

export const DELETE = withRateLimit(
  ((_req: Request, ctx: RouteContext) => handleDelete(_req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);
