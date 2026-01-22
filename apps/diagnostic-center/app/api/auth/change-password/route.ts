import { NextRequest, NextResponse } from "next/server";
import {
  CrossPortalSessionService,
  AuthIdentityService,
  UserService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@healthai/database";
import { ChangePasswordSchema } from "@/lib/validation/schemas";
import { ZodError } from "zod";
import bcrypt from "bcryptjs";

async function changePasswordHandler(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authToken = req.cookies.get("auth_token")?.value;
    if (!authToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await CrossPortalSessionService.validateSession(authToken);
    if (!session) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    // 2. Validate request body
    const body = await req.json();
    const validated = ChangePasswordSchema.parse(body);

    // 3. Verify current password
    const identity = await AuthIdentityService.findIdentity(session.email);
    if (!identity) {
      return NextResponse.json(
        { error: "Identity not found" },
        { status: 404 },
      );
    }

    const isValid = await AuthIdentityService.verifyPassword(
      identity,
      validated.currentPassword,
    );
    if (!isValid) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 },
      );
    }

    // 4. Hash new password
    const passwordHash = await bcrypt.hash(validated.newPassword, 10);

    // 5. Validate tenant ID
    if (!session.tenantId) {
      return NextResponse.json(
        { error: "Tenant ID not found in session" },
        { status: 400 },
      );
    }

    // 6. Update Central AuthIdentity (Management DB)
    // Note: Passwords are stored centrally in AuthIdentity, not in tenant User tables
    await AuthIdentityService.updateIdentity(session.email, { passwordHash });

    return NextResponse.json({
      message: "Password changed successfully",
    });
  } catch (error) {
    // Handle validation errors
    if (error instanceof ZodError) {
      const firstError = error.errors[0];
      return NextResponse.json({ error: firstError.message }, { status: 400 });
    }

    // Handle other errors
    const errorMessage =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: "Failed to change password", details: errorMessage },
      { status: 500 },
    );
  }
}

// Apply rate limiting: 5 requests per 15 minutes for auth endpoints
export const POST = withRateLimit(changePasswordHandler, RateLimitPresets.auth);
