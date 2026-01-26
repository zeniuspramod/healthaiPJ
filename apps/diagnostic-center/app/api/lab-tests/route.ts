import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabTestService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { CreateLabTestSchema, validateRequest } from "@/lib/validation/schemas";

/**
 * GET /api/lab-tests
 *
 * Description: Retrieve all lab tests for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Query: None
 *
 * Response:
 * - 200: Array of lab tests with equipment relation
 * - 401: Unauthorized (no user or tenantId)
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute (general preset)
 */
async function getHandler(request: NextRequest) {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const tests = await LabTestService.getLabTests(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(tests);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error fetching lab tests:", error);
    return NextResponse.json(
      { error: "Failed to fetch lab tests" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/lab-tests
 *
 * Description: Create a new lab test for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body: Lab test creation data (validated against CreateLabTestSchema)
 *
 * Response:
 * - 201: Created lab test
 * - 400: Validation error
 * - 401: Unauthorized (no user or tenantId)
 * - 500: Server error
 *
 * Rate Limit: 30 requests per minute (userManagement preset)
 */
async function postHandler(request: NextRequest) {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Request Body
    // ------------------------------------------------------------------------
    const body = await request.json();
    const validation = validateRequest(CreateLabTestSchema, body);

    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const test = await LabTestService.createLabTest(
      user.tenantId,
      validation.data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(test, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error creating lab test:", error);
    return NextResponse.json(
      { error: "Failed to create lab test" },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
