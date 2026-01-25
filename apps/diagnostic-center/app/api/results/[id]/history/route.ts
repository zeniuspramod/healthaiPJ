// ============================================================================
// SECTION 1: IMPORTS AND VALIDATION SCHEMAS
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ResultService } from "@healthai/services";

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/results/[id]/history
 *
 * Get result history for a specific lab result
 * Returns all status changes with timestamps and reasons
 *
 * @param req - Next.js request object
 * @param context - Route context with params
 * @returns Array of history records
 */
export async function GET(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // Step 1: Authentication
  const user = await getCurrentUser();

  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Step 2: Extract route parameters
    const { id: resultId } = await context.params;

    // Step 3: Service call (NO raw DB queries)
    const history = await ResultService.getResultHistory(
      user.tenantId,
      resultId,
    );

    // Step 4: Response (return full history records to match original behavior)
    return NextResponse.json(history);
  } catch (error: any) {
    console.error("Error fetching result history:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: TEMPLATE CHECKLIST
// ============================================================================
// [x] Uses service layer (no raw DB)
// [x] Uses getDiagnosticTenantContext in service
// [x] Validation schemas defined (N/A - GET with URL param)
// [x] Proper error handling
// [x] API contract unchanged
