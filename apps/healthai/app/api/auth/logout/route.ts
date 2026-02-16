import { NextRequest, NextResponse } from "next/server";
import {
  CrossPortalSessionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - logout accepts no body parameters

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// No additional types needed for this route

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/logout
 *
 * Description: Revoke user session and clear authentication cookie
 *
 * Authentication: Not Required (gracefully handles missing token)
 * Authorization: Public
 *
 * Request:
 * - No body required
 * - Token read from cookie or Authorization header
 *
 * Response:
 * - 200: Logout successful (always returns success even if token invalid)
 *   - { success: true }
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 *
 * Notes:
 * - Always returns success to prevent information leakage
 * - Clears auth_token cookie even if session revocation fails
 * - Includes CORS headers for cross-origin logout support
 */
async function logoutHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. EXTRACT SESSION TOKEN
    // ═══════════════════════════════════════════════════════════
    const token = req.cookies.get("auth_token")?.value;

    // ═══════════════════════════════════════════════════════════
    // 2. REVOKE SESSION IF TOKEN EXISTS
    // ═══════════════════════════════════════════════════════════
    if (token) {
      await CrossPortalSessionService.revokeSession(token);
      // Session revoked successfully
    }

    // ═══════════════════════════════════════════════════════════
    // 3. CLEAR COOKIE AND RETURN SUCCESS
    // ═══════════════════════════════════════════════════════════
    const response = NextResponse.json({ success: true });
    response.cookies.delete("auth_token");

    // Add CORS headers to allow cross-origin logout
    response.headers.set(
      "Access-Control-Allow-Origin",
      req.headers.get("origin") || "*",
    );
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");

    return response;
  } catch (error) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Auth Gateway] Logout error:', error)

    // ═══════════════════════════════════════════════════════════
    // 4. ALWAYS CLEAR COOKIE EVEN ON ERROR
    // ═══════════════════════════════════════════════════════════
    // Still clear cookie even if revocation fails to ensure client-side cleanup
    const response = NextResponse.json({ success: true });
    response.cookies.delete("auth_token");

    // Add CORS headers
    response.headers.set(
      "Access-Control-Allow-Origin",
      req.headers.get("origin") || "*",
    );
    response.headers.set("Access-Control-Allow-Credentials", "true");

    return response;
  }
}

/**
 * OPTIONS /api/auth/logout
 *
 * Description: Handle CORS preflight requests for logout endpoint
 *
 * Response:
 * - 204: No content with CORS headers
 */
async function logoutOptionsHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  const response = new NextResponse(null, { status: 204 });
  response.headers.set(
    "Access-Control-Allow-Origin",
    req.headers.get("origin") || "*",
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type");
  return response;
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export POST handler with authentication rate limiting
 * Uses RateLimitPresets.auth: 5 requests per 15 minutes per IP
 */
export const POST = withRateLimit(logoutHandler, RateLimitPresets.auth);

/**
 * Export OPTIONS handler with authentication rate limiting
 * Uses RateLimitPresets.auth: 5 requests per 15 minutes per IP
 */
export const OPTIONS = withRateLimit(
  logoutOptionsHandler,
  RateLimitPresets.auth,
);
