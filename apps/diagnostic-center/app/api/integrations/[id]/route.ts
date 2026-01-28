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
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/integrations/[id]
 *
 * Description: Retrieve a single integration by ID with assignment details
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Params: id (integration ID)
 *
 * Response:
 * - 200: Integration with assignment details
 * - 401: Unauthorized
 * - 404: Integration not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getIntegrationHandler(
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
    const result = await DiagnosticIntegrationService.getIntegrationById(
      user.tenantId,
      params.id,
    );

    if (!result) {
      return NextResponse.json(
        { error: "Integration not found" },
        { status: 404 },
      );
    }

    // Step 4: Return response
    return NextResponse.json(result);
  } catch (error) {
    // Step 5: Error handling
    console.error("[INTEGRATION_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * PATCH /api/integrations/[id]
 *
 * Description: Update an integration
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Params: id (integration ID)
 * - Body: { name?, config?, status?, isPrimary?, priority? }
 *
 * Response:
 * - 200: Updated integration
 * - 401: Unauthorized
 * - 404: Integration not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute
 */
async function updateIntegrationHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // Step 1: Authentication
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Step 2: Extract params and body
    const params = await context.params;
    const body = await req.json();
    const { name, config, status, isPrimary, priority } = body;

    // Step 3: Call service layer
    const integration = await DiagnosticIntegrationService.updateIntegration(
      user.tenantId,
      params.id,
      { name, config, status, isPrimary, priority },
    );

    // Step 4: Return response
    return NextResponse.json(integration);
  } catch (error) {
    // Step 5: Error handling
    console.error("[INTEGRATION_UPDATE]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * DELETE /api/integrations/[id]
 *
 * Description: Delete an integration
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Params: id (integration ID)
 *
 * Response:
 * - 204: Successfully deleted
 * - 401: Unauthorized
 * - 404: Integration not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute
 */
async function deleteIntegrationHandler(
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
    await DiagnosticIntegrationService.deleteIntegration(
      user.tenantId,
      params.id,
    );

    // Step 4: Return response
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    // Step 5: Error handling
    console.error("[INTEGRATION_DELETE]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  getIntegrationHandler,
  RateLimitPresets.general,
);
export const PATCH = withRateLimit(
  updateIntegrationHandler,
  RateLimitPresets.userManagement,
);
export const DELETE = withRateLimit(
  deleteIntegrationHandler,
  RateLimitPresets.userManagement,
);
