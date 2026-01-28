/**
 * API Route: Update Home Collection Slot
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  HomeCollectionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 */
const UpdateSlotSchema = z.object({
  maxCollections: z
    .number()
    .int()
    .min(0, "Max collections must be non-negative"),
  isActive: z.boolean(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Route context type
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * PATCH /api/home-collection/slots/[id]
 *
 * Description: Update a home collection slot
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Body: { maxCollections: number, isActive: boolean }
 * - Params: id (slot ID)
 *
 * Response:
 * - 200: Updated slot
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Slot not found
 * - 500: Server error
 *
 * Rate Limit: 30 req/min
 */
async function updateSlotHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    // Extract URL params
    const { id } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = UpdateSlotSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------

    // First, get the existing slot to validate
    const existingSlot = await HomeCollectionService.findSlotById(
      user.tenantId,
      id,
    );

    if (!existingSlot) {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }

    // Validate: maxCollections >= bookedCount
    if (data.maxCollections < existingSlot.bookedCount) {
      return NextResponse.json(
        {
          error: `Max collections cannot be less than booked count (${existingSlot.bookedCount})`,
        },
        { status: 400 },
      );
    }

    // Update the slot
    const updatedSlot = await HomeCollectionService.updateSlot(
      user.tenantId,
      id,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedSlot, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(`[API] Error updating slot:`, error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Slot not found" }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const PATCH = withRateLimit(
  updateSlotHandler,
  RateLimitPresets.userManagement,
);
