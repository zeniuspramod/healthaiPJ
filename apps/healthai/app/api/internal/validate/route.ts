import { NextRequest, NextResponse } from "next/server";
import {
  CrossPortalSessionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - validate reads token from headers/cookies

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

/**
 * Session validation response structure
 */
interface ValidateResponse {
  valid: boolean;
  user?: {
    id: string;
    email: string;
    role: string;
    tenantId: string;
    firstName: string;
    lastName: string;
  };
  tenantContext?: {
    tenantId: string;
    tenantType: string;
    deploymentModel: string;
    databaseUrl: string;
    tenantName: string | null;
  };
  error?: string;
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/internal/validate
 *
 * Description: Validate session token and return user context
 *
 * Authentication: Required (token from Authorization header or cookie)
 * Authorization: Internal use only (called by other portals)
 *
 * Request:
 * - No body required
 * - Token from Authorization header (Bearer token) or auth_token cookie
 *
 * Response:
 * - 200: Session valid with user and tenant context
 *   - { valid: true, user: {...}, tenantContext: {...} }
 * - 401: Session invalid or expired
 *   - { valid: false, error: "Invalid or expired session" }
 *   - { error: "No session token provided" }
 *
 * Rate Limit: 1000 requests per 15 minutes per IP (RateLimitPresets.internal)
 *   - High limit because this endpoint is called on every request by the proxy
 *
 * Notes:
 * - Used by other portals to validate cross-portal sessions
 * - Returns cached user data from session (no additional DB queries)
 * - Supports multiple token sources for flexibility
 */
async function validateHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. EXTRACT SESSION TOKEN
    // ═══════════════════════════════════════════════════════════
    const token = extractToken(req);

    if (!token) {
      // No token found in header or cookie
      return NextResponse.json(
        { error: "No session token provided" },
        { status: 401 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 2. VALIDATE SESSION
    // ═══════════════════════════════════════════════════════════
    // Validating token
    const sessionService = CrossPortalSessionService;
    const session = await sessionService.validateSession(token);

    if (!session) {
      return NextResponse.json(
        { valid: false, error: "Invalid or expired session" },
        { status: 401 },
      );
    }

    // Session valid for user

    // ═══════════════════════════════════════════════════════════
    // 3. PREPARE USER CONTEXT FROM CACHED SESSION DATA
    // ═══════════════════════════════════════════════════════════
    // Use cached profile data from session (eliminates slow getUserDetails() call)
    const enrichedUser = {
      firstName: session.firstName || "",
      lastName: session.lastName || "",
      tenantName: session.tenantName || null,
    };
    // Using cached user details from session

    // ═══════════════════════════════════════════════════════════
    // 4. RETURN VALIDATION RESPONSE
    // ═══════════════════════════════════════════════════════════
    const response: ValidateResponse = {
      valid: true,
      user: {
        id: session.userId || "",
        email: session.email,
        role: session.role || "",
        tenantId: session.tenantId || "",
        firstName: enrichedUser.firstName,
        lastName: enrichedUser.lastName,
      },
      tenantContext: {
        tenantId: session.tenantId || "",
        tenantType: session.tenantType || "",
        deploymentModel: session.deploymentModel || "",
        databaseUrl: session.databaseUrl || "",
        tenantName: enrichedUser.tenantName,
      },
    };

    return NextResponse.json(response);
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Auth Gateway] Session validation error details:', error)
    // console.error('[Auth Gateway] Stack:', error.stack)

    return NextResponse.json(
      { error: "Invalid or expired session" },
      { status: 401 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export GET handler with internal rate limiting
 * Uses RateLimitPresets.internal: 1000 requests per 15 minutes per IP
 * High limit because this endpoint is called on every request by the proxy
 */
export const GET = withRateLimit(validateHandler, RateLimitPresets.internal);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Extract session token from request
 * Checks multiple sources in order of priority:
 * 1. Authorization header (Bearer token)
 * 2. auth_token cookie (via NextRequest.cookies)
 * 3. Manual cookie header parsing (fallback)
 *
 * @param req - Next.js request object
 * @returns Session token or undefined
 */
function extractToken(req: NextRequest): string | undefined {
  // Log all headers for debugging (disabled in production)
  // console.log('[Auth Gateway] Validate Headers:', JSON.stringify(Object.fromEntries(req.headers.entries())))

  // Try Authorization header first
  const authHeader = req.headers.get("Authorization");
  let token =
    authHeader?.replace("Bearer ", "") || req.cookies.get("auth_token")?.value;

  // Fallback: Manually parse cookie header if NextRequest.cookies failed
  if (!token) {
    const cookieHeader = req.headers.get("cookie");
    if (cookieHeader) {
      const match = cookieHeader.match(/auth_token=([^;]+)/);
      if (match) {
        token = match[1];
        // Recovered token from manual cookie parse
      }
    }
  }

  return token;
}
