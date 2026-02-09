import { NextRequest, NextResponse } from "next/server";
import {
  PlatformIntegrationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - email parameter validated inline

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

/**
 * Debug email test response structure
 */
interface DebugEmailResponse {
  success: boolean;
  provider?: string;
  result?: any;
  error?: string;
  stack?: string;
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/debug/email
 *
 * Description: Test email integration by sending a test email
 *
 * Authentication: Not Required (debug endpoint)
 * Authorization: Public (should be disabled in production)
 *
 * Request:
 * - Query Parameters:
 *   - email: string (required) - Email address to send test email to
 *
 * Response:
 * - 200: Email sent successfully or provider check completed
 *   - { success: true, provider: string, result: any }
 *   - { success: false, error: string }
 * - 400: Missing email parameter
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute per IP (RateLimitPresets.general)
 *
 * Notes:
 * - Debug endpoint for testing Platform Integration email functionality
 * - Should be disabled or protected in production environments
 * - Useful for verifying email provider configuration
 */
async function debugEmailHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  // ═══════════════════════════════════════════════════════════
  // 1. VALIDATE QUERY PARAMETERS
  // ═══════════════════════════════════════════════════════════
  const searchParams = req.nextUrl.searchParams;
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  try {
    // Testing Platform Email Integration

    // ═══════════════════════════════════════════════════════════
    // 2. CHECK EMAIL PROVIDER
    // ═══════════════════════════════════════════════════════════
    const provider = await PlatformIntegrationService.getEmailProvider();
    if (!provider) {
      const response: DebugEmailResponse = {
        success: false,
        error:
          "No email provider found via PlatformIntegrationService.getEmailProvider()",
      };
      return NextResponse.json(response);
    }

    // Provider found

    // ═══════════════════════════════════════════════════════════
    // 3. SEND TEST EMAIL
    // ═══════════════════════════════════════════════════════════
    const result = await PlatformIntegrationService.sendEmail({
      to: email,
      subject: "Debug Test Email",
      html: "<p>This is a test email to verify Platform Integration from Auth Gateway.</p>",
      text: "This is a test email to verify Platform Integration from Auth Gateway.",
    });

    // ═══════════════════════════════════════════════════════════
    // 4. RETURN SUCCESS RESPONSE
    // ═══════════════════════════════════════════════════════════
    const response: DebugEmailResponse = {
      success: true,
      provider: provider.constructor.name,
      result,
    };

    return NextResponse.json(response);
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Debug] Email Test Failed:', error)

    const response: DebugEmailResponse = {
      success: false,
      error: error.message,
      stack: error.stack,
    };

    return NextResponse.json(response, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export GET handler with general rate limiting
 * Uses RateLimitPresets.general: 60 requests per minute per IP
 */
export const GET = withRateLimit(debugEmailHandler, RateLimitPresets.general);
