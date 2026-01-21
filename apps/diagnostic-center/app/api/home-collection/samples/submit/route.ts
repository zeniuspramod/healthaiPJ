import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
} from "@healthai/services";
import { z } from "zod";

/**
 * POST /api/home-collection/samples/submit
 * Submit collected samples to the lab
 *
 * Request Body:
 * {
 *   labOrderIds: string[] - Array of lab order IDs to submit
 * }
 *
 * Response:
 * {
 *   submissionId: string - Unique submission identifier
 *   count: number - Number of samples submitted
 *   samples: Array<{
 *     orderNumber: string
 *     barcodeNumber: string
 *     patientName: string
 *     tests: string[]
 *   }>
 * }
 *
 * Rate Limit: 30 requests/minute (sensitive operation)
 */

// Validation schema
const submitSamplesSchema = z.object({
  labOrderIds: z
    .array(z.string().min(1, "Lab order ID cannot be empty"))
    .min(1, "At least one lab order ID is required"),
});

async function postHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Parse request body
    const body = await req.json();

    // Validate request body
    const validation = submitSamplesSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors.map((err) => ({
            field: err.path.join("."),
            message: err.message,
          })),
        },
        { status: 400 },
      );
    }

    const { labOrderIds } = validation.data;

    // Call HomeCollectionService to submit samples
    const result = await HomeCollectionService.submitSamples(
      user.tenantId,
      labOrderIds,
    );

    // Optional: Queue notification to lab staff
    // This can be added later as per requirements
    // For now, we'll log that samples have been submitted
    console.log(
      `Samples submitted: ${result.submissionId}, Count: ${result.count}`,
    );

    // Return submission receipt
    return NextResponse.json(result, {
      status: 200,
    });
  } catch (error: any) {
    console.error("Error submitting samples:", error);

    // Handle specific error cases
    if (
      error.message.includes("No lab orders provided") ||
      error.message.includes("No valid home collection lab orders found") ||
      error.message.includes("missing barcodes")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
