import { NextRequest, NextResponse } from "next/server";
import { createTwilioProvider } from "@healthai/integrations/src/adapters/messaging/twilio";
import {
  AgentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Twilio webhook payload validation schema
 */
const TwilioWebhookSchema = z.object({
  To: z.string().regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number format"),
  From: z.string().regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number format"),
  CallSid: z.string().min(1, "CallSid is required"),
  AccountSid: z.string().min(1, "AccountSid is required"),
  CallStatus: z.string().optional(),
  Direction: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No additional types needed for this webhook

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/voice/webhook
 *
 * Description: Twilio voice webhook endpoint for incoming calls
 *
 * Authentication: Twilio signature verification
 * Authorization: Valid Twilio signature
 *
 * Request:
 * - Headers: x-twilio-signature (required)
 * - Body: multipart/form-data with Twilio call parameters
 * - Query: tenantId (required)
 *
 * Response:
 * - 200: TwiML XML response
 * - 401: Invalid Twilio signature
 * - 400: Invalid payload or missing tenantId
 * - 403: Agent unavailable
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes per tenant
 */
async function handleVoiceWebhook(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Signature Verification (Required for webhooks)
  // ------------------------------------------------------------------------
  try {
    const twilioSignature = req.headers.get("x-twilio-signature");
    const url = req.url;

    if (!twilioSignature) {
      console.error("[Voice Webhook] Missing Twilio signature");
      return new NextResponse(
        `<Response><Say>Unauthorized request.</Say></Response>`,
        {
          status: 401,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    // Get form data for signature verification
    const formData = await req.formData();
    const params: Record<string, string> = {};
    formData.forEach((value, key) => {
      params[key] = value.toString();
    });

    // Verify Twilio signature using integration package
    const twilioConfig = {
      accountSid: process.env.TWILIO_ACCOUNT_SID!,
      authToken: process.env.TWILIO_AUTH_TOKEN!,
      phoneNumber: process.env.TWILIO_PHONE_NUMBER!,
    };

    if (!twilioConfig.authToken || !twilioConfig.accountSid) {
      console.error("[Voice Webhook] Twilio credentials not configured");
      return new NextResponse(
        `<Response><Say>System configuration error.</Say></Response>`,
        {
          status: 500,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    const twilioProvider = createTwilioProvider(twilioConfig);
    const isValid = twilioProvider.verifyWebhookSignature(
      twilioSignature,
      url,
      params,
    );

    if (!isValid) {
      console.error("[Voice Webhook] Invalid Twilio signature");
      return new NextResponse(
        `<Response><Say>Unauthorized request.</Say></Response>`,
        {
          status: 401,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input (Required)
    // ------------------------------------------------------------------------
    const validation = TwilioWebhookSchema.safeParse(params);
    if (!validation.success) {
      console.error("[Voice Webhook] Validation error:", validation.error);
      return new NextResponse(
        `<Response><Say>Invalid request parameters.</Say></Response>`,
        {
          status: 400,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    const data = validation.data;

    // Get tenantId from headers or query params
    const tenantIdFromHeader = req.headers.get("x-tenant-id");
    const searchParams = req.nextUrl.searchParams;
    const tenantIdFromQuery = searchParams.get("tenantId");

    const tenantId = tenantIdFromHeader || tenantIdFromQuery;

    if (!tenantId) {
      console.error("[Voice Webhook] Missing tenantId in request");
      return new NextResponse(
        `<Response><Say>System configuration error. Tenant ID missing.</Say></Response>`,
        {
          status: 400,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    let masterAgent;
    try {
      masterAgent = await AgentService.getMasterAgent(tenantId);
    } catch (error) {
      console.error("[Voice Webhook] No master agent found:", error);
      return new NextResponse(
        `<Response><Say>The voice agent is currently unavailable.</Say></Response>`,
        {
          status: 403,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    if (!masterAgent.isActive) {
      console.error("[Voice Webhook] Master agent is inactive");
      return new NextResponse(
        `<Response><Say>The voice agent is currently unavailable.</Say></Response>`,
        {
          status: 403,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    // Get voice server URL
    const voiceServerUrl = process.env.VOICE_SERVER_PUBLIC_URL?.replace(
      /^http/,
      "ws",
    );

    if (!voiceServerUrl) {
      console.error("[Voice Webhook] VOICE_SERVER_PUBLIC_URL not configured");
      return new NextResponse(
        `<Response><Say>System configuration error. Voice server URL missing.</Say></Response>`,
        {
          status: 500,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    const streamUrl = `${voiceServerUrl}/api/voice/stream?tenantId=${tenantId}`;

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Connect>
        <Stream url="${streamUrl}">
            <Parameter name="tenantId" value="${tenantId}" />
            <Parameter name="callSid" value="${data.CallSid}" />
            <Parameter name="from" value="${data.From}" />
            <Parameter name="to" value="${data.To}" />
        </Stream>
    </Connect>
</Response>`;

    return new NextResponse(twiml, {
      headers: { "Content-Type": "text/xml" },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[Voice Webhook] Error:", error);

    if (error instanceof Error) {
      return new NextResponse(
        `<Response><Say>An error occurred: ${error.message}</Say></Response>`,
        {
          status: 500,
          headers: { "Content-Type": "text/xml" },
        },
      );
    }

    return new NextResponse(
      `<Response><Say>An error occurred.</Say></Response>`,
      {
        status: 500,
        headers: { "Content-Type": "text/xml" },
      },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(handleVoiceWebhook, RateLimitPresets.general);
