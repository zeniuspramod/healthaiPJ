import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

// No additional type definitions needed - using Zod schemas for validation

// ============================================================================
// SECTION 2: VALIDATION SCHEMAS
// ============================================================================

/**
 * Imaging order item validation schema
 */
const ImagingOrderItemSchema = z.object({
  serviceId: z.string().min(1, "Service ID is required"),
  serviceName: z.string().min(1, "Service name is required"),
  category: z.string().min(1, "Category is required"),
  price: z.number().positive("Price must be positive"),
});

/**
 * Create imaging order request validation schema
 */
const CreateImagingOrderSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  referringProviderId: z.string().optional(),
  clinicalIndication: z.string().optional(),
  items: z
    .array(ImagingOrderItemSchema)
    .min(1, "At least one item is required"),
  checkedInAt: z.string().datetime().optional(),
  queueJoinedAt: z.string().datetime().optional(),
});

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * POST /api/imaging-orders
 *
 * Description: Create a new imaging order with items
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: { patientId, referringProviderId?, clinicalIndication?, items[], checkedInAt?, queueJoinedAt? }
 *
 * Response:
 * - 200: Created imaging order with items, patient, and referring provider
 * - 400: Validation error (missing required fields, invalid data)
 * - 401: Unauthorized (no user or tenantId)
 * - 500: Internal server error
 *
 * Rate Limit: User Management (30 req/min)
 */
async function createImagingOrderHandler(
  req: NextRequest,
): Promise<NextResponse> {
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
    const body = await req.json();
    const validation = CreateImagingOrderSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
          message: validation.error.errors
            .map((e) => `${e.path.join(".")}: ${e.message}`)
            .join(", "),
        },
        { status: 400 },
      );
    }

    const data = validation.data;

    // Parse optional date strings to Date objects
    const checkedInAt = data.checkedInAt
      ? new Date(data.checkedInAt)
      : undefined;
    const queueJoinedAt = data.queueJoinedAt
      ? new Date(data.queueJoinedAt)
      : undefined;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const imagingOrder = await ImagingOrderService.createImagingOrder(
      user.tenantId,
      {
        patientId: data.patientId,
        referringProviderId: data.referringProviderId,
        clinicalIndication: data.clinicalIndication,
        items: data.items,
        checkedInAt,
        queueJoinedAt,
      },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(imagingOrder, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error creating imaging order:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (
        error.message.includes("not found") ||
        error.message.includes("Patient")
      ) {
        return NextResponse.json(
          { error: "Patient not found" },
          { status: 404 },
        );
      }

      // Generic error
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * GET /api/imaging-orders
 *
 * Description: Retrieve list of imaging orders with optional filtering and pagination
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: status (optional) - Filter by status (single or comma-separated)
 * - Query: patientId (optional) - Filter by patient ID
 * - Query: dateFrom (optional) - Filter by start date
 * - Query: dateTo (optional) - Filter by end date
 * - Query: search (optional) - Search by order number, patient name, or MRN
 * - Query: skip (optional) - Number of records to skip for pagination
 * - Query: take (optional) - Number of records to return (default: 50)
 *
 * Response:
 * - 200: Object with orders array, total count, and pagination metadata
 * - 400: Invalid pagination parameters
 * - 401: Unauthorized (no user or tenantId)
 * - 500: Internal server error
 *
 * Rate Limit: General (60 req/min)
 */
async function getImagingOrdersHandler(
  req: NextRequest,
): Promise<NextResponse> {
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
    const status = searchParams.get("status") || undefined;
    const patientId = searchParams.get("patientId") || undefined;
    const dateFromParam = searchParams.get("dateFrom");
    const dateToParam = searchParams.get("dateTo");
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

    // Parse date parameters
    const dateFrom = dateFromParam ? new Date(dateFromParam) : undefined;
    const dateTo = dateToParam ? new Date(dateToParam) : undefined;

    // Validate date parameters
    if (dateFrom && isNaN(dateFrom.getTime())) {
      return NextResponse.json(
        { error: "Invalid dateFrom parameter" },
        { status: 400 },
      );
    }

    if (dateTo && isNaN(dateTo.getTime())) {
      return NextResponse.json(
        { error: "Invalid dateTo parameter" },
        { status: 400 },
      );
    }

    // Parse status parameter (handle comma-separated values)
    const statusFilter = status?.includes(",")
      ? status.split(",").map((s) => s.trim())
      : status;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await ImagingOrderService.getImagingOrders(user.tenantId, {
      status: statusFilter,
      patientId,
      dateFrom,
      dateTo,
      search,
      skip,
      take,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    // For backward compatibility, return just the orders array if no pagination params
    if (skip === undefined && take === undefined) {
      return NextResponse.json(result.orders, { status: 200 });
    }

    // Return full pagination response when pagination is used
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching imaging orders:", error);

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
// SECTION 4: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export POST handler with rate limiting
 * Using userManagement rate limit preset (30 requests per minute)
 */
export const POST = withRateLimit(
  createImagingOrderHandler,
  RateLimitPresets.userManagement,
);

/**
 * Export GET handler with rate limiting
 * Using general rate limit preset (60 requests per minute)
 */
export const GET = withRateLimit(
  getImagingOrdersHandler,
  RateLimitPresets.general,
);
