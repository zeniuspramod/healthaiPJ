import { NextRequest, NextResponse } from "next/server";
import {
  WhatsAppBotService,
  IntegrationConfigurationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@/lib/middleware/tenant-context";
import { z } from "zod";
import crypto from "crypto";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * WhatsApp webhook message validation schema
 */
const WhatsAppMessageSchema = z.object({
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          value: z.object({
            messages: z
              .array(
                z.object({
                  from: z.string().min(1, "From is required"),
                  id: z.string().min(1, "Message ID is required"),
                  type: z.string().min(1, "Type is required"),
                  text: z
                    .object({
                      body: z.string(),
                    })
                    .optional(),
                  timestamp: z.string().min(1, "Timestamp is required"),
                }),
              )
              .min(1),
          }),
        }),
      ),
    }),
  ),
});

/**
 * WhatsApp webhook verification query parameters
 */
const WhatsAppVerificationSchema = z.object({
  "hub.mode": z.literal("subscribe"),
  "hub.verify_token": z.string().min(1, "Verify token is required"),
  "hub.challenge": z.string().min(1, "Challenge is required"),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type WhatsAppMessage = z.infer<typeof WhatsAppMessageSchema>;
type WhatsAppVerification = z.infer<typeof WhatsAppVerificationSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * POST /api/whatsapp/webhook
 *
 * Description: WhatsApp webhook endpoint for incoming messages
 *
 * Authentication: WhatsApp signature verification
 * Authorization: Valid WhatsApp signature
 *
 * Request:
 * - Headers: x-hub-signature-256 (required)
 * - Body: WhatsApp webhook payload
 *
 * Response:
 * - 200: { status: 'ok' | 'no_message' }
 * - 401: Invalid signature or unauthorized
 * - 400: Invalid payload
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes per tenant
 */
async function handleWhatsAppMessage(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Signature Verification (Required for webhooks)
  // ------------------------------------------------------------------------
  try {
    const signature = req.headers.get("x-hub-signature-256");

    if (!signature) {
      console.error("[WhatsApp Webhook] Missing signature");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get raw body for signature verification
    const body = await req.text();
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    if (!appSecret) {
      console.error("[WhatsApp Webhook] WHATSAPP_APP_SECRET not configured");
      return NextResponse.json(
        { error: "System configuration error" },
        { status: 500 },
      );
    }

    // Verify WhatsApp signature
    const expectedSignature =
      "sha256=" +
      crypto.createHmac("sha256", appSecret).update(body).digest("hex");

    if (signature !== expectedSignature) {
      console.error("[WhatsApp Webhook] Invalid signature");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input (Required)
    // ------------------------------------------------------------------------
    const parsedBody = JSON.parse(body);

    const validation = WhatsAppMessageSchema.safeParse(parsedBody);
    if (!validation.success) {
      // Check if it's a status update (no messages)
      if (!parsedBody.entry?.[0]?.changes?.[0]?.value?.messages) {
        return NextResponse.json({ status: "no_message" });
      }

      console.error("[WhatsApp Webhook] Validation error:", validation.error);
      return NextResponse.json(
        { error: "Invalid payload", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;
    const message = data.entry[0].changes[0].value.messages[0];

    // Get tenant context
    const context = await getDiagnosticTenantContext();

    if (!context) {
      console.error("[WhatsApp Webhook] No tenant context found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await WhatsAppBotService.handleIncomingMessage(context.tenantId, {
      from: message.from,
      messageId: message.id,
      type: message.type,
      text: message.text?.body,
      timestamp: message.timestamp,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[WhatsApp Webhook] Error:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * GET /api/whatsapp/webhook
 *
 * Description: WhatsApp webhook verification endpoint
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Query: hub.mode, hub.verify_token, hub.challenge
 *
 * Response:
 * - 200: Challenge string (plain text)
 * - 400: Invalid verification request
 * - 401: Unauthorized
 * - 403: Token mismatch
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes
 */
async function handleWhatsAppVerification(
  req: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const context = await getDiagnosticTenantContext();

  if (!context) {
    console.error("[WhatsApp Webhook] No tenant context for verification");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const searchParams = req.nextUrl.searchParams;
    const queryParams = {
      "hub.mode": searchParams.get("hub.mode"),
      "hub.verify_token": searchParams.get("hub.verify_token"),
      "hub.challenge": searchParams.get("hub.challenge"),
    };

    const validation = WhatsAppVerificationSchema.safeParse(queryParams);
    if (!validation.success) {
      console.error(
        "[WhatsApp Webhook] Verification validation error:",
        validation.error,
      );
      return NextResponse.json(
        { error: "Invalid verification request" },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const whatsappIntegration =
      await IntegrationConfigurationService.getIntegration(
        context.tenantId,
        "whatsapp",
      );

    if (!whatsappIntegration) {
      console.error("[WhatsApp Webhook] No WhatsApp integration configured");
      return NextResponse.json(
        { error: "WhatsApp integration not configured" },
        { status: 403 },
      );
    }

    // Get verify token from configuration
    const config = whatsappIntegration.config as {
      verifyToken?: string;
      verify_token?: string;
    };
    const verifyToken = config.verifyToken || config.verify_token;

    if (!verifyToken) {
      console.error("[WhatsApp Webhook] No verify token in configuration");
      return NextResponse.json(
        { error: "Verify token not configured" },
        { status: 403 },
      );
    }

    if (data["hub.verify_token"] !== verifyToken) {
      console.error("[WhatsApp Webhook] Verification failed - token mismatch");
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return new NextResponse(data["hub.challenge"]);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[WhatsApp Webhook] Verification error:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(
  handleWhatsAppMessage,
  RateLimitPresets.general,
);
export const GET = withRateLimit(
  handleWhatsAppVerification,
  RateLimitPresets.general,
);
