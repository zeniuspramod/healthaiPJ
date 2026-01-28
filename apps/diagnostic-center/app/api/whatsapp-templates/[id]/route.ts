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
 * Request validation schema for PUT
 */
const UpdateTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().optional(),
  language: z.string().optional(),
  header: z.string().optional(),
  body: z.string().optional(),
  footer: z.string().optional(),
  buttonType: z.string().optional(),
  buttons: z.any().optional(),
  useRichFormatting: z.boolean().optional(),
  variables: z.array(z.string()).optional(),
  includeClinicName: z.boolean().optional(),
  includeLocation: z.boolean().optional(),
  customSignature: z.string().optional(),
  isActive: z.boolean().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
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
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/whatsapp-templates/[id]
 *
 * Description: Get a single WhatsApp template by ID
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (template ID)
 *
 * Response:
 * - 200: Template object
 * - 401: Unauthorized
 * - 404: Template not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getTemplateHandler(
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
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const template = await WhatsAppTemplateService.getTemplate(
      user.tenantId,
      id,
    );

    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(template);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates/[id]:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Template not found" },
          { status: 404 },
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch template" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/whatsapp-templates/[id]
 *
 * Description: Update a WhatsApp template
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (template ID)
 * - Body: Template update data
 *
 * Response:
 * - 200: Updated template
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Template not found
 * - 500: Server error
 *
 * Rate Limit: 30 requests/minute
 */
async function updateTemplateHandler(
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
    const { id } = await context.params;
    const body = await req.json();

    const validation = UpdateTemplateSchema.safeParse(body);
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
    const template = await WhatsAppTemplateService.updateTemplate(
      user.tenantId,
      id,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(template);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates/[id]:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Template not found" },
          { status: 404 },
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to update template" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/whatsapp-templates/[id]
 *
 * Description: Delete a WhatsApp template
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (template ID)
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized
 * - 404: Template not found
 * - 500: Server error
 *
 * Rate Limit: 30 requests/minute
 */
async function deleteTemplateHandler(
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
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    await WhatsAppTemplateService.deleteTemplate(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates/[id]:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Template not found" },
          { status: 404 },
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete template" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with general rate limiting (60 req/min)
 */
export const GET = withRateLimit(getTemplateHandler, RateLimitPresets.general);

/**
 * Export PUT handler with user management rate limiting (30 req/min)
 */
export const PUT = withRateLimit(
  updateTemplateHandler,
  RateLimitPresets.userManagement,
);

/**
 * Export DELETE handler with user management rate limiting (30 req/min)
 */
export const DELETE = withRateLimit(
  deleteTemplateHandler,
  RateLimitPresets.userManagement,
);
