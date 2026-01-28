import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import { HomeCollectionService } from "@healthai/services";
import { z } from "zod";

export const dynamic = "force-dynamic";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema
 */
const QuerySchema = z.object({
  date: z.string().optional(),
  pincode: z.string().optional(),
  areaIds: z.string().optional(), // comma-separated area codes
  timeWindows: z.string().optional(), // comma-separated time windows
  status: z.enum(["available", "partial", "full"]).optional(),
  capacityThreshold: z.string().optional(), // format: "operator:value" e.g., "gte:50"
});

// ============================================================================
// SECTION 2: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/home-collection/slots
 *
 * Description: Fetch home collection slots with advanced filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Query Parameters:
 * - date: ISO date string (optional)
 * - pincode: Area code/pincode (optional)
 * - areaIds: Comma-separated area codes (optional)
 * - timeWindows: Comma-separated time windows (optional)
 * - status: Slot status - available, partial, full (optional)
 * - capacityThreshold: Format "operator:value" e.g., "gte:50" (optional)
 *
 * Response:
 * - 200: Array of home collection slots
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function handler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tenantId = user.tenantId;

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const { searchParams } = new URL(req.url);

    // Extract query parameters
    const date = searchParams.get("date");
    const pincode = searchParams.get("pincode");
    const areaIds = searchParams.get("areaIds");
    const timeWindows = searchParams.get("timeWindows");
    const status = searchParams.get("status");
    const capacityThreshold = searchParams.get("capacityThreshold");

    // Validate query parameters
    const validation = QuerySchema.safeParse({
      date: date || undefined,
      pincode: pincode || undefined,
      areaIds: areaIds || undefined,
      timeWindows: timeWindows || undefined,
      status: status || undefined,
      capacityThreshold: capacityThreshold || undefined,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    // Parse comma-separated values
    const areaIdsArray = areaIds
      ? areaIds.split(",").map((id) => id.trim())
      : undefined;
    const timeWindowsArray = timeWindows
      ? timeWindows.split(",").map((tw) => tw.trim())
      : undefined;

    // Parse capacity threshold
    let capacityThresholdParsed:
      | { operator: "lt" | "lte" | "gt" | "gte"; value: number }
      | undefined;
    if (capacityThreshold) {
      const parts = capacityThreshold.split(":");
      if (parts.length !== 2) {
        return NextResponse.json(
          {
            error:
              "Invalid capacity threshold format. Expected 'operator:value' (e.g., 'gte:50')",
          },
          { status: 400 },
        );
      }

      const operator = parts[0] as "lt" | "lte" | "gt" | "gte";
      const value = parseInt(parts[1], 10);

      if (!["lt", "lte", "gt", "gte"].includes(operator)) {
        return NextResponse.json(
          {
            error:
              "Invalid capacity threshold operator. Must be one of: lt, lte, gt, gte",
          },
          { status: 400 },
        );
      }

      if (isNaN(value) || value < 0 || value > 100) {
        return NextResponse.json(
          {
            error:
              "Invalid capacity threshold value. Must be a number between 0 and 100",
          },
          { status: 400 },
        );
      }

      capacityThresholdParsed = { operator, value };
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const slots = await HomeCollectionService.findSlots(tenantId, {
      date: date || undefined,
      areaCode: pincode || undefined,
      areaIds: areaIdsArray,
      timeWindows: timeWindowsArray,
      status: status as "available" | "partial" | "full" | undefined,
      capacityThreshold: capacityThresholdParsed,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(slots, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/home-collection/slots:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch home collection slots" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Using RateLimitPresets.general (60 req/min)
 */
export const GET = withRateLimit(handler, RateLimitPresets.general);
