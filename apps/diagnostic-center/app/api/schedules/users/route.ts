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
 * Query parameter validation schema for GET /api/schedules/users
 */
const GetSchedulesQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  startDate: z
    .string()
    .optional()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: "startDate must be a valid ISO 8601 date string",
    }),
  endDate: z
    .string()
    .optional()
    .refine((val) => !val || !isNaN(Date.parse(val)), {
      message: "endDate must be a valid ISO 8601 date string",
    }),
  page: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive())
    .optional(),
  pageSize: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive().max(100))
    .optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/schedules/users
 *
 * Description: Fetch user schedules with filtering and pagination
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Query Parameters:
 *   - userId (optional): Filter by specific user UUID
 *   - startDate (optional): Filter schedules effective from this date (ISO 8601)
 *   - endDate (optional): Filter schedules effective until this date (ISO 8601)
 *   - page (optional): Page number for pagination (default: 1)
 *   - pageSize (optional): Number of records per page (default: 20, max: 100)
 *
 * Response:
 * - 200: Success - Returns paginated schedules with metadata
 *   {
 *     data: UserSchedule[],
 *     pagination: {
 *       currentPage: number,
 *       pageSize: number,
 *       totalRecords: number,
 *       totalPages: number
 *     }
 *   }
 * - 400: Validation error - Invalid query parameters
 * - 401: Unauthorized - Missing or invalid authentication
 * - 500: Server error - Internal server error
 *
 * PWA: Cache for 60 seconds with stale-while-revalidate
 * Rate Limit: 100 requests per 15 minutes
 */
async function getSchedulesHandler(req: NextRequest): Promise<NextResponse> {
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
    const { searchParams } = new URL(req.url);

    // Extract query parameters
    const queryParams = {
      userId: searchParams.get("userId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      page: searchParams.get("page") || undefined,
      pageSize: searchParams.get("pageSize") || undefined,
    };

    // Validate query parameters
    const validation = GetSchedulesQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
        },
        { status: 400 },
      );
    }

    const { userId, startDate, endDate, page, pageSize } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------

    // If both startDate and endDate are the same (today-only view), use getActiveSchedulesForDate
    // This filters by day of week, not just effective date range
    if (startDate && endDate && startDate === endDate) {
      const date = new Date(startDate);
      const allSchedules = await UserScheduleService.getActiveSchedulesForDate(
        user.tenantId,
        date,
      );

      // Apply user filter if provided
      const filteredSchedules = userId
        ? allSchedules.filter((s) => s.userId === userId)
        : allSchedules;

      // Apply pagination
      const currentPage = page || 1;
      const currentPageSize = Math.min(pageSize || 10, 100);
      const skip = (currentPage - 1) * currentPageSize;
      const paginatedSchedules = filteredSchedules.slice(
        skip,
        skip + currentPageSize,
      );

      // Return paginated result for today view
      return NextResponse.json(
        {
          data: paginatedSchedules,
          pagination: {
            currentPage,
            pageSize: currentPageSize,
            totalRecords: filteredSchedules.length,
            totalPages: Math.ceil(filteredSchedules.length / currentPageSize),
          },
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
          },
        },
      );
    }

    // Otherwise use findMany for date range queries with pagination
    const result = await UserScheduleService.findMany(user.tenantId, {
      userId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      page,
      pageSize,
      isActive: true,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in GET /api/schedules/users:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Resource not found" },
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
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getSchedulesHandler, RateLimitPresets.general);

// ============================================================================
// SECTION 4: POST VALIDATION SCHEMAS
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
 * Request body validation schema for POST /api/schedules/users
 * Supports both single day and recurring schedules
 */
const CreateScheduleSchema = z
  .object({
    userId: z.string().uuid("User ID must be a valid UUID"),
    scheduleType: z.enum(["regular", "temporary", "override"]),
    effectiveFrom: z
      .string()
      .datetime("Effective from must be a valid ISO 8601 date"),
    effectiveTo: z
      .string()
      .datetime("Effective to must be a valid ISO 8601 date")
      .optional(),

    // For single day schedules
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

    // For recurring schedules (multiple days)
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),

    serviceTypes: z
      .array(z.string())
      .min(1, "At least one service type is required"),
  })
  .refine(
    (data) =>
      (data.dayOfWeek !== undefined) !== (data.daysOfWeek !== undefined),
    { message: "Must provide either dayOfWeek or daysOfWeek, not both" },
  )
  .refine(
    (data) => {
      // If single day, must have startTime and endTime
      if (data.dayOfWeek !== undefined) {
        return data.startTime !== undefined && data.endTime !== undefined;
      }
      // If recurring, must have startTime and endTime
      if (data.daysOfWeek !== undefined) {
        return data.startTime !== undefined && data.endTime !== undefined;
      }
      return true;
    },
    { message: "startTime and endTime are required" },
  );

