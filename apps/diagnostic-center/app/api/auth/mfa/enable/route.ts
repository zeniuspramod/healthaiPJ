import { NextRequest, NextResponse } from "next/server";
import {
  AuthIdentityService,
  MfaService,
  CrossPortalSessionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema for MFA enable
 */
const EnableMfaSchema = z.object({
  token: z.string().length(6, "Token must be 6 digits"),
  secret: z.string().min(1, "Secret is required"),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type EnableMfaData = z.infer<typeof EnableMfaSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/mfa/enable
 *
 * Description: Enable MFA for authenticated user after verification
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request Body:
 * - token: 6-digit verification code from authenticator app
 * - secret: MFA secret from setup endpoint
 *
 * Response:
 * - 200: { success: true }
 * - 400: Validation error or invalid verification code
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 5 requests/15 minutes (auth preset)
 */
async function enableMfaHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const authToken = req.cookies.get("auth_token")?.value;
  if (!authToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await CrossPortalSessionService.validateSession(authToken);
  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const body = await req.json();

    // Validate request body
    const validation = EnableMfaSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { token, secret } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    // Verify the token with the secret
    const isValid = MfaService.verifyToken(token, secret);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid verification code" },
        { status: 400 },
      );
    }

    // Enable MFA in AuthIdentity
    await AuthIdentityService.storeMfaSecret(session.email, secret, false);
    await AuthIdentityService.enableMfa(session.email);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error enabling MFA:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to enable MFA" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Auth preset: 5 requests per 15 minutes
 */
export const POST = withRateLimit(enableMfaHandler, RateLimitPresets.auth);
