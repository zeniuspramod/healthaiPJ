import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiagnosticPatientService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Query parameter types for patient listing
 */
interface PatientQueryParams {
  search?: string;
  skip?: string;
  take?: string;
}

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/patients
 *
 * Description: Retrieve list of patients with optional search and pagination
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: search (optional) - Search term for firstName, lastName, phone
 * - Query: skip (optional) - Number of records to skip for pagination
 * - Query: take (optional) - Number of records to return (default: 10)
 *
 * Response:
 * - 200: Object with patients array, total count, and pagination metadata
 * - 400: Invalid pagination parameters
 * - 401: Unauthorized (no user or tenantId)
 * - 500: Internal server error
 *
 * Rate Limit: General (60 req/min)
 */
async function getPatientsHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const skipParam = searchParams.get("skip");
    const takeParam = searchParams.get("take");

    // Parse pagination parameters
    const skip = skipParam ? parseInt(skipParam, 10) : undefined;
    const take = takeParam ? parseInt(takeParam, 10) : undefined;

    // Validate pagination parameters
    if (skip !== undefined && (isNaN(skip) || skip < 0)) {
      return NextResponse.json(
        { error: "Invalid skip parameter" },
        { status: 400 },
      );
    }

    if (take !== undefined && (isNaN(take) || take < 1 || take > 100)) {
      return NextResponse.json(
        { error: "Invalid take parameter (must be between 1 and 100)" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await DiagnosticPatientService.getPatients(user.tenantId, {
      search,
      skip,
      take,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching patients:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Using general rate limit preset (60 requests per minute)
 */
export const GET = withRateLimit(getPatientsHandler, RateLimitPresets.general);
