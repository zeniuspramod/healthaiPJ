// ============================================================================
// SECTION 1: IMPORTS
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  QueueService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Imaging queue item response
 */
interface ImagingQueueItem {
  id: string;
  token: string;
  patientName: string;
  timestamp: Date;
  status: string;
  services: Array<any>;
}

/**
 * Imaging queue response
 */
interface ImagingQueueResponse {
  queue: ImagingQueueItem[];
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/imaging-queue
 *
 * Retrieves the active imaging queue for the diagnostic center
 *
 * @returns Active imaging queue items (scheduled and in_progress orders)
 *
 * Business Logic:
 * - Returns imaging orders with status: scheduled, in_progress
 * - Orders by priority (urgent first) then creation time (FIFO)
 * - Includes patient name, token, timestamp, status, and services
 *
 * Authentication:
 * - Requires authenticated user with tenantId
 *
 * Rate Limiting:
 * - General rate limit preset applied
 */
async function getHandler(): Promise<
  NextResponse<ImagingQueueResponse | { error: string; details?: string }>
> {
  try {
    // Step 1: Extract and validate authentication
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Step 2: Get tenant context (handled by service)
    // Step 3: Call service method
    const queue = await QueueService.getImagingQueue(user.tenantId);

    // Step 4: Return response
    return NextResponse.json({ queue });
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error fetching imaging queue:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORTS
// ============================================================================

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
