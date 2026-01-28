/**
 * User Management API Routes - Individual User Operations
 * Handles user update and deletion operations
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UserService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Update user request validation schema
 */
const UpdateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  role: z.string().optional(),
  isActive: z.boolean().optional(),
  phone: z.string().optional(),
  specialty: z.string().optional(),
  qualification: z.string().optional(),
  registrationNo: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic routes
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * PATCH /api/users/[id]
 *
 * Description: Update user details, role, or status for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id - User ID to update
 * - Body: Partial user data (firstName, lastName, role, isActive, phone, specialty, qualification, registrationNo)
 *
 * Response:
 * - 200: Updated user object
 * - 400: Validation error - Invalid update data
 * - 401: Unauthorized - Missing or invalid authentication
 * - 404: Not found - User does not exist or belongs to different tenant
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 30 requests per minute (userManagement)
 */
async function updateUserHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    const { id } = await context.params;
    const body = await req.json();

    // Validate request body
    const validation = UpdateUserSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const validated = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const updatedUser = await UserService.updateUser(
      user.tenantId,
      id,
      validated,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in PATCH /api/users/[id]:", error);

    if (error instanceof Error) {
      // Handle not found errors
      if (
        error.message.includes("not found") ||
        error.message.includes("Unauthorized access")
      ) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      return NextResponse.json(
        { error: "Error updating user", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/users/[id]
 *
 * Description: Deactivate user (soft delete) for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id - User ID to deactivate
 *
 * Response:
 * - 200: Deactivated user object with isActive set to false
 * - 401: Unauthorized - Missing or invalid authentication
 * - 404: Not found - User does not exist or belongs to different tenant
 * - 500: Internal server error
 *
 * Side Effects:
 * - Sets user isActive to false
 * - Syncs deactivation to AuthIdentity
 * - Revokes all active user sessions
 *
 * PWA: No caching
 * Rate Limit: 30 requests per minute (userManagement)
 */
async function deleteUserHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const deletedUser = await UserService.deleteUser(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(deletedUser, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in DELETE /api/users/[id]:", error);

    if (error instanceof Error) {
      // Handle not found errors
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      return NextResponse.json(
        { error: "Error deleting user", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export PATCH handler with user management rate limiting (30 req/min)
 */
export const PATCH = withRateLimit(
  updateUserHandler,
  RateLimitPresets.userManagement,
);

/**
 * Export DELETE handler with user management rate limiting (30 req/min)
 */
export const DELETE = withRateLimit(
  deleteUserHandler,
  RateLimitPresets.userManagement,
);
