/**
 * User Permissions API Route
 * Location: apps/hospital/app/api/v1/auth/permissions/route.ts
 * Requirements: 12.1, 12.2, 12.3, 12.4
 *
 * Endpoints:
 * - GET /api/v1/auth/permissions - Returns current user's permissions and module access
 *
 * Security Features:
 * - Rate limiting via @healthai/services
 * - No specific permission required (authenticated users can see own permissions)
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { RBACService } from "@/lib/security";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

function errorResponse(
  code: string,
  message: string,
  status: number,
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, timestamp: new Date().toISOString() },
    },
    { status },
  );
}

// ============================================================================
// GET /api/v1/auth/permissions - Get current user's permissions
// No specific permission required (authenticated users can see own permissions)
// ============================================================================

/**
 * @description Returns the current user's effective permissions and module access
 * @returns {Object} { permissions: string[], modules: { [name]: { canAccess, permissions } } }
 */
async function handleGet(_req: NextRequest): Promise<NextResponse> {
  const session = await getServerSession();

  if (!session) {
    return errorResponse("UNAUTHORIZED", "Authentication required", 401);
  }

  if (session.portal !== "hospital") {
    return errorResponse("FORBIDDEN", "Hospital portal access required", 403);
  }

  try {
    const [permissions, modules] = await Promise.all([
      RBACService.getUserPermissions(session.tenantId, session.userId),
      RBACService.getModuleAccess(session.tenantId, session.userId),
    ]);

    return successResponse({
      permissions,
      modules,
    });
  } catch (error) {
    console.error(
      "[Permissions API] Error:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return errorResponse(
      "INTERNAL_ERROR",
      "Failed to retrieve permissions",
      500,
    );
  }
}

// ============================================================================
// EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings,
);
