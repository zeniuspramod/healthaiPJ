import { NextRequest, NextResponse } from "next/server";
import {
  AuthIdentityService,
  MfaService,
  CrossPortalSessionService,
  UserResolverService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { MfaVerifySchema } from "@/lib/validation";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// MfaVerifySchema is imported from centralized validation
// Defined in: lib/validation/mfa-schemas.ts

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// No additional types needed for this route

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/mfa/verify
 *
 * Description: Verify MFA token and complete authentication
 *
 * Authentication: Not Required (MFA verification step)
 * Authorization: Public (requires valid identityId and MFA token)
 *
 * Request:
 * - Body: { identityId: string, token: string }
 *   - identityId: CUID of the auth identity
 *   - token: 6-digit MFA code
 *
 * Response:
 * - 200: MFA verification successful
 *   - { success: true, redirectUrl, user: { id, email, name, role } }
 * - 400: Validation error or MFA not enabled
 * - 401: Invalid MFA code or identity not found
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 *
 * Notes:
 * - Completes the two-factor authentication flow
 * - Creates cross-portal session on successful verification
 * - Returns exchange code for portal redirection
 */
async function mfaVerifyHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. VALIDATE REQUEST BODY
    // ═══════════════════════════════════════════════════════════
    const body = await req.json();
    const validation = MfaVerifySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 },
      );
    }

    const { identityId, token } = validation.data;

    // ═══════════════════════════════════════════════════════════
    // 2. FETCH IDENTITY
    // ═══════════════════════════════════════════════════════════
    const identity = await AuthIdentityService.findIdentityById(identityId);
    if (!identity) {
      return NextResponse.json(
        { success: false, error: "Identity not found" },
        { status: 401 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 3. VERIFY MFA TOKEN
    // ═══════════════════════════════════════════════════════════
    if (!identity.mfaEnabled || !identity.mfaSecret) {
      return NextResponse.json(
        { success: false, error: "MFA is not enabled for this user" },
        { status: 400 },
      );
    }

    const isValid = MfaService.verifyToken(token, identity.mfaSecret);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Invalid MFA code" },
        { status: 401 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 4. RESOLVE USER CONTEXT
    // ═══════════════════════════════════════════════════════════
    const resolution = await UserResolverService.resolveByIdentity(identity);

    if (!resolution) {
      return NextResponse.json(
        { success: false, error: "Failed to resolve user context" },
        { status: 500 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 5. CREATE CROSS-PORTAL SESSION
    // ═══════════════════════════════════════════════════════════
    const session = await CrossPortalSessionService.createSession({
      userId: resolution.userId,
      email: resolution.email,
      role: resolution.role,
      tenantId: resolution.tenantId,
      tenantType: resolution.tenantType,
      deploymentModel: resolution.deploymentModel,
      databaseUrl: resolution.databaseUrl,
      targetPortal: resolution.targetPortal,
      ipAddress:
        req.headers.get("x-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        undefined,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    // ═══════════════════════════════════════════════════════════
    // 6. GENERATE EXCHANGE CODE AND REDIRECT URL
    // ═══════════════════════════════════════════════════════════
    const exchangeCode = await CrossPortalSessionService.createExchangeCode(
      session.sessionToken,
    );
    const redirectUrlWithCode = `${resolution.redirectUrl}?code=${exchangeCode}`;

    // ═══════════════════════════════════════════════════════════
    // 7. SET SESSION COOKIE AND RETURN RESPONSE
    // ═══════════════════════════════════════════════════════════
    const response = NextResponse.json({
      success: true,
      redirectUrl: redirectUrlWithCode,
      user: {
        id: resolution.userId,
        email: resolution.email,
        name: `${resolution.firstName} ${resolution.lastName}`,
        role: resolution.role,
      },
    });

    // HTTP-only cookie for security
    response.cookies.set("auth_token", session.sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 hours
      path: "/",
    });

    // MFA verification successful

    return response;
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Auth Gateway] MFA Verify Error:', error)
    return NextResponse.json(
      { success: false, error: "An error occurred during verification" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export POST handler with strict authentication rate limiting
 * Uses RateLimitPresets.auth: 5 requests per 15 minutes per IP
 */
export const POST = withRateLimit(mfaVerifyHandler, RateLimitPresets.auth);
