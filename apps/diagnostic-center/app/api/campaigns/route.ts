import { NextRequest, NextResponse } from "next/server";
import {
  CampaignService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@/lib/middleware/tenant-context";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema for listing campaigns
 */
const ListCampaignsQuerySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
});

/**
 * Request validation schema for creating campaigns
 */
const CreateCampaignSchema = z.object({
  name: z.string().min(1, "Campaign name is required"),
  description: z.string().optional(),
  type: z.string().min(1, "Campaign type is required"),
  objective: z.string().min(1, "Campaign objective is required"),
  targetAudience: z.record(z.any()), // Required - Complex object with various filters
  channels: z.array(z.string()).min(1, "At least one channel is required"),
  whatsappTemplate: z.string().optional(),
  smsTemplate: z.string().optional(),
  emailSubject: z.string().optional(),
  emailTemplate: z.string().optional(),
  offerType: z.string().optional(),
  offerValue: z.string().optional(),
  offerCode: z.string().optional(),
  startDate: z.string().transform((val) => new Date(val)),
  endDate: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ListCampaignsQuery = z.infer<typeof ListCampaignsQuerySchema>;
type CreateCampaignData = z.infer<typeof CreateCampaignSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/campaigns
 *
 * Description: List all campaigns with optional filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Query: status (optional), type (optional)
 *
 * Response:
 * - 200: { campaigns: Campaign[] }
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: Cache for 60 seconds
 * Rate Limit: 60 requests per minute
 */
async function getCampaignsHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const context = await getDiagnosticTenantContext();

  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const searchParams = req.nextUrl.searchParams;
    const queryParams = {
      status: searchParams.get("status") || undefined,
      type: searchParams.get("type") || undefined,
    };

    const validation = ListCampaignsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const filters = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const campaigns = await CampaignService.listCampaigns(
      context.tenantId,
      filters,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { campaigns },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error listing campaigns:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to list campaigns" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/campaigns
 *
 * Description: Create a new marketing campaign
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Body: CreateCampaignData (name, type, objective, targetAudience, channels, templates, dates)
 *
 * Response:
 * - 201: { campaign: Campaign }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 */
async function createCampaignHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const context = await getDiagnosticTenantContext();

  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const body = await req.json();

    const validation = CreateCampaignSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const campaign = await CampaignService.createCampaign(context.tenantId, {
      ...data,
      createdBy: context.userId,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error creating campaign:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create campaign" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(getCampaignsHandler, RateLimitPresets.general);
export const POST = withRateLimit(
  createCampaignHandler,
  RateLimitPresets.general,
);
