import { NextRequest, NextResponse } from "next/server";
import {
  CrossPortalSessionService,
  AuthIdentityService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema for password change
 */
const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain uppercase, lowercase, and number",
      ),
    confirmPassword: z.string().min(1, "Password confirmation is required"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ChangePasswordData = z.infer<typeof ChangePasswordSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/change-password
 *
 * Description: Change user password with current password verification
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request Body:
 * - currentPassword: Current password for verification
 * - newPassword: New password (min 8 chars, must contain uppercase, lowercase, number)
 * - confirmPassword: Password confirmation
 *
 * Response:
 * - 200: { message: "Password changed successfully" }
 * - 400: Validation error
 * - 401: Unauthorized or incorrect current password
 * - 404: Identity not found
 * - 500: Internal server error
 *
 * Rate Limit: 5 requests/15 minutes (auth preset)
 */
async function changePasswordHandler(req: NextRequest): Promise<NextResponse> {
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
    const validation = ChangePasswordSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      return NextResponse.json(
        { error: firstError.message, details: validation.error.errors },
        { status: 400 },
      );
    }

    const { currentPassword, newPassword } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await AuthIdentityService.changePassword(
      session.email,
      currentPassword,
      newPassword,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { message: "Password changed successfully" },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error changing password:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Identity not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("incorrect")) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 401 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to change password" },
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
export const POST = withRateLimit(changePasswordHandler, RateLimitPresets.auth);
