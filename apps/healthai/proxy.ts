/**
 * HealthAI Portal Proxy (Next.js 16+)
 *
 * Handles:
 * - HTTPS enforcement in production
 * - Security headers (defense in depth)
 * - Request logging in development
 *
 * Note: This is the auth-gateway/marketing portal, so it doesn't use
 * createAuthGatewayProxy since most routes are public.
 */

import { NextRequest, NextResponse } from "next/server";

export default async function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // ============================================================================
  // HTTPS Enforcement (Production Only)
  // ============================================================================
  const isProduction = process.env.NODE_ENV === "production";
  const protocol = request.headers.get("x-forwarded-proto") || "http";

  if (isProduction && protocol !== "https") {
    // eslint-disable-next-line no-restricted-syntax
    const httpsUrl = request.url.replace("http://", "https://");
    return NextResponse.redirect(httpsUrl, 301);
  }

  // ============================================================================
  // Additional Security Headers (Defense in Depth)
  // ============================================================================

  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");

  // Prevent MIME type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");

  // Enable XSS protection
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Referrer policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Permissions policy
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  );

  // ============================================================================
  // Request Logging (Development Only)
  // ============================================================================
  if (process.env.NODE_ENV === "development") {
    // eslint-disable-next-line no-console
    console.log(`[Proxy] ${request.method} ${request.nextUrl.pathname}`);
  }

  return response;
}

// ============================================================================
// Proxy Configuration
// ============================================================================

/**
 * Configure which routes the proxy should run on
 *
 * Matcher patterns:
 * - Run on all routes except static files and Next.js internals
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