// ============================================================================
// SECTION 5: POST HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/schedules/users
 *
 * Description: Create new user schedule(s) - supports single day or recurring schedules
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body (Single Day):
 *   {
 *     userId: string (UUID),
 *     scheduleType: 'regular' | 'temporary' | 'override',
 *     effectiveFrom: string (ISO 8601),
 *     effectiveTo?: string (ISO 8601),
 *     dayOfWeek: number (0-6, Sunday-Saturday),
 *     startTime: string (HH:MM),
 *     endTime: string (HH:MM),
 *     breaks?: Array<{ startTime: string, endTime: string, type: string }>,
 *     serviceTypes: string[]
 *   }
 * - Body (Recurring):
 *   {
 *     userId: string (UUID),
 *     scheduleType: 'regular' | 'temporary' | 'override',
 *     effectiveFrom: string (ISO 8601),
 *     effectiveTo?: string (ISO 8601),
 *     daysOfWeek: number[] (0-6, Sunday-Saturday),
 *     startTime: string (HH:MM),
 *     endTime: string (HH:MM),
 *     breaks?: Array<{ startTime: string, endTime: string, type: string }>,
 *     serviceTypes: string[]
 *   }
 *
 * Response:
 * - 200: Success - Returns created schedule(s)
 *   Single day: UserSchedule
 *   Recurring: UserSchedule[]
 * - 400: Validation error - Invalid request body or business rule violation
 * - 401: Unauthorized - Missing or invalid authentication
 * - 500: Server error - Internal server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes
 */
async function createScheduleHandler(req: NextRequest): Promise<NextResponse> {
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
    const body = await req.json();

    // Validate request body
    const validation = CreateScheduleSchema.safeParse(body);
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
    let result;

    // Check if creating recurring schedule (multiple days)
    if (data.daysOfWeek && data.daysOfWeek.length > 0) {
      result = await UserScheduleService.createRecurring(
        user.tenantId,
        data.userId,
        data.daysOfWeek,
        {
          startTime: data.startTime!,
          endTime: data.endTime!,
          breaks: data.breaks,
        },
        {
          scheduleType: data.scheduleType,
          effectiveFrom: new Date(data.effectiveFrom),
          effectiveTo: data.effectiveTo
            ? new Date(data.effectiveTo)
            : undefined,
          serviceTypes: data.serviceTypes,
        },
      );
    } else {
      // Single day schedule
      result = await UserScheduleService.create(user.tenantId, {
        userId: data.userId,
        scheduleType: data.scheduleType,
        effectiveFrom: new Date(data.effectiveFrom),
        effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : undefined,
        dayOfWeek: data.dayOfWeek!,
        startTime: data.startTime!,
        endTime: data.endTime!,
        breaks: data.breaks,
        serviceTypes: data.serviceTypes,
      });
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/schedules/users:", error);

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
          { error: "Resource not found" },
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

export const POST = withRateLimit(
  createScheduleHandler,
  RateLimitPresets.general,
);
