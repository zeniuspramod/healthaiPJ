/**
 * User Management API Routes
 * Handles user listing and creation operations
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UserService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { CreateUserSchema } from "@/lib/validation/schemas";
import { z, ZodError } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema for user listing
 */
const QuerySchema = z.object({
  role: z.string().optional(),
  search: z.string().optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/users
 *
 * Description: List all users for the authenticated tenant with optional filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Query: role (optional) - Filter by user role
 * - Query: search (optional) - Search by firstName, lastName, or email
 *
 * Response:
 * - 200: Array of user objects with id, firstName, lastName, email, role, phone, specialty, isActive, createdAt, avatar
 * - 401: Unauthorized - Missing or invalid authentication
 * - 500: Internal server error
 *
 * PWA: No caching (user data should be fresh)
 * Rate Limit: 60 requests per minute (general)
 */
async function listUsersHandler(req: NextRequest): Promise<NextResponse> {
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
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || undefined;
    const search = searchParams.get("search") || undefined;

    // Validate query parameters
    const validation = QuerySchema.safeParse({ role, search });
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const users = await UserService.listUsers(user.tenantId, { role, search });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(users, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in GET /api/users:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Error fetching users", details: error.message },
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
 * POST /api/users
 *
 * Description: Create a new user for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body: User creation data (firstName, lastName, email, password, role, phone, specialty, qualification, registrationNo)
 *
 * Response:
 * - 200: Created user object
 * - 400: Validation error - Invalid or missing required fields
 * - 401: Unauthorized - Missing or invalid authentication
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 30 requests per minute (userManagement)
 */
async function createUserHandler(req: NextRequest): Promise<NextResponse> {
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
    const body = await req.json();

    // Validate request body
    const validation = CreateUserSchema.safeParse(body);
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
    const createdUser = await UserService.createUser({
      tenantId: user.tenantId,
      firstName: validated.firstName,
      lastName: validated.lastName,
      email: validated.email,
      role: validated.role,
      phone: validated.phone || "", // Provide default empty string if not provided
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(createdUser, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/users:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 },
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Error creating user", details: error.message },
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
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with general rate limiting (60 req/min)
 */
export const GET = withRateLimit(listUsersHandler, RateLimitPresets.general);

/**
 * Export POST handler with user management rate limiting (30 req/min)
 */
export const POST = withRateLimit(
  createUserHandler,
  RateLimitPresets.userManagement,
);
