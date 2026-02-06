/**
 * Survey Question Reorder API Route
 * Location: apps/hospital/app/api/v1/survey-template/[id]/questions/reorder/route.ts
 * Requirements: 4.4, 8.1, 8.2, 8.3
 */
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ZodError } from "zod";
import { SurveyQuestionService } from "@/services/survey-template/survey-question.service";
import {
  validateReorderQuestionsRequest,
  isSurveyTemplateError,
} from "@/services/survey-template";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { sanitizeRequestBody, extractIpAddress } from "@/lib/security";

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
    "[Survey Question Reorder API] Error:",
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

// PATCH /api/v1/survey-template/[id]/questions/reorder
async function handlePatch(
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
      endpoint: `/api/v1/survey-template/${id}/questions/reorder`,
    });
    const data = validateReorderQuestionsRequest(sanitizedBody);

    await SurveyQuestionService.reorder(
      auth.session.tenantId,
      auth.session.userId,
      id,
      data,
    );

    return successResponse({ reordered: true });
  } catch (error) {
    return handleError(error);
  }
}

export const PATCH = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePatch(req, ctx)) as (
    ...args: unknown[]
  ) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);
