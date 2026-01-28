import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  WhatsAppTemplateService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema for GET
 */
const QuerySchema = z.object({
  category: z.string().optional(),
  isActive: z.string().optional(),
});

/**
 * Request validation schema for POST
 */
const CreateTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  language: z.string().optional(),
  header: z.string().optional(),
  body: z.string().min(1, "Body is required"),
  footer: z.string().optional(),
  buttonType: z.string().optional(),
  buttons: z.any().optional(),
  useRichFormatting: z.boolean().optional(),
  variables: z.array(z.string()).optional(),
  includeClinicName: z.boolean().optional(),
  includeLocation: z.boolean().optional(),
  customSignature: z.string().optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/whatsapp-templates
 *
 * Description: List all WhatsApp templates for the tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: category (optional), isActive (optional boolean)
 *
 * Response:
 * - 200: Array of WhatsApp templates
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getTemplatesHandler(req: NextRequest): Promise<NextResponse> {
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
    const category = searchParams.get("category") || undefined;
    const isActive = searchParams.get("isActive") === "true" ? true : undefined;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const templates = await WhatsAppTemplateService.listTemplates(
      user.tenantId,
      { category, isActive },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(templates);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch templates" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/whatsapp-templates
 *
 * Description: Create a new custom WhatsApp template
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: Template data (name, category, body, etc.)
 *
 * Response:
 * - 201: Created template
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 30 requests/minute
 */
async function createTemplateHandler(req: NextRequest): Promise<NextResponse> {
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
    const validation = CreateTemplateSchema.safeParse(body);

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
    const template = await WhatsAppTemplateService.createTemplate(
      user.tenantId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create template" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with general rate limiting (60 req/min)
 */
export const GET = withRateLimit(getTemplatesHandler, RateLimitPresets.general);

/**
 * Export POST handler with user management rate limiting (30 req/min)
 */
export const POST = withRateLimit(
  createTemplateHandler,
  RateLimitPresets.userManagement,
);
