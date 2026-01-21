import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
} from "@healthai/services";
import { z } from "zod";

/**
 * POST /api/home-collection/samples/receive
 * Receive samples at the lab
 *
 * Request Body:
 * {
 *   barcodeNumber: string - Barcode number of the sample to receive
 * }
 *
 * Response:
 * {
 *   success: boolean
 *   sample: {
 *     id: string
 *     barcodeNumber: string
 *     orderNumber: string
 *     patientName: string
 *     tests: string[]
 *     receivedAt: string
 *     status: string
 *   }
 * }
 *
 * Rate Limit: 30 requests/minute (sensitive operation)
 */

// Validation schema
const receiveSampleSchema = z.object({
  barcodeNumber: z.string().min(1, "Barcode number is required"),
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
    const validation = receiveSampleSchema.safeParse(body);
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

    const { barcodeNumber } = validation.data;

    // Call HomeCollectionService to receive sample
    // receivedBy is extracted from the authenticated user session
    const result = await HomeCollectionService.receiveSample(
      user.tenantId,
      barcodeNumber,
      user.id,
    );

    // Return sample details and reception confirmation
    return NextResponse.json(
      {
        success: true,
        sample: {
          id: result.id,
          barcodeNumber: result.barcodeNumber,
          orderNumber: result.orderNumber,
          patientName: result.patientName,
          tests: result.tests,
          receivedAt: result.receivedAt.toISOString(),
          status: result.status,
        },
      },
      {
        status: 200,
      },
    );
  } catch (error: any) {
    console.error("Error receiving sample:", error);

    // Handle specific error cases
    if (
      error.message.includes("Barcode number is required") ||
      error.message.includes("not found") ||
      error.message.includes("has not been submitted yet") ||
      error.message.includes("has already been received")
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
