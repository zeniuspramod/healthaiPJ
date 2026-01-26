import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { QueueService } from "@healthai/services";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Request body for sample collection
 */
interface CollectSampleRequest {
  queueId: string;
  sampleDetails?: any;
}

// ============================================================================
// HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/queue/collect
 *
 * Collect sample for a queue entry
 *
 * @param req - Next.js request object
 * @returns Sample collection result
 *
 * Request Body:
 * - queueId: Lab order ID (required)
 * - sampleDetails: Optional sample details
 *
 * Response:
 * - 200: { success: true, message: string }
 * - 400: "Queue ID is required"
 * - 401: "Unauthorized"
 * - 500: Error message
 */
export async function POST(req: NextRequest) {
  try {
    // Step 1: Extract and validate authentication
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Step 2: Extract and validate request body
    const { queueId, sampleDetails } =
      (await req.json()) as CollectSampleRequest;

    if (!queueId) {
      return new NextResponse("Queue ID is required", { status: 400 });
    }

    // Step 3: Call service method
    const result = await QueueService.collectSample(
      user.tenantId,
      queueId,
      sampleDetails,
    );

    // Step 4: Return response
    return NextResponse.json(result);
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error collecting sample:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
