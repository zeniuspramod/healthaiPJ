import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DiagnosticIntegrationService } from "@healthai/services";

/**
 * GET /api/integrations
 *
 * Description: Retrieve integrations for a diagnostic center
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: includeAvailable (optional, boolean) - Include available integration templates
 *
 * Response:
 * - 200: { integrations: Integration[], available?: AvailableIntegration[] }
 * - 401: Unauthorized
 * - 500: Internal error
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Extract query parameters
    const searchParams = req.nextUrl.searchParams;
    const includeAvailable = searchParams.get("includeAvailable") === "true";

    // Call service layer
    const result = await DiagnosticIntegrationService.getIntegrations(
      user.tenantId,
      { includeAvailable },
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("[INTEGRATIONS_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * POST /api/integrations
 *
 * Description: Create a new integration configuration
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: { assignmentId, name?, config, isPrimary?, priority? }
 *
 * Response:
 * - 200: Created integration
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal error
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Extract and validate request body
    const body = await req.json();
    const { assignmentId, name, config, isPrimary, priority } = body;

    if (!assignmentId) {
      return NextResponse.json(
        { error: "Assignment ID is required" },
        { status: 400 },
      );
    }

    // Call service layer
    const integration = await DiagnosticIntegrationService.createIntegration(
      user.tenantId,
      { assignmentId, name, config, isPrimary, priority },
    );

    return NextResponse.json(integration);
  } catch (error: any) {
    console.error("[INTEGRATIONS_POST]", error);
    return NextResponse.json(
      { error: error.message || "Internal error" },
      { status: 500 },
    );
  }
}
