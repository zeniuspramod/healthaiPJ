import { NextRequest, NextResponse } from "next/server";
import {
  UserResolverService,
  CrossPortalSessionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { LoginRequestSchema } from "@/lib/validation";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// LoginRequestSchema is imported from centralized validation
// Defined in: lib/validation/auth-schemas.ts

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// No additional types needed for this route

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/login
 *
 * Description: Authenticate user and create cross-portal session
 *
 * Authentication: Not Required (this is the login endpoint)
 * Authorization: Public
 *
 * Request:
 * - Body: { email: string, password: string }
 *
 * Response:
 * - 200: Login successful with redirect URL
 *   - If MFA required: { success: true, mfaRequired: true, mfaMethod, identityId, maskedPhone }
 *   - If no MFA: { success: true, redirectUrl, user: { id, email, name, role } }
 * - 400: Validation error
 * - 401: Invalid credentials or account disabled
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 */
async function loginHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. VALIDATE REQUEST BODY
    // ═══════════════════════════════════════════════════════════
    const body = await req.json();
    const validation = LoginRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
        },
        { status: 400 },
      );
    }

    const { email, password } = validation.data;

    // ═══════════════════════════════════════════════════════════
    // 2. RESOLVE USER CONTEXT
    // ═══════════════════════════════════════════════════════════
    const resolver = UserResolverService;
    const resolution = await resolver.resolveUser(email, password);

    if (!resolution) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 3. CHECK FOR MFA REQUIREMENT
    // ═══════════════════════════════════════════════════════════
    if (resolution.mfaEnabled) {
      // MFA required for this user
      return NextResponse.json({
        success: true,
        mfaRequired: true,
        mfaMethod: resolution.mfaMethod || "app",
        identityId: resolution.identityId,
        maskedPhone: resolution.phone ? maskPhone(resolution.phone) : null,
      });
    }

    // ═══════════════════════════════════════════════════════════
    // 4. CREATE CROSS-PORTAL SESSION
    // ═══════════════════════════════════════════════════════════
    console.log(
      `[Auth Gateway] Creating cross-portal session for ${resolution.email}...`,
    );

    let session;
    try {
      session = await CrossPortalSessionService.createSession({
        userId: resolution.userId,
        email: resolution.email,
        role: resolution.role,
        tenantId: resolution.tenantId,
        tenantType: resolution.tenantType,
        deploymentModel: resolution.deploymentModel,
        databaseUrl: resolution.databaseUrl,
        targetPortal: resolution.targetPortal,
        firstName: resolution.firstName,
        lastName: resolution.lastName,
        tenantName: resolution.tenantName,
        ipAddress:
          req.headers.get("x-forwarded-for") ||
          req.headers.get("x-real-ip") ||
          undefined,
        userAgent: req.headers.get("user-agent") || undefined,
      });
      console.log(`[Auth Gateway] Session created successfully: ${session.id}`);
    } catch (sessionError: any) {
      console.error(`[Auth Gateway] Failed to create session:`, sessionError);
      throw sessionError;
    }

    // ═══════════════════════════════════════════════════════════
    // 5. GENERATE EXCHANGE CODE AND REDIRECT URL
    // ═══════════════════════════════════════════════════════════
    const exchangeCode = await CrossPortalSessionService.createExchangeCode(
      session.sessionToken,
    );
    const redirectUrlWithCode = `${resolution.redirectUrl}?code=${exchangeCode}`;

    // ═══════════════════════════════════════════════════════════
    // 6. SET SESSION COOKIE AND RETURN RESPONSE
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

    // Login successful

    return response;
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    console.error("[Auth Gateway] Login error:", error);
    console.error("[Auth Gateway] Error stack:", error.stack);

    return NextResponse.json(
      {
        success: false,
        error:
          error.message === "Invalid credentials"
            ? "Invalid email or password"
            : error.message === "Account is disabled"
              ? "Your account has been deactivated. Please contact your administrator."
              : "An error occurred. Please try again.",
      },
      { status: 401 },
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
export const POST = withRateLimit(loginHandler, RateLimitPresets.auth);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Mask phone number for security
 * @param phone - Full phone number
 * @returns Masked phone number (e.g., "***-***-1234")
 */
function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return "***";
  return `***-***-${phone.slice(-4)}`;
}
