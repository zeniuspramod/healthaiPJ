import { NextRequest, NextResponse } from "next/server";
import {
  LeadService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@/lib/middleware/tenant-context";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema for listing leads
 */
const ListLeadsQuerySchema = z.object({
  status: z
    .enum(["new", "contacted", "interested", "qualified", "converted", "lost"])
    .optional(),
  source: z.string().optional(),
  assignedTo: z.string().optional(),
  minScore: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(0).max(100))
    .optional(),
});

/**
 * Request validation schema for creating leads
 */
const CreateLeadSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number format"),
  email: z.string().email("Invalid email format").optional(),
  whatsappNumber: z
    .string()
    .regex(/^\+?[1-9]\d{9,14}$/, "Invalid WhatsApp number format")
    .optional(),
  age: z.number().int().positive().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  city: z.string().optional(),
  pincode: z
    .string()
    .regex(/^\d{6}$/, "Invalid pincode format")
    .optional(),
  source: z.string().min(1, "Source is required"),
  sourceDetails: z.any().optional(),
  interestedTests: z.array(z.string()).optional(),
  interestedPackages: z.array(z.string()).optional(),
  preferredDate: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  preferredTime: z.string().optional(),
  budget: z.string().optional(),
  whatsappConsent: z.boolean().optional(),
  smsConsent: z.boolean().optional(),
  emailConsent: z.boolean().optional(),
  notes: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ListLeadsQuery = z.infer<typeof ListLeadsQuerySchema>;
type CreateLeadData = z.infer<typeof CreateLeadSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/leads
 *
 * Description: List all leads with optional filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Query: status (optional), source (optional), assignedTo (optional), minScore (optional)
 *
 * Response:
 * - 200: { leads: Lead[] }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: Cache for 30 seconds
 * Rate Limit: 60 requests per minute
 */
async function getLeadsHandler(req: NextRequest): Promise<NextResponse> {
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
      source: searchParams.get("source") || undefined,
      assignedTo: searchParams.get("assignedTo") || undefined,
      minScore: searchParams.get("minScore") || undefined,
    };

    const validation = ListLeadsQuerySchema.safeParse(queryParams);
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
    const leads = await LeadService.listLeads(context.tenantId, filters);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { leads },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error listing leads:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to list leads" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/leads
 *
 * Description: Create a new lead
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Body: CreateLeadData (firstName, lastName, phone, source, etc.)
 *
 * Response:
 * - 201: { lead: Lead }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 */
async function createLeadHandler(req: NextRequest): Promise<NextResponse> {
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

    const validation = CreateLeadSchema.safeParse(body);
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
    const lead = await LeadService.createLead(context.tenantId, data);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error creating lead:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create lead" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(getLeadsHandler, RateLimitPresets.general);
export const POST = withRateLimit(createLeadHandler, RateLimitPresets.general);
