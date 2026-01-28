import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiagnosticIntegrationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/integrations/[id]/test
 *
 * Description: Test an integration connection
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Params: id (integration ID)
 *
 * Response:
 * - 200: Test result
 * - 401: Unauthorized
 * - 500: Test failed
 *
 * Rate Limit: 5 requests per 15 minutes (auth preset - external API calls)
 */
async function testIntegrationHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // Step 1: Authentication
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Step 2: Extract params
    const params = await context.params;

    // Step 3: Call service layer
    const result = await DiagnosticIntegrationService.testIntegration(
      user.tenantId,
      params.id,
      user.id,
      "tenant_admin",
    );

    // Step 4: Return response
    return NextResponse.json({ result });
  } catch (error: any) {
    // Step 5: Error handling
    console.error("[INTEGRATION_TEST]", error);
    return NextResponse.json(
      { error: error.message || "Test failed" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const POST = withRateLimit(
  testIntegrationHandler,
  RateLimitPresets.auth,
);
