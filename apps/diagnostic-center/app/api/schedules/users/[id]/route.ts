import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UserScheduleService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Break validation schema
 */
const BreakSchema = z.object({
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Break start time must be in HH:MM format"),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Break end time must be in HH:MM format"),
  type: z.string().min(1, "Break type is required"),
});

/**
 * Request body validation schema for PUT /api/schedules/users/[id]
 */
const UpdateScheduleSchema = z.object({
  scheduleType: z.enum(["regular", "temporary", "override"]).optional(),
  effectiveFrom: z
    .string()
    .datetime("Effective from must be a valid ISO 8601 date")
    .optional(),
  effectiveTo: z
    .string()
    .datetime("Effective to must be a valid ISO 8601 date")
    .optional(),
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Start time must be in HH:MM format")
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "End time must be in HH:MM format")
    .optional(),
  breaks: z.array(BreakSchema).optional(),
  serviceTypes: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic route
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * PUT /api/schedules/users/[id]
 *
 * Description: Update an existing user schedule
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params:
 *   - id: Schedule ID (UUID)
 * - Body:
 *   {
 *     scheduleType?: 'regular' | 'temporary' | 'override',
 *     effectiveFrom?: string (ISO 8601),
 *     effectiveTo?: string (ISO 8601),
 *     dayOfWeek?: number (0-6, Sunday-Saturday),
 *     startTime?: string (HH:MM),
 *     endTime?: string (HH:MM),
 *     breaks?: Array<{ startTime: string, endTime: string, type: string }>,
 *     serviceTypes?: string[],
 *     isActive?: boolean
 *   }
 *
 * Response:
 * - 200: Success - Returns updated schedule
 * - 400: Validation error - Invalid request body or business rule violation
 * - 401: Unauthorized - Missing or invalid authentication
 * - 404: Not found - Schedule does not exist
 * - 500: Server error - Internal server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes
 */
async function updateScheduleHandler(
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
    const validation = UpdateScheduleSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
        },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const schedule = await UserScheduleService.update(user.tenantId, id, {
      scheduleType: data.scheduleType,
      effectiveFrom: data.effectiveFrom
        ? new Date(data.effectiveFrom)
        : undefined,
      effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : undefined,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      breaks: data.breaks,
      serviceTypes: data.serviceTypes,
      isActive: data.isActive,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(schedule, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in PUT /api/schedules/users/[id]:", error);

    if (error instanceof Error) {
      // Handle validation errors from service layer
      if (
        error.message.includes("validation failed") ||
        error.message.includes("overlap")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Schedule not found" },
          { status: 404 },
        );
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
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const PUT = withRateLimit(
  updateScheduleHandler,
  RateLimitPresets.general,
);

// ============================================================================
// SECTION 5: DELETE HANDLER FUNCTION
// ============================================================================

/**
 * DELETE /api/schedules/users/[id]
 *
 * Description: Delete a user schedule (hard delete)
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params:
 *   - id: Schedule ID (UUID)
 *
 * Response:
 * - 200: Success - Returns { success: true }
 * - 401: Unauthorized - Missing or invalid authentication
 * - 404: Not found - Schedule does not exist
 * - 500: Server error - Internal server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes
 */
async function deleteScheduleHandler(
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

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    await UserScheduleService.hardDelete(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in DELETE /api/schedules/users/[id]:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Schedule not found" },
          { status: 404 },
        );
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
// SECTION 6: EXPORT WITH RATE LIMITING
// ============================================================================

export const DELETE = withRateLimit(
  deleteScheduleHandler,
  RateLimitPresets.general,
);
